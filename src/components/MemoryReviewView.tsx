import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Grid,
  Headphones,
  Keyboard,
  Layers,
  List,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {DeepLesson} from '../data/deepLessons';
import type {LanguageCourse} from '../types/curriculum';
import {playFeedbackTone, speakPhrase} from '../utils/audioSpeech';
import {
  getCourseMemoryItems,
  getCourseRetentionStats,
  getLeitnerBucket,
  getLeitnerBucketCounts,
  previewNextInterval,
  type LeitnerBucket,
  type MemoryItemSeed,
  type MemoryRating,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

type StudioMode = 'flip' | 'type' | 'audio' | 'match' | 'list';
type FilterKind = 'all' | 'due' | 'pinned' | LeitnerBucket;

interface MemoryReviewViewProps {
  course: LanguageCourse;
  lessons: DeepLesson[];
  memoryVault: Record<string, MemoryVaultEntry>;
  onReviewEntry: (entryId: string, rating: MemoryRating) => void;
  onToggleBookmark: (item: MemoryItemSeed) => void;
  onSaveNote: (item: MemoryItemSeed, note: string) => void;
  onSeedStarterDeck: (items: MemoryItemSeed[]) => void;
  onAwardXP: (xp: number) => void;
  onBackToDashboard: () => void;
  onStartRoadMap: () => void;
}

function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:'"¿¡\-–—()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface MatchTile {
  uid: string;
  pairId: string;
  label: string;
  sublabel?: string;
  side: 'term' | 'translation';
}

export const MemoryReviewView: React.FC<MemoryReviewViewProps> = ({
  course,
  lessons,
  memoryVault,
  onReviewEntry,
  onToggleBookmark,
  onSaveNote,
  onSeedStarterDeck,
  onAwardXP,
  onBackToDashboard,
  onStartRoadMap,
}) => {
  const allItems = useMemo(
    () => getCourseMemoryItems(memoryVault, course.id),
    [memoryVault, course.id]
  );
  const stats = useMemo(
    () => getCourseRetentionStats(memoryVault, course.id),
    [memoryVault, course.id]
  );
  const bucketCounts = useMemo(() => getLeitnerBucketCounts(allItems), [allItems]);

  // Starter deck items from Chapter 1 (Stops 1..4 teachItems)
  const starterSeeds = useMemo<MemoryItemSeed[]>(() => {
    const ch1Stops = lessons.filter((l) => l.unitNumber === 1 && l.teachItems.length > 0);
    return ch1Stops.flatMap((l) =>
      l.teachItems.map((it) => ({
        term: it.term,
        phonetic: it.phonetic,
        translation: it.translation,
        partOfSpeech: it.partOfSpeech,
        memoryTip: it.memoryTip,
        wordBreakdown: it.wordBreakdown,
        exampleNative: it.exampleNative,
        exampleEnglish: it.exampleEnglish,
        exampleBreakdown: it.exampleBreakdown,
        lessonNumber: l.lessonNumber,
      }))
    );
  }, [lessons]);

  const [mode, setMode] = useState<StudioMode>('flip');
  const [filter, setFilter] = useState<FilterKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  // Flip mode state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardDirection, setCardDirection] = useState<'forward' | 'back'>('forward');
  const [isFlipped, setIsFlipped] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  // Type-to-recall mode state
  const [typeInput, setTypeInput] = useState('');
  const [typeHintCount, setTypeHintCount] = useState(0);
  const [typeOutcome, setTypeOutcome] = useState<'idle' | 'correct' | 'revealed'>('idle');

  // Blind audio drill state
  const [audioChoicePicked, setAudioChoicePicked] = useState<string | null>(null);

  // Match Pairs game state
  const [matchRound, setMatchRound] = useState(0);
  const [selectedTileUid, setSelectedTileUid] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [wrongFlashUids, setWrongFlashUids] = useState<string[]>([]);
  const [matchStartedAt, setMatchStartedAt] = useState<number>(() => Date.now());
  const [matchSeconds, setMatchSeconds] = useState(0);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [matchRewarded, setMatchRewarded] = useState(false);

  // List view inline note editor
  const [listEditId, setListEditId] = useState<string | null>(null);
  const [listNoteDraft, setListNoteDraft] = useState('');

  const filteredItems = useMemo(() => {
    const now = Date.now();
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (filter === 'due' && item.nextReviewAt > now) return false;
      if (filter === 'pinned' && !item.bookmarked) return false;
      if (
        (filter === 'new' ||
          filter === 'learning' ||
          filter === 'familiar' ||
          filter === 'mastered') &&
        getLeitnerBucket(item) !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        (item.personalNote ?? '').toLowerCase().includes(q)
      );
    });
  }, [allItems, filter, searchQuery]);

  const safeIndex = filteredItems.length > 0 ? cardIndex % filteredItems.length : 0;
  const activeCard = filteredItems[safeIndex] ?? null;

  useEffect(() => {
    setIsFlipped(false);
    setEditingNote(false);
    setNoteDraft(activeCard?.personalNote ?? '');
    setTypeInput('');
    setTypeHintCount(0);
    setTypeOutcome('idle');
    setAudioChoicePicked(null);
  }, [activeCard?.id, mode]);

  const speakCard = useCallback(
    (entry: {id: string; term: string; phonetic?: string}, rate = 1) => {
      speakPhrase(entry.term, {
        lang: course.speechLang,
        phonetic: entry.phonetic,
        rate,
        onStart: () => setSpeakingId(entry.id),
        onEnd: () => setSpeakingId(null),
      });
    },
    [course.speechLang]
  );

  // Auto-play audio when entering Blind Audio card
  useEffect(() => {
    if (mode === 'audio' && activeCard) {
      const timer = window.setTimeout(() => {
        speakCard(activeCard, 0.95);
      }, 140);
      return () => window.clearTimeout(timer);
    }
  }, [mode, activeCard?.id, speakCard]);

  const stepCard = useCallback(
    (delta: number) => {
      setIsFlipped(false);
      setEditingNote(false);
      setTypeInput('');
      setTypeHintCount(0);
      setTypeOutcome('idle');
      setAudioChoicePicked(null);
      setCardDirection(delta < 0 ? 'back' : 'forward');
      setCardIndex((prev) =>
        filteredItems.length > 1
          ? (prev + delta + filteredItems.length) % filteredItems.length
          : 0
      );
    },
    [filteredItems.length]
  );

  const advanceCard = useCallback(() => {
    stepCard(1);
  }, [stepCard]);

  const handleGrade = useCallback(
    (entry: MemoryVaultEntry, rating: MemoryRating) => {
      onReviewEntry(entry.id, rating);
      setSessionReviewed((n) => n + 1);
      if (rating === 'again') {
        playFeedbackTone('retry');
      } else {
        const xp = rating === 'easy' ? 7 : rating === 'good' ? 5 : 3;
        onAwardXP(xp);
        playFeedbackTone('success');
      }
      advanceCard();
    },
    [onReviewEntry, onAwardXP, advanceCard]
  );

  // Global Escape to return to Dashboard cleanly
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        target.blur();
        return;
      }
      if (editingNote) {
        setEditingNote(false);
        return;
      }
      if (listEditId !== null) {
        setListEditId(null);
        return;
      }
      e.preventDefault();
      onBackToDashboard();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [editingNote, listEditId, onBackToDashboard]);

  // Keyboard shortcuts for Flip mode
  useEffect(() => {
    if (mode !== 'flip' || !activeCard || editingNote) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCard(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepCard(1);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        speakCard(activeCard, 1);
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onToggleBookmark(activeCard);
      } else if (isFlipped) {
        if (e.key === '1') handleGrade(activeCard, 'again');
        else if (e.key === '2') handleGrade(activeCard, 'hard');
        else if (e.key === '3') handleGrade(activeCard, 'good');
        else if (e.key === '4') handleGrade(activeCard, 'easy');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, activeCard, editingNote, isFlipped, speakCard, onToggleBookmark, handleGrade, stepCard]);

  // Type-to-recall handler
  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard || typeOutcome !== 'idle') return;
    const attempt = normalizeAnswer(typeInput);
    const targetNorm = normalizeAnswer(activeCard.term);
    const phoneticNorm = normalizeAnswer(activeCard.phonetic);
    if (!attempt) return;

    if (attempt === targetNorm || (phoneticNorm && attempt === phoneticNorm)) {
      setTypeOutcome('correct');
      playFeedbackTone('success');
      speakCard(activeCard, 1);
      onReviewEntry(activeCard.id, typeHintCount > 0 ? 'hard' : 'good');
      onAwardXP(typeHintCount > 0 ? 4 : 8);
      setSessionReviewed((n) => n + 1);
    } else {
      playFeedbackTone('retry');
      setTypeHintCount((c) => c + 1);
    }
  };

  // Blind audio 4-choice options
  const audioOptions = useMemo(() => {
    if (!activeCard) return [];
    const pool = [
      ...allItems.map((i) => i.translation),
      ...starterSeeds.map((s) => s.translation),
    ].filter((t) => t !== activeCard.translation);
    const uniqueDistractors = Array.from(new Set(pool)).slice(0, 12);
    const picked = shuffleArr(uniqueDistractors).slice(0, 3);
    return shuffleArr([activeCard.translation, ...picked]);
  }, [activeCard?.id, allItems.length, starterSeeds.length]);

  // Match Pairs pool (6 pairs)
  const matchPairs = useMemo(() => {
    const source =
      allItems.length >= 6
        ? allItems
        : [
            ...allItems,
            ...starterSeeds.filter(
              (seed) => !allItems.some((a) => a.term === seed.term)
            ),
          ];
    const picked = shuffleArr(source).slice(0, 6);
    const tiles: MatchTile[] = [];
    picked.forEach((item, idx) => {
      const pairId = `pair-${matchRound}-${idx}`;
      tiles.push({
        uid: `${pairId}-term`,
        pairId,
        label: item.term,
        sublabel: item.phonetic,
        side: 'term',
      });
      tiles.push({
        uid: `${pairId}-trans`,
        pairId,
        label: item.translation,
        side: 'translation',
      });
    });
    return {pairCount: picked.length, tiles: shuffleArr(tiles)};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchRound, course.id, allItems.length >= 6]);

  const matchCompleted =
    matchPairs.pairCount > 0 && matchedPairIds.length === matchPairs.pairCount;

  useEffect(() => {
    if (mode !== 'match' || matchCompleted) return;
    const id = window.setInterval(() => {
      setMatchSeconds(Math.floor((Date.now() - matchStartedAt) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [mode, matchStartedAt, matchCompleted]);

  useEffect(() => {
    if (matchCompleted && !matchRewarded) {
      setMatchRewarded(true);
      onAwardXP(15);
      playFeedbackTone('complete');
    }
  }, [matchCompleted, matchRewarded, onAwardXP]);

  const startNewMatchRound = () => {
    setMatchRound((r) => r + 1);
    setSelectedTileUid(null);
    setMatchedPairIds([]);
    setWrongFlashUids([]);
    setMatchMistakes(0);
    setMatchRewarded(false);
    setMatchStartedAt(Date.now());
    setMatchSeconds(0);
  };

  const handleMatchTileClick = (tile: MatchTile) => {
    if (matchedPairIds.includes(tile.pairId)) return;
    if (selectedTileUid === tile.uid) {
      setSelectedTileUid(null);
      return;
    }
    if (tile.side === 'term') {
      speakPhrase(tile.label, {lang: course.speechLang});
    }
    if (!selectedTileUid) {
      setSelectedTileUid(tile.uid);
      return;
    }
    const first = matchPairs.tiles.find((t) => t.uid === selectedTileUid);
    if (!first) {
      setSelectedTileUid(tile.uid);
      return;
    }
    if (first.side === tile.side) {
      setSelectedTileUid(tile.uid);
      return;
    }
    if (first.pairId === tile.pairId) {
      setMatchedPairIds((prev) => [...prev, tile.pairId]);
      setSelectedTileUid(null);
      playFeedbackTone('success');
    } else {
      setMatchMistakes((m) => m + 1);
      setWrongFlashUids([first.uid, tile.uid]);
      setSelectedTileUid(null);
      playFeedbackTone('retry');
      window.setTimeout(() => setWrongFlashUids([]), 520);
    }
  };

  const filterChips: {id: FilterKind; label: string; count: number}[] = [
    {id: 'all', label: 'All', count: allItems.length},
    {id: 'due', label: 'Due Now', count: stats.dueCount},
    {id: 'pinned', label: 'Pinned', count: stats.bookmarkedCount},
    {id: 'new', label: 'New', count: bucketCounts.new},
    {id: 'learning', label: 'Learning', count: bucketCounts.learning},
    {id: 'familiar', label: 'Familiar', count: bucketCounts.familiar},
    {id: 'mastered', label: 'Mastered', count: bucketCounts.mastered},
  ];

  const modeButtons: {id: StudioMode; label: string; icon: React.ReactNode}[] = [
    {id: 'flip', label: 'Flip Deck', icon: <Layers className="w-3.5 h-3.5" />},
    {id: 'type', label: 'Type Recall', icon: <Keyboard className="w-3.5 h-3.5" />},
    {id: 'audio', label: 'Blind Audio', icon: <Headphones className="w-3.5 h-3.5" />},
    {id: 'match', label: 'Match Pairs', icon: <Grid className="w-3.5 h-3.5" />},
    {id: 'list', label: 'All Cards', icon: <List className="w-3.5 h-3.5" />},
  ];

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-slate-900"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 12%, rgba(56,189,248,0.14), transparent 42%), radial-gradient(circle at 88% 18%, rgba(16,185,129,0.12), transparent 42%), linear-gradient(180deg, #F6F8FC 0%, #FFFFFF 100%)',
      }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToDashboard}
              title="Back to Dashboard (Esc)"
              className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white ring-1 ring-slate-900/[0.06] shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:bg-sky-50 text-xs font-semibold text-slate-700 min-h-[36px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>Dashboard</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                Memory Studio · {course.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-600">
            <span>{stats.learnedCount} saved</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 font-semibold">{stats.dueCount} due</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-bold">{stats.retentionPct}% retention</span>
            {sessionReviewed > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 font-semibold">{sessionReviewed} reviewed</span>
              </>
            )}
          </div>
        </div>

        {/* Mode Selector & Search Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {modeButtons.map((btn) => {
              const active = mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setMode(btn.id);
                    if (btn.id === 'match') startNewMatchRound();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white/90 text-slate-700 hover:bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>

          {mode !== 'match' && allItems.length > 0 && (
            <div className="relative w-full md:w-60 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCardIndex(0);
                }}
                placeholder="Search vault or notes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
              />
            </div>
          )}
        </div>

        {/* Leitner Mastery Buckets Filter Strip */}
        {allItems.length > 0 && mode !== 'match' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {filterChips.map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setFilter(chip.id);
                    setCardIndex(0);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white/80 text-slate-600 hover:bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* MATCH PAIRS MODE — Always Playable (even with empty vault!) */}
        {mode === 'match' ? (
          <div
            key="mode-match"
            className="rounded-[28px] bg-white/95 ring-1 ring-slate-900/[0.05] shadow-[0_18px_46px_-12px_rgba(15,23,42,0.08)] p-5 sm:p-6 space-y-4 animate-panel-reveal"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Speed Match · {course.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Pair each expression with its English meaning to reinforce rapid recall.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
                <span>
                  {matchedPairIds.length}/{matchPairs.pairCount} matched
                </span>
                <span aria-hidden="true">·</span>
                <span>{matchSeconds}s</span>
                <span aria-hidden="true">·</span>
                <span>{matchMistakes} slips</span>
                <button
                  type="button"
                  onClick={startNewMatchRound}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-sans font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>New Set</span>
                </button>
              </div>
            </div>

            {matchCompleted ? (
              <div className="py-8 text-center space-y-3 bg-gradient-to-br from-emerald-50/80 to-teal-50/70 rounded-2xl">
                <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="font-display text-xl font-bold text-slate-900">
                  Board Cleared in {matchSeconds}s · +15 XP
                </div>
                <p className="text-xs text-slate-600">
                  {matchMistakes === 0
                    ? 'Flawless run! Zero slips.'
                    : `Completed with ${matchMistakes} slip${matchMistakes === 1 ? '' : 's'}.`}
                </p>
                <button
                  type="button"
                  onClick={startNewMatchRound}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Play Another Round</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {matchPairs.tiles.map((tile) => {
                  const isMatched = matchedPairIds.includes(tile.pairId);
                  const isSelected = selectedTileUid === tile.uid;
                  const isWrong = wrongFlashUids.includes(tile.uid);
                  return (
                    <button
                      key={tile.uid}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleMatchTileClick(tile)}
                      className={`p-3.5 rounded-2xl text-left transition-all min-h-[78px] flex flex-col justify-center cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50/70 text-emerald-700 opacity-45 cursor-default'
                          : isWrong
                          ? 'bg-rose-100 text-rose-800 shadow-[0_0_0_2px_rgba(244,63,94,0.45)]'
                          : isSelected
                          ? 'bg-slate-900 text-white shadow-md -translate-y-0.5'
                          : tile.side === 'term'
                          ? 'bg-sky-50/70 hover:bg-sky-100/80 text-slate-900 shadow-[0_3px_12px_rgba(15,23,42,0.05)]'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800 shadow-[0_3px_12px_rgba(15,23,42,0.05)]'
                      }`}
                    >
                      <div
                        className={`text-sm font-bold leading-snug ${
                          tile.side === 'term' ? 'font-display' : 'font-sans'
                        }`}
                        dir={tile.side === 'term' && course.rtl ? 'rtl' : 'ltr'}
                      >
                        {tile.label}
                      </div>
                      {tile.sublabel && !isMatched && (
                        <div
                          className={`text-[10px] font-mono mt-0.5 truncate ${
                            isSelected ? 'text-sky-200' : 'text-slate-500'
                          }`}
                        >
                          /{tile.sublabel}/
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : allItems.length === 0 ? (
          /* Empty Vault — Instant Starter Deck Seeder + Road Map */
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/80 shadow-[0_14px_38px_rgba(15,23,42,0.06)] text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center mx-auto shadow-sm">
              <Brain className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Your {course.name} Memory Studio is Ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Every lesson automatically schedules words here using 4-tier SM-2 spaced repetition—or seed Chapter 1 right now to start training immediately.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onSeedStarterDeck(starterSeeds)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>Seed Chapter 1 Deck ({starterSeeds.length} words)</span>
              </button>
              <button
                type="button"
                onClick={onStartRoadMap}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold cursor-pointer shadow-[0_4px_14px_rgba(15,23,42,0.07)]"
              >
                Open Road Map
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white/95 shadow-[0_10px_28px_rgba(15,23,42,0.05)] text-center space-y-2.5">
            <div className="font-display text-base font-bold text-slate-900">
              No cards match this filter right now
            </div>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Show All {allItems.length} Cards
            </button>
          </div>
        ) : mode === 'flip' && activeCard ? (
          /* MODE 1: SM-2 FLIP DECK */
          <div
            key={`flip-${activeCard.id}-${safeIndex}`}
            className={`max-w-2xl mx-auto space-y-3 ${
              cardDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward'
            }`}
          >
            <div className="rounded-[28px] bg-white ring-1 ring-slate-900/[0.05] shadow-[0_22px_56px_-14px_rgba(15,23,42,0.09)] p-6 sm:p-8 space-y-5">
              {/* Card Meta Header */}
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepCard(-1)}
                      disabled={filteredItems.length <= 1}
                      aria-label="Previous card"
                      className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="tabular-nums px-1">
                      Card {safeIndex + 1}/{filteredItems.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepCard(1)}
                      disabled={filteredItems.length <= 1}
                      aria-label="Next card"
                      className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span aria-hidden="true">·</span>
                  <span>Stop {activeCard.lessonNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize text-emerald-700 font-semibold">
                    {getLeitnerBucket(activeCard)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakCard(activeCard, 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 font-sans text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{speakingId === activeCard.id ? 'Speaking' : 'Listen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakCard(activeCard, 0.72)}
                    className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[11px] font-semibold cursor-pointer"
                    title="Slow pronunciation"
                  >
                    0.7x
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(activeCard)}
                    aria-label={activeCard.bookmarked ? 'Remove bookmark' : 'Bookmark card'}
                    className={`p-1.5 rounded-full cursor-pointer ${
                      activeCard.bookmarked
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500 hover:text-amber-600'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${activeCard.bookmarked ? 'fill-amber-500' : ''}`}
                    />
                  </button>
                </div>
              </div>

              {/* Primary Term */}
              <div className="text-center py-3 space-y-1.5">
                <div
                  className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {activeCard.term}
                </div>
                <div className="text-xs sm:text-sm font-mono text-sky-700">
                  /{activeCard.phonetic}/
                </div>
              </div>

              {/* Strength Bar */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
                  style={{width: `${activeCard.strength}%`}}
                />
              </div>

              {!isFlipped ? (
                <div className="pt-2 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Reveal Answer</span>
                  </button>
                  <div className="text-[11px] font-mono text-slate-400">
                    Space flip · R audio · B pin
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pt-1 animate-card-flip">
                  <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/50 p-4 space-y-2">
                    <div className="text-lg sm:text-xl font-bold text-emerald-800">
                      {activeCard.translation}
                    </div>
                    <div className="text-sm text-slate-800" dir={course.rtl ? 'rtl' : 'ltr'}>
                      {activeCard.exampleNative}
                    </div>
                    <div className="text-xs text-slate-500">{activeCard.exampleEnglish}</div>
                    {activeCard.memoryTip && (
                      <div className="text-xs text-amber-800 pt-1">
                        Tip: {activeCard.memoryTip}
                      </div>
                    )}
                  </div>

                  {/* Personal Mnemonic Note */}
                  <div className="rounded-2xl bg-slate-50/90 p-3">
                    {editingNote ? (
                      <div className="space-y-2">
                        <textarea
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          rows={2}
                          placeholder="Add your own memory hook or association..."
                          className="w-full rounded-xl bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNote(false)}
                            className="px-3 py-1 rounded-full text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSaveNote(activeCard, noteDraft);
                              setEditingNote(false);
                            }}
                            className="px-3.5 py-1 rounded-full bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs text-slate-600 truncate">
                          {activeCard.personalNote
                            ? `Note: ${activeCard.personalNote}`
                            : 'No personal memory hook yet'}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setNoteDraft(activeCard.personalNote ?? '');
                            setEditingNote(true);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{activeCard.personalNote ? 'Edit' : 'Add Note'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 4-Tier SM-2 Grading Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        {
                          rating: 'again',
                          label: 'Again',
                          keyHint: '1',
                          tone: 'bg-rose-50 hover:bg-rose-100 text-rose-700',
                        },
                        {
                          rating: 'hard',
                          label: 'Hard',
                          keyHint: '2',
                          tone: 'bg-amber-50 hover:bg-amber-100 text-amber-800',
                        },
                        {
                          rating: 'good',
                          label: 'Good',
                          keyHint: '3',
                          tone: 'bg-emerald-600 hover:bg-emerald-700 text-white',
                        },
                        {
                          rating: 'easy',
                          label: 'Easy',
                          keyHint: '4',
                          tone: 'bg-sky-600 hover:bg-sky-700 text-white',
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => handleGrade(activeCard, btn.rating)}
                        className={`py-2.5 px-3 rounded-2xl text-center transition-colors cursor-pointer ${btn.tone}`}
                      >
                        <div className="text-xs font-bold">
                          {btn.keyHint} · {btn.label}
                        </div>
                        <div className="text-[10px] font-mono opacity-80 tabular-nums mt-0.5">
                          {previewNextInterval(activeCard, btn.rating)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : mode === 'type' && activeCard ? (
          /* MODE 2: TYPE-TO-RECALL */
          <div
            key={`type-${activeCard.id}-${safeIndex}`}
            className={`max-w-2xl mx-auto ${
              cardDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward'
            }`}
          >
            <div className="rounded-[28px] bg-white ring-1 ring-slate-900/[0.05] shadow-[0_22px_56px_-14px_rgba(15,23,42,0.09)] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => stepCard(-1)}
                    disabled={filteredItems.length <= 1}
                    aria-label="Previous drill"
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="tabular-nums px-1">
                    Drill {safeIndex + 1}/{filteredItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepCard(1)}
                    disabled={filteredItems.length <= 1}
                    aria-label="Next drill"
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span>Type in {course.name} or phonetic</span>
              </div>

              <div className="text-center space-y-1.5 py-2">
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                  Translate into {course.name}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  {activeCard.translation}
                </div>
                {activeCard.personalNote && (
                  <div className="text-xs text-sky-700">Hook: {activeCard.personalNote}</div>
                )}
                {typeHintCount > 0 && typeOutcome === 'idle' && (
                  <div className="text-xs font-mono text-amber-700 pt-1">
                    Hint: {activeCard.term.slice(0, Math.min(activeCard.term.length, typeHintCount * 2))}
                    {'…'} ({activeCard.term.length} chars)
                  </div>
                )}
              </div>

              <form onSubmit={handleCheckTyped} className="space-y-3">
                <input
                  type="text"
                  value={typeInput}
                  disabled={typeOutcome !== 'idle'}
                  onChange={(e) => setTypeInput(e.target.value)}
                  placeholder={`Type "${course.name}" phrase or /phonetic/...`}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 text-sm sm:text-base font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />

                {typeOutcome === 'idle' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTypeHintCount((c) => c + 1)}
                        className="px-3.5 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                      >
                        Letter Hint
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTypeOutcome('revealed');
                          onReviewEntry(activeCard.id, 'again');
                          speakCard(activeCard, 0.9);
                        }}
                        className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Show Answer
                      </button>
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Check Answer
                    </button>
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      typeOutcome === 'correct'
                        ? 'bg-emerald-50 text-emerald-900'
                        : 'bg-amber-50 text-amber-950'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide">
                        {typeOutcome === 'correct' ? 'Spot on · +8 XP' : 'Study & Try Again Soon'}
                      </div>
                      <div className="font-display text-lg font-bold mt-0.5">
                        {activeCard.term}
                      </div>
                      <div className="text-xs font-mono opacity-80">/{activeCard.phonetic}/</div>
                    </div>
                    <button
                      type="button"
                      onClick={advanceCard}
                      className="px-5 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Next Card
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        ) : mode === 'audio' && activeCard ? (
          /* MODE 3: BLIND AUDIO DRILL */
          <div
            key={`audio-${activeCard.id}-${safeIndex}`}
            className={`max-w-2xl mx-auto ${
              cardDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward'
            }`}
          >
            <div className="rounded-[28px] bg-white ring-1 ring-slate-900/[0.05] shadow-[0_22px_56px_-14px_rgba(15,23,42,0.09)] p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => stepCard(-1)}
                    disabled={filteredItems.length <= 1}
                    aria-label="Previous audio card"
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="tabular-nums px-1">
                    Listening {safeIndex + 1}/{filteredItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepCard(1)}
                    disabled={filteredItems.length <= 1}
                    aria-label="Next audio card"
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span>Ear-first recognition</span>
              </div>

              <div className="py-3 flex flex-col items-center gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakCard(activeCard, 1)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{speakingId === activeCard.id ? 'Playing…' : 'Play Phrase'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakCard(activeCard, 0.7)}
                    className="px-4 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono font-bold cursor-pointer"
                  >
                    0.7x Slow
                  </button>
                </div>

                {audioChoicePicked && (
                  <div className="text-center pt-1">
                    <div
                      className="font-display text-2xl font-bold text-slate-900"
                      dir={course.rtl ? 'rtl' : 'ltr'}
                    >
                      {activeCard.term}
                    </div>
                    <div className="text-xs font-mono text-sky-700">/{activeCard.phonetic}/</div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {audioOptions.map((opt) => {
                  const isCorrect = opt === activeCard.translation;
                  const isPicked = audioChoicePicked === opt;
                  let cls =
                    'bg-slate-50 hover:bg-sky-50 text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.04)]';
                  if (audioChoicePicked) {
                    if (isCorrect) cls = 'bg-emerald-600 text-white shadow-sm';
                    else if (isPicked) cls = 'bg-rose-100 text-rose-800';
                    else cls = 'bg-slate-50 text-slate-400';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(audioChoicePicked)}
                      onClick={() => {
                        setAudioChoicePicked(opt);
                        const ok = opt === activeCard.translation;
                        onReviewEntry(activeCard.id, ok ? 'good' : 'again');
                        setSessionReviewed((n) => n + 1);
                        if (ok) {
                          onAwardXP(6);
                          playFeedbackTone('success');
                        } else {
                          playFeedbackTone('retry');
                        }
                      }}
                      className={`p-3.5 rounded-2xl text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {audioChoicePicked && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={advanceCard}
                    className="px-5 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Next Audio Card
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* MODE 5: BROWSE ALL SAVED CARDS */
          <div key="mode-list" className="grid grid-cols-1 md:grid-cols-2 gap-3.5 animate-panel-reveal">
            {filteredItems.map((entry) => {
              const isDue = entry.nextReviewAt <= Date.now();
              const isEditing = listEditId === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`p-4 rounded-[24px] ring-1 space-y-2.5 ${
                    isDue
                      ? 'bg-gradient-to-br from-white via-white to-amber-50/55 ring-amber-300/45 shadow-[0_10px_28px_rgba(245,158,11,0.1)]'
                      : 'bg-white/95 ring-slate-900/[0.05] shadow-[0_8px_22px_rgba(15,23,42,0.05)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
                        <span>Stop {entry.lessonNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{getLeitnerBucket(entry)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{entry.strength}%</span>
                      </div>
                      <div
                        className="font-display text-lg font-bold text-slate-900 mt-0.5"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {entry.term}
                      </div>
                      <div className="text-[11px] font-mono text-sky-700">/{entry.phonetic}/</div>
                      <div className="text-xs font-semibold text-emerald-700 mt-0.5">
                        {entry.translation}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakCard(entry, 1)}
                        className="p-2 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
                        title="Listen"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(entry)}
                        className={`p-2 rounded-full cursor-pointer ${
                          entry.bookmarked
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-500 hover:text-amber-600'
                        }`}
                        title="Bookmark"
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${entry.bookmarked ? 'fill-amber-500' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Strength bar */}
                  <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-sky-500"
                      style={{width: `${entry.strength}%`}}
                    />
                  </div>

                  {/* Personal Note Inline */}
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={listNoteDraft}
                        onChange={(e) => setListNoteDraft(e.target.value)}
                        placeholder="Memory hook..."
                        className="flex-1 px-2.5 py-1 rounded-xl bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSaveNote(entry, listNoteDraft);
                          setListEditId(null);
                        }}
                        className="p-1.5 rounded-full bg-slate-900 text-white cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {entry.personalNote ? `Note: ${entry.personalNote}` : entry.exampleEnglish}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setListEditId(entry.id);
                          setListNoteDraft(entry.personalNote ?? '');
                        }}
                        className="text-sky-700 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {entry.personalNote ? 'Edit note' : '+ Note'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
