import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import {CEFR_LEVELS, COURSES} from '../data/courses';
import {
  getCourseVisualTheme,
  getTimeOfDayGreeting,
} from '../data/courseThemes';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import {TOTAL_CHAPTERS} from '../data/vocabTypes';
import type {BlendPreset, LanguageCourse, UserProgressState} from '../types/curriculum';
import {DAILY_QUEST_DEFS, type DailyQuestState} from '../utils/dailyQuests';
import {getCourseRetentionStats, type MemoryVaultEntry} from '../utils/srsMemory';
import {getLast7Days} from '../utils/storage';
import {FluidProgressOrb} from './FluidProgressOrb';
import {BLEND_PALETTE, getCourseShortCode} from './BlendLessonView';

interface DashboardViewProps {
  course: LanguageCourse;
  lessons: DeepLesson[];
  completedLessonIds: string[];
  progress: UserProgressState;
  memoryVault: Record<string, MemoryVaultEntry>;
  downloadedIds: string[];
  dailyQuests: DailyQuestState;
  blendEnabled: boolean;
  blendCourses: LanguageCourse[];
  blendSyncStop: number;
  blendPresets: BlendPreset[];
  onSaveBlend: (courseIds: string[], startNow?: boolean) => void;
  onSaveBlendPreset: (name: string, courseIds: string[]) => void;
  onDeleteBlendPreset: (presetId: string) => void;
  onDisableBlend: () => void;
  onStartBlendStop: () => void;
  onStartRoadMap: () => void;
  onStartLessonDirect: (lesson: DeepLesson) => void;
  onOpenMemoryReview: () => void;
  onOpenDictionary: () => void;
  onOpenSettings: () => void;
  onSelectCourse: (courseId: string) => void;
  onAwardXP: (xp: number) => void;
  onClaimQuest: (questId: string, rewardXP: number) => void;
}

type StudioTab = 'next' | 'builder' | 'flash' | 'phrasebook';

interface BuilderTile {
  id: string;
  word: string;
  gloss: string;
}

const TIER_ACCENTS: Record<string, string> = {
  A1: '#10B981',
  A2: '#0EA5E9',
  B1: '#14B8A6',
  B2: '#F59E0B',
  C1: '#F43F5E',
  C2: '#6366F1',
};

function extractBuilderTokens(item: DeepTeachItem): {
  promptEnglish: string;
  targetNative: string;
  tokens: BuilderTile[];
} {
  const fromWord =
    item.wordBreakdown && item.wordBreakdown.length >= 2 ? item.wordBreakdown : null;
  const fromExample =
    item.exampleBreakdown && item.exampleBreakdown.length >= 2
      ? item.exampleBreakdown
      : null;

  if (fromWord) {
    return {
      promptEnglish: item.translation,
      targetNative: item.term,
      tokens: fromWord.slice(0, 6).map((tok, i) => ({
        id: `${item.id}-w-${i}`,
        word: tok.w,
        gloss: tok.m,
      })),
    };
  }

  if (fromExample) {
    return {
      promptEnglish: item.exampleEnglish,
      targetNative: item.exampleNative,
      tokens: fromExample.slice(0, 6).map((tok, i) => ({
        id: `${item.id}-e-${i}`,
        word: tok.w,
        gloss: tok.m,
      })),
    };
  }

  const splitWords = item.exampleNative.split(/\s+/).filter(Boolean).slice(0, 6);
  return {
    promptEnglish: item.exampleEnglish,
    targetNative: item.exampleNative,
    tokens: splitWords.map((w, i) => ({
      id: `${item.id}-s-${i}`,
      word: w,
      gloss: '',
    })),
  };
}

function deterministicShuffle(tiles: BuilderTile[], seedStr: string): BuilderTile[] {
  const arr = [...tiles];
  if (arr.length <= 1) return arr;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  const sameOrder = arr.every((tile, i) => tile.id === tiles[i].id);
  if (sameOrder && arr.length >= 2) {
    const first = arr[0];
    arr[0] = arr[arr.length - 1];
    arr[arr.length - 1] = first;
  }
  return arr;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  course,
  lessons,
  completedLessonIds,
  progress,
  memoryVault,
  downloadedIds,
  dailyQuests,
  blendEnabled,
  blendCourses,
  blendSyncStop,
  blendPresets,
  onSaveBlend,
  onSaveBlendPreset,
  onDeleteBlendPreset,
  onDisableBlend,
  onStartBlendStop,
  onStartRoadMap,
  onStartLessonDirect,
  onOpenMemoryReview,
  onSelectCourse,
  onAwardXP,
  onClaimQuest,
}) => {
  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedCount = useMemo(
    () => lessons.filter((l) => completedSet.has(l.id)).length,
    [lessons, completedSet]
  );

  const nextLesson = useMemo(
    () => lessons.find((l) => !completedSet.has(l.id)) ?? lessons[lessons.length - 1],
    [lessons, completedSet]
  );

  const stopsUntilCheckpoint = useMemo(() => {
    if (nextLesson.lessonKind === 'checkpoint' || nextLesson.lessonKind === 'capstone') {
      return 0;
    }
    const nextCheckpoint = lessons.find(
      (l) =>
        l.lessonNumber >= nextLesson.lessonNumber &&
        (l.lessonKind === 'checkpoint' || l.lessonKind === 'capstone')
    );
    return nextCheckpoint ? nextCheckpoint.lessonNumber - nextLesson.lessonNumber : 0;
  }, [lessons, nextLesson]);

  const retention = useMemo(
    () => getCourseRetentionStats(memoryVault, course.id),
    [memoryVault, course.id]
  );

  const theme = useMemo(() => getCourseVisualTheme(course.id), [course.id]);
  const greeting = useMemo(() => getTimeOfDayGreeting(theme), [theme]);

  const streakDays7 = useMemo(
    () =>
      getLast7Days().map((d) => ({
        dateKey: d.dateKey,
        label: d.label,
        active: progress.practiceDates.includes(d.dateKey),
      })),
    [progress.practiceDates]
  );

  const currentChapterItems = useMemo(() => {
    const chapterLessons = lessons.filter(
      (l) => l.unitNumber === nextLesson.unitNumber && l.lessonKind === 'lesson'
    );
    const items = chapterLessons.flatMap((l) => l.teachItems);
    return items.length > 0 ? items : nextLesson.teachItems;
  }, [lessons, nextLesson]);

  const previewItems = useMemo(() => nextLesson.teachItems.slice(0, 4), [nextLesson]);

  const builderItems = useMemo(() => {
    const multi = nextLesson.teachItems.filter(
      (it) =>
        (it.wordBreakdown && it.wordBreakdown.length >= 2) ||
        (it.exampleBreakdown && it.exampleBreakdown.length >= 2)
    );
    return (multi.length > 0 ? multi : currentChapterItems).slice(0, 4);
  }, [nextLesson, currentChapterItems]);

  const flashDeck = useMemo(() => currentChapterItems.slice(0, 12), [currentChapterItems]);

  // Language switcher + Multi-Language Blend Combo state
  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const [switcherMode, setSwitcherMode] = useState<'single' | 'blend'>('single');
  const [draftBlendIds, setDraftBlendIds] = useState<string[]>([]);
  const [presetName, setPresetName] = useState('');

  const openSwitcher = (mode: 'single' | 'blend' = 'single') => {
    setSwitcherMode(mode);
    setPresetName('');
    setDraftBlendIds(
      blendCourses.length >= 2
        ? blendCourses.map((c) => c.id)
        : [course.id]
    );
    setCourseMenuOpen(true);
  };

  const toggleDraftBlendId = (id: string) => {
    setDraftBlendIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Offline Focus Sprint Timer state
  const [focusMinutes, setFocusMinutes] = useState(10);
  const [focusSecondsLeft, setFocusSecondsLeft] = useState(10 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusFinished, setFocusFinished] = useState(false);

  const focusRewardedRef = useRef(false);

  useEffect(() => {
    if (!courseMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCourseMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [courseMenuOpen]);

  useEffect(() => {
    if (!focusRunning) return;
    focusRewardedRef.current = false;
    const id = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    if (focusRunning && focusSecondsLeft === 0) {
      setFocusRunning(false);
      setFocusFinished(true);
      if (!focusRewardedRef.current) {
        focusRewardedRef.current = true;
        onAwardXP(10);
      }
    }
  }, [focusRunning, focusSecondsLeft, onAwardXP]);

  // Studio tabs state
  const [studioTab, setStudioTab] = useState<StudioTab>('next');
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);

  // Word Builder state
  const [builderIdx, setBuilderIdx] = useState(0);
  const [pickedTileIds, setPickedTileIds] = useState<string[]>([]);
  const [showBuilderGloss, setShowBuilderGloss] = useState(true);
  const [solvedBuilderIds, setSolvedBuilderIds] = useState<string[]>([]);
  const [builderStatus, setBuilderStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Flash Drill state (new offline flip-card practice mode)
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashFlipped, setFlashFlipped] = useState(false);
  const [flashMasteredIds, setFlashMasteredIds] = useState<string[]>([]);

  // Phrasebook filter state
  const [phraseQuery, setPhraseQuery] = useState('');

  useEffect(() => {
    setSelectedWordIdx(0);
    setBuilderIdx(0);
    setPickedTileIds([]);
    setBuilderStatus('idle');
    setFlashIdx(0);
    setFlashFlipped(false);
    setPhraseQuery('');
  }, [course.id, nextLesson.id]);

  const activePreviewItem = previewItems[selectedWordIdx] ?? previewItems[0];
  const activeBuilderItem = builderItems[builderIdx] ?? builderItems[0];
  const activeFlashItem = flashDeck[flashIdx] ?? flashDeck[0];

  const builderPuzzle = useMemo(() => {
    if (!activeBuilderItem) return null;
    const extracted = extractBuilderTokens(activeBuilderItem);
    return {
      ...extracted,
      shuffled: deterministicShuffle(extracted.tokens, activeBuilderItem.id),
    };
  }, [activeBuilderItem]);

  const filteredChapterPhrases = useMemo(() => {
    const q = phraseQuery.trim().toLowerCase();
    if (!q) return currentChapterItems;
    return currentChapterItems.filter(
      (it) =>
        it.term.toLowerCase().includes(q) ||
        it.translation.toLowerCase().includes(q) ||
        it.phonetic.toLowerCase().includes(q)
    );
  }, [currentChapterItems, phraseQuery]);


  const handleSelectBuilderTile = (tileId: string) => {
    if (!builderPuzzle || !activeBuilderItem) return;
    if (pickedTileIds.includes(tileId)) return;
    const nextPicked = [...pickedTileIds, tileId];
    setPickedTileIds(nextPicked);

    if (nextPicked.length === builderPuzzle.tokens.length) {
      const builtWords = nextPicked.map(
        (id) => builderPuzzle.tokens.find((t) => t.id === id)?.word ?? ''
      );
      const expectedWords = builderPuzzle.tokens.map((t) => t.word);
      const isMatch = builtWords.every((w, idx) => w === expectedWords[idx]);
      if (isMatch) {
        setBuilderStatus('correct');
        if (!solvedBuilderIds.includes(activeBuilderItem.id)) {
          setSolvedBuilderIds((prev) => [...prev, activeBuilderItem.id]);
          onAwardXP(5);
        }
      } else {
        setBuilderStatus('wrong');
      }
    } else {
      setBuilderStatus('idle');
    }
  };

  const handleRemoveBuilderTile = (tileId: string) => {
    setPickedTileIds((prev) => prev.filter((id) => id !== tileId));
    setBuilderStatus('idle');
  };

  const handleStepBuilder = (delta: number) => {
    if (builderItems.length === 0) return;
    const next = (builderIdx + delta + builderItems.length) % builderItems.length;
    setBuilderIdx(next);
    setPickedTileIds([]);
    setBuilderStatus('idle');
  };

  const handleGradeFlash = (mastered: boolean) => {
    if (!activeFlashItem) return;
    if (mastered) {
      if (!flashMasteredIds.includes(activeFlashItem.id)) {
        setFlashMasteredIds((prev) => [...prev, activeFlashItem.id]);
        onAwardXP(3);
      }
    }
    setFlashFlipped(false);
    setFlashIdx((prev) => (prev + 1) % Math.max(1, flashDeck.length));
  };

  return (
    <div className="relative min-h-[calc(100dvh-3.75rem)] w-full overflow-x-hidden flex flex-col justify-between">
      {/* Main Architectural Stage */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex-1 flex flex-col justify-center gap-4 sm:gap-5">
        {/* Row 1: Pure Editorial Hero Greeting */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
          <div className="min-w-0 space-y-1.5">
            <h1
              className="font-display text-[26px] sm:text-[36px] font-bold tracking-tight text-slate-950 text-balance leading-[1.12]"
              dir={course.rtl ? 'rtl' : 'ltr'}
            >
              {greeting.native}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-slate-600 font-medium">
              <span>{greeting.english}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => openSwitcher(blendEnabled ? 'blend' : 'single')}
                aria-expanded={courseMenuOpen}
                className={`inline-flex items-center gap-1 font-semibold underline decoration-2 underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 ${theme.accentTextClass}`}
              >
                <span>
                  {blendEnabled
                    ? `Blend (${blendCourses.length}): ${blendCourses
                        .slice(0, 3)
                        .map((c) => getCourseShortCode(c.id))
                        .join(' + ')}${blendCourses.length > 3 ? ` +${blendCourses.length - 3}` : ''}`
                    : `${course.name} (${course.nativeName})`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    courseMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {COURSES.length} Languages · {TOTAL_CHAPTERS} Chapters · {lessons.length} Stops
              </span>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-end gap-1.5 shrink-0 pb-0.5">
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
              <span className="font-semibold text-slate-900">
                CEFR {nextLesson.level} · Ch {nextLesson.unitNumber}/{TOTAL_CHAPTERS}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className={`font-bold ${theme.accentTextClass}`}>
                {Math.round((completedCount / Math.max(1, lessons.length)) * 100)}% Overall
              </span>
            </div>
            <div className="w-48 h-1 rounded-full bg-slate-900/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${Math.max(4, Math.round((completedCount / Math.max(1, lessons.length)) * 100))}%`,
                  background: `linear-gradient(90deg, ${theme.dailyGradStart}, ${theme.masteryStroke})`,
                }}
              />
            </div>
          </div>
        </section>

        {/* Modal Language Switcher Popup (Single + Simultaneous Blend Combo) */}
        {courseMenuOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Choose language course"
              onClick={() => setCourseMenuOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-md flex items-center justify-center p-4 animate-backdrop-in"
            >
              <section
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[85dvh] flex flex-col p-4 sm:p-6 rounded-[28px] bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.08] shadow-[0_28px_80px_-16px_rgba(15,23,42,0.28)] animate-modal-in space-y-3.5"
              >
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex p-1 rounded-full bg-slate-100 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setSwitcherMode('single')}
                        className={`px-3.5 py-1.5 rounded-full cursor-pointer transition-all ${
                          switcherMode === 'single'
                            ? 'bg-slate-950 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Single ({COURSES.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwitcherMode('blend')}
                        className={`px-3.5 py-1.5 rounded-full cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                          switcherMode === 'blend'
                            ? 'bg-slate-950 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Blend Combo</span>
                      </button>
                    </div>
                    {switcherMode === 'blend' && (
                      <span className="text-[11px] text-slate-500 font-medium">
                        Pick 2+ languages to learn & finish together
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCourseMenuOpen(false)}
                    aria-label="Close language switcher"
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {switcherMode === 'blend' && blendPresets.length > 0 && (
                  <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 shrink-0 mr-1">
                      Saved:
                    </span>
                    {blendPresets.map((preset) => (
                      <div
                        key={preset.id}
                        className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSaveBlend(preset.courseIds, true);
                            setCourseMenuOpen(false);
                          }}
                          className="cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <span>{preset.name}</span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {preset.courseIds.map((id) => getCourseShortCode(id)).join('·')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBlendPreset(preset.id)}
                          aria-label={`Delete preset ${preset.name}`}
                          className="w-4 h-4 rounded-full hover:bg-slate-300/80 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {COURSES.map((c) => {
                      const isOfflineSaved = downloadedIds.includes(c.id);
                      if (switcherMode === 'single') {
                        const selected = !blendEnabled && c.id === course.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onSelectCourse(c.id);
                              setCourseMenuOpen(false);
                            }}
                            className={`px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              selected
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'bg-slate-50/90 hover:bg-slate-100 text-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{c.name}</div>
                              <div
                                className={`text-[10px] truncate ${
                                  selected ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {c.nativeName} · {isOfflineSaved ? 'Saved' : 'Ready'}
                              </div>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </button>
                        );
                      }

                      const orderIdx = draftBlendIds.indexOf(c.id);
                      const picked = orderIdx !== -1;
                      const st = picked
                        ? BLEND_PALETTE[orderIdx % BLEND_PALETTE.length]
                        : null;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleDraftBlendId(c.id)}
                          className={`px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                            picked && st
                              ? `${st.softBg} ${st.border} text-slate-950 shadow-sm`
                              : 'bg-slate-50/90 hover:bg-slate-100 border-transparent text-slate-900'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate flex items-center gap-1.5">
                              {picked && st && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${st.solidBg} ${st.solidText}`}
                                >
                                  {orderIdx + 1}
                                </span>
                              )}
                              <span className="truncate">{c.name}</span>
                            </div>
                            <div className="text-[10px] truncate text-slate-500">
                              {c.nativeName}
                            </div>
                          </div>
                          {picked && <Check className="w-4 h-4 text-slate-900 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {switcherMode === 'blend' && (
                  <div className="shrink-0 pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {draftBlendIds.length === 0 ? (
                        <span className="text-xs text-slate-500">Tap at least 2 languages above</span>
                      ) : (
                        draftBlendIds.map((id, idx) => {
                          const found = COURSES.find((x) => x.id === id);
                          if (!found) return null;
                          const st = BLEND_PALETTE[idx % BLEND_PALETTE.length];
                          return (
                            <span
                              key={id}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.solidBg} ${st.solidText}`}
                            >
                              <span className="font-mono">{getCourseShortCode(id)}</span>
                              <button
                                type="button"
                                onClick={() => toggleDraftBlendId(id)}
                                aria-label={`Remove ${found.name}`}
                                className="opacity-80 hover:opacity-100 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                      {draftBlendIds.length >= 2 && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const trimmed = presetName.trim();
                            const fallback = draftBlendIds
                              .slice(0, 3)
                              .map((id) => getCourseShortCode(id))
                              .join(' + ');
                            onSaveBlendPreset(trimmed || fallback, draftBlendIds);
                            setPresetName('');
                          }}
                          className="inline-flex items-center gap-1 bg-slate-100 rounded-full p-1 pl-3"
                        >
                          <input
                            type="text"
                            value={presetName}
                            onChange={(e) => setPresetName(e.target.value)}
                            maxLength={24}
                            placeholder="Preset name..."
                            aria-label="Blend preset name"
                            className="w-24 sm:w-28 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="h-8 px-3 rounded-full bg-white hover:bg-slate-950 hover:text-white text-slate-800 text-[11px] font-semibold transition-colors cursor-pointer shadow-xs"
                          >
                            Save
                          </button>
                        </form>
                      )}
                      {blendEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            onDisableBlend();
                            setCourseMenuOpen(false);
                          }}
                          className="h-10 px-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Use Single
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={draftBlendIds.length < 2}
                        onClick={() => {
                          onSaveBlend(draftBlendIds, true);
                          setCourseMenuOpen(false);
                        }}
                        className={`h-10 px-5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all ${
                          draftBlendIds.length >= 2
                            ? 'bg-slate-950 hover:bg-slate-800 text-white cursor-pointer shadow-sm'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                        <span>
                          Start Combined ({draftBlendIds.length})
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>,
            document.body
          )}

        {/* Row 2: Main 12-Column Atelier Split (Mastery Dial + Obsidian Practice Studio) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch w-full">
          {/* Left Column: Sculpted Porcelain Chronometer Mastery Dial */}
          <div className="lg:col-span-5 w-full min-w-0 flex flex-col">
            <div className="flex-1 rounded-[32px] bg-white/92 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.09)] p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
              {/* Subtle Editorial Card Kicker */}
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-900 truncate">
                  {course.name} Mastery Dial
                </span>
                <span className="font-mono text-[11px] tabular-nums shrink-0 text-slate-500">
                  CEFR {nextLesson.level} · Ch {nextLesson.unitNumber}/{TOTAL_CHAPTERS}
                </span>
              </div>

              {/* Precision Concentric Rings */}
              <div className="flex-1 flex items-center justify-center py-1">
                <FluidProgressOrb
                  completedCount={completedCount}
                  totalCount={lessons.length}
                  todayXP={progress.todayXP}
                  dailyGoalXP={progress.reminders.dailyGoalXP}
                  retentionPct={retention.retentionPct}
                  streakDays={progress.streakDays}
                  courseName={course.name}
                  theme={theme}
                  streakDays7={streakDays7}
                />
              </div>

              {/* Primary Launch Bar + Clean Inline Links */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={() =>
                      blendEnabled ? onStartBlendStop() : onStartLessonDirect(nextLesson)
                    }
                    className={`group flex-1 min-w-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-[13px] font-semibold min-h-[44px] cursor-pointer ${theme.primaryBtnClass}`}
                  >
                    {blendEnabled ? (
                      <Layers className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-200 group-hover:scale-110" />
                    )}
                    <span className="truncate">
                      {blendEnabled
                        ? `Start Combined Stop ${blendSyncStop} (${blendCourses.length} Langs)`
                        : nextLesson.lessonKind === 'lesson'
                        ? `Start Stop ${nextLesson.lessonNumber} · ${nextLesson.title}`
                        : nextLesson.lessonKind === 'revision'
                        ? `Start Ch ${nextLesson.unitNumber} Revision`
                        : nextLesson.title}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartRoadMap}
                    aria-label={`Open ${lessons.length}-stop Golden Thread road map`}
                    title="Open Golden Thread Road Map"
                    className="group w-[44px] h-[44px] rounded-full bg-slate-100 hover:bg-amber-100 text-slate-800 hover:text-amber-800 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <MapIcon className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                  {blendEnabled ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openSwitcher('blend')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Edit Blend ({blendCourses.length})</span>
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={onDisableBlend}
                        className="hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Switch to Single
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onStartRoadMap}
                        className="inline-flex items-center gap-1 hover:text-amber-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      {nextLesson.lessonKind === 'revision'
                        ? `Chapter ${nextLesson.unitNumber} Revision`
                        : stopsUntilCheckpoint === 0
                        ? 'Checkpoint Gate Ready'
                        : `Checkpoint in ${stopsUntilCheckpoint} ${
                            stopsUntilCheckpoint === 1 ? 'stop' : 'stops'
                          }`}
                    </span>
                  </button>

                  <span aria-hidden="true">·</span>

                  <button
                    type="button"
                    onClick={onOpenMemoryReview}
                    className="inline-flex items-center gap-1 hover:text-sky-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Brain className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="tabular-nums">
                      {retention.dueCount > 0
                        ? `${retention.dueCount} due in vault`
                        : `${retention.learnedCount} saved in vault`}
                    </span>
                  </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Obsidian Spotlight + 4-Mode Interactive Offline Studio */}
          <div className="lg:col-span-7 w-full min-w-0 flex flex-col">
            <div className="flex-1 rounded-[32px] bg-white/92 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.09)] overflow-hidden max-w-full flex flex-col">
              {/* Zone A: Signature Deep Obsidian Hero Banner */}
              <div className="relative bg-gradient-to-br from-slate-950 via-[#0C1729] to-[#13293D] text-white p-4 sm:p-5 overflow-hidden ring-1 ring-inset ring-white/[0.08]">
                <div
                  className="pointer-events-none absolute -top-12 -right-10 w-52 h-52 rounded-full blur-3xl opacity-35"
                  style={{background: theme.dailyGradStart}}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -bottom-16 left-10 w-44 h-44 rounded-full blur-3xl opacity-25"
                  style={{background: theme.masteryStroke}}
                  aria-hidden="true"
                />

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5 w-full">
                    {blendEnabled && (
                      <div className="flex items-center gap-1.5 flex-wrap pb-0.5">
                        {blendCourses.map((bc, idx) => {
                          const st = BLEND_PALETTE[idx % BLEND_PALETTE.length];
                          return (
                            <span
                              key={bc.id}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${st.solidBg} ${st.solidText}`}
                            >
                              <span className="font-mono">{getCourseShortCode(bc.id)}</span>
                              <span>{bc.name}</span>
                            </span>
                          );
                        })}
                        <span className="text-[10px] font-mono text-emerald-300/90 ml-1">
                          All {blendCourses.length} synced · Stop {blendSyncStop}/{lessons.length}
                        </span>
                      </div>
                    )}
                    <div className="text-[11px] font-mono text-emerald-300/90 truncate tabular-nums">
                      {nextLesson.unitTitle} · Stop {blendEnabled ? blendSyncStop : nextLesson.lessonNumber} of {lessons.length}
                    </div>
                    <h2 className="font-display text-lg sm:text-2xl font-bold leading-snug text-white truncate">
                      {nextLesson.title}
                    </h2>
                    <p className="text-xs text-slate-300 truncate">{nextLesson.summary}</p>
                  </div>
                </div>
              </div>

              {/* Zone B: Interactive 4-Mode Offline Practice Studio Body */}
              <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col min-w-0">
                {/* Zero-Overflow 4-Tab Segmented Control */}
                <div
                  role="tablist"
                  aria-label="Offline practice studio modes"
                  className="grid grid-cols-4 gap-1 p-1 rounded-full bg-slate-100/95 w-full min-w-0 max-w-full"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'next'}
                    onClick={() => setStudioTab('next')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                      studioTab === 'next'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Sparkles className="hidden sm:block w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Preview</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'builder'}
                    onClick={() => setStudioTab('builder')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                      studioTab === 'builder'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Layers className="hidden sm:block w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="truncate">Builder</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'flash'}
                    onClick={() => setStudioTab('flash')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                      studioTab === 'flash'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Repeat className="hidden sm:block w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">Flash Drill</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'phrasebook'}
                    onClick={() => setStudioTab('phrasebook')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                      studioTab === 'phrasebook'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <BookOpen className="hidden sm:block w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">Phrasebook</span>
                  </button>
                </div>

                {/* MODE 1: LESSON PREVIEW + WORD-BY-WORD GLOSS */}
                {studioTab === 'next' && (
                  <div key="tab-next" className="space-y-3 flex-1 flex flex-col justify-between animate-panel-reveal">
                    <div className="grid grid-cols-2 gap-2">
                      {previewItems.map((item, idx) => {
                        const active = idx === selectedWordIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedWordIdx(idx);
                            }}
                            className={`text-left px-3.5 py-2.5 rounded-2xl transition-all cursor-pointer min-w-0 flex items-center justify-between gap-2 ${
                              active
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <div
                                className="text-xs font-bold truncate"
                                dir={course.rtl ? 'rtl' : 'ltr'}
                              >
                                {item.term}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  active ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {item.translation}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activePreviewItem && (
                      <div
                        key={activePreviewItem.id}
                        className="p-4 rounded-2xl bg-[#F7F9FC] space-y-2.5 animate-panel-reveal"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div
                            className="font-display text-lg font-bold text-slate-950 truncate"
                            dir={course.rtl ? 'rtl' : 'ltr'}
                          >
                            {activePreviewItem.term}
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 truncate shrink-0 max-w-[46%]">
                            /{activePreviewItem.phonetic}/
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-emerald-700 truncate">
                          {activePreviewItem.translation}
                        </div>

                        {(activePreviewItem.wordBreakdown?.length ||
                          activePreviewItem.exampleBreakdown?.length) && (
                          <div
                            className="flex flex-wrap gap-1.5"
                            dir={course.rtl ? 'rtl' : 'ltr'}
                          >
                            {(
                              activePreviewItem.wordBreakdown ??
                              activePreviewItem.exampleBreakdown ??
                              []
                            )
                              .slice(0, 6)
                              .map((tok, tIdx) => (
                                <span
                                  key={`${tok.w}-${tIdx}`}
                                  className="inline-flex items-baseline gap-1 px-2.5 py-1 rounded-xl bg-white shadow-[0_1px_4px_rgba(15,23,42,0.05)] text-[11px] leading-tight"
                                >
                                  <span className="font-semibold text-slate-950">{tok.w}</span>
                                  <span className="text-slate-500" dir="ltr">
                                    = {tok.m}
                                  </span>
                                </span>
                              ))}
                          </div>
                        )}


                        <p className="text-[11px] text-slate-600 leading-snug truncate">
                          <span className="font-semibold text-amber-700">Tip: </span>
                          {activePreviewItem.memoryTip}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* MODE 2: INTERACTIVE WORD BUILDER */}
                {studioTab === 'builder' && builderPuzzle && activeBuilderItem && (
                  <div key="tab-builder" className="space-y-3 flex-1 flex flex-col justify-between animate-panel-reveal">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-600 font-medium">
                        Arrange words in native order to earn +5 XP offline.
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowBuilderGloss((g) => !g)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            showBuilderGloss
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {showBuilderGloss ? 'Gloss On' : 'Gloss Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepBuilder(-1)}
                          aria-label="Previous phrase"
                          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11px] font-mono tabular-nums text-slate-600 px-1">
                          {builderIdx + 1}/{builderItems.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepBuilder(1)}
                          aria-label="Next phrase"
                          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F7F9FC] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-sky-700 font-semibold">
                          Build in {course.name}
                        </div>
                        <div className="text-sm font-bold text-slate-950 truncate">
                          “{builderPuzzle.promptEnglish}”
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPickedTileIds([]);
                            setBuilderStatus('idle');
                          }}
                          aria-label="Reset tiles"
                          className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 text-slate-600 shadow-xs flex items-center justify-center cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div
                      className={`min-h-[58px] p-3 rounded-2xl flex flex-wrap items-center gap-1.5 transition-colors ${
                        builderStatus === 'correct'
                          ? 'bg-emerald-50'
                          : builderStatus === 'wrong'
                          ? 'bg-rose-50'
                          : 'bg-slate-100/80'
                      }`}
                      dir={course.rtl ? 'rtl' : 'ltr'}
                    >
                      {pickedTileIds.length === 0 ? (
                        <span className="text-xs text-slate-400" dir="ltr">
                          Tap scrambled word tiles below to assemble this phrase…
                        </span>
                      ) : (
                        pickedTileIds.map((id) => {
                          const tile = builderPuzzle.tokens.find((t) => t.id === id);
                          if (!tile) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handleRemoveBuilderTile(id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                                builderStatus === 'correct'
                                  ? 'bg-emerald-600 text-white'
                                  : builderStatus === 'wrong'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white text-slate-950 hover:bg-rose-50'
                              }`}
                            >
                              {tile.word}
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2" dir={course.rtl ? 'rtl' : 'ltr'}>
                      {builderPuzzle.shuffled.map((tile) => {
                        const used = pickedTileIds.includes(tile.id);
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            disabled={used}
                            onClick={() => handleSelectBuilderTile(tile.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-baseline gap-1.5 ${
                              used
                                ? 'bg-slate-100 text-slate-300 cursor-default'
                                : 'bg-white hover:bg-sky-50 text-slate-950 shadow-[0_2px_8px_rgba(15,23,42,0.06)] cursor-pointer active:scale-95'
                            }`}
                          >
                            <span>{tile.word}</span>
                            {showBuilderGloss && tile.gloss && !used && (
                              <span className="text-[10px] font-normal text-slate-500" dir="ltr">
                                ({tile.gloss})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {builderStatus !== 'idle' && (
                      <div
                        className={`px-3.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold ${
                          builderStatus === 'correct'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        <span className="truncate">
                          {builderStatus === 'correct'
                            ? `Exact match: “${builderPuzzle.targetNative}” (+5 XP).`
                            : 'Almost there—tap any placed word to adjust its order.'}
                        </span>
                        {builderStatus === 'correct' && (
                          <button
                            type="button"
                            onClick={() => handleStepBuilder(1)}
                            className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Next Phrase
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* MODE 3: INSTANT OFFLINE FLASH DRILL */}
                {studioTab === 'flash' && activeFlashItem && (
                  <div key="tab-flash" className="space-y-3 flex-1 flex flex-col justify-between animate-panel-reveal">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Tap card to reveal meaning and word-by-word gloss.</span>
                      <span className="font-mono text-[11px] tabular-nums shrink-0">
                        {flashIdx + 1}/{flashDeck.length} · {flashMasteredIds.length} mastered
                      </span>
                    </div>

                    <div
                      key={`${activeFlashItem.id}-${flashFlipped ? 'back' : 'front'}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setFlashFlipped((f) => !f);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFlashFlipped((f) => !f);
                        }
                      }}
                      className={`flex-1 min-h-[168px] p-5 rounded-2xl cursor-pointer flex flex-col items-center justify-center text-center gap-2 select-none animate-card-flip ${
                        flashFlipped
                          ? 'bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/80 shadow-[0_8px_26px_rgba(15,23,42,0.06)]'
                          : 'bg-[#F7F9FC] hover:bg-slate-100/80'
                      }`}
                    >
                      <div
                        className="font-display text-2xl sm:text-[26px] font-bold text-slate-950 text-balance"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {activeFlashItem.term}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
                        /{activeFlashItem.phonetic}/
                      </div>

                      {flashFlipped ? (
                        <div className="mt-1 space-y-2 animate-xp-rise max-w-full">
                          <div className="text-sm font-bold text-emerald-700">
                            {activeFlashItem.translation}
                          </div>
                          {(activeFlashItem.wordBreakdown?.length ||
                            activeFlashItem.exampleBreakdown?.length) && (
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              {(
                                activeFlashItem.wordBreakdown ??
                                activeFlashItem.exampleBreakdown ??
                                []
                              )
                                .slice(0, 5)
                                .map((tok, i) => (
                                  <span
                                    key={`${tok.w}-${i}`}
                                    className="px-2 py-0.5 rounded-lg bg-white text-[11px] text-slate-700 shadow-xs"
                                  >
                                    <strong>{tok.w}</strong> = {tok.m}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="mt-1 text-[11px] font-medium text-slate-400">
                          Tap anywhere on card to flip
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleGradeFlash(false)}
                          className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Again
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGradeFlash(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Got It (+3 XP)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE 4: OFFLINE CHAPTER PHRASEBOOK */}
                {studioTab === 'phrasebook' && (
                  <div key="tab-phrasebook" className="space-y-2.5 flex-1 flex flex-col animate-panel-reveal">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={phraseQuery}
                          onChange={(e) => setPhraseQuery(e.target.value)}
                          placeholder={`Search Chapter ${nextLesson.unitNumber} offline (${currentChapterItems.length} phrases)…`}
                          aria-label="Search current chapter phrases"
                          className="w-full pl-8 pr-8 py-1.5 rounded-full bg-slate-100/90 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                        />
                        {phraseQuery && (
                          <button
                            type="button"
                            onClick={() => setPhraseQuery('')}
                            aria-label="Clear phrase search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {filteredChapterPhrases.length} shown
                      </span>
                    </div>

                    <div className="max-h-[228px] overflow-y-auto space-y-1.5 pr-1">
                      {filteredChapterPhrases.map((item) => {
                        const glossList = (item.wordBreakdown ?? item.exampleBreakdown ?? []).slice(
                          0,
                          4
                        );
                        return (
                          <div
                            key={item.id}
                            className="px-3.5 py-2 rounded-2xl bg-[#F7F9FC] hover:bg-sky-50/70 transition-colors flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span
                                  className="text-xs font-bold text-slate-950 truncate"
                                  dir={course.rtl ? 'rtl' : 'ltr'}
                                >
                                  {item.term}
                                </span>
                                <span className="text-[10px] font-mono text-slate-500 truncate">
                                  /{item.phonetic}/
                                </span>
                              </div>
                              <div className="text-[11px] text-emerald-700 font-medium truncate">
                                {item.translation}
                              </div>
                              {glossList.length > 0 && (
                                <div className="text-[10px] text-slate-500 truncate">
                                  {glossList.map((g) => `${g.w}=${g.m}`).join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {filteredChapterPhrases.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-6">
                          No chapter phrases matched “{phraseQuery}”.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Full-Width 4-Metric Editorial Ledger */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 w-full">
          <div className="px-4 py-3.5 rounded-[24px] bg-white/92 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.06)] flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Active Chapter</div>
              <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="font-display text-lg font-bold text-slate-950">
                  Ch {nextLesson.unitNumber}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">
                  of {TOTAL_CHAPTERS} · {nextLesson.level}
                </span>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{width: `${Math.max(4, Math.round((nextLesson.unitNumber / TOTAL_CHAPTERS) * 100))}%`}}
              />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-[24px] bg-white/92 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.06)] flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Memory Vault</div>
              <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="font-display text-lg font-bold text-slate-950">
                  {retention.learnedCount}
                </span>
                <span className="text-[11px] text-slate-500">words saved</span>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-slate-800 transition-all duration-500"
                style={{width: `${Math.min(100, Math.max(4, Math.round((retention.learnedCount / 768) * 100)))}%`}}
              />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-[24px] bg-white/92 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.06)] flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Recall Strength</div>
              <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="font-display text-lg font-bold text-sky-700">
                  {retention.retentionPct}%
                </span>
                <span className="text-[11px] text-slate-500">{retention.dueCount} due</span>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-500"
                style={{width: `${Math.max(4, retention.retentionPct)}%`}}
              />
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-[24px] bg-white/92 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_10px_28px_-8px_rgba(15,23,42,0.06)] flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] text-slate-500 font-medium">Total Progress</div>
              <div className="mt-0.5 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="font-display text-lg font-bold text-amber-700">
                  {progress.totalXP} XP
                </span>
                <span className="text-[11px] text-slate-500">{progress.streakDays}d streak</span>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{width: `${Math.min(100, Math.max(6, Math.round((progress.todayXP / Math.max(1, progress.reminders.dailyGoalXP)) * 100)))}%`}}
              />
            </div>
          </div>
        </section>

        {/* Row 3.5: Daily Mastery Quests + Offline Study Focus Timer */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full">
          {/* Daily Mastery Quests */}
          <div className="lg:col-span-7 rounded-[26px] bg-white/92 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] shadow-[0_14px_36px_-10px_rgba(15,23,42,0.07)] p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-xs font-bold text-slate-900">Daily Mastery Quests</span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {dailyQuests.claimedIds.length}/{DAILY_QUEST_DEFS.length} claimed today
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DAILY_QUEST_DEFS.map((q) => {
                const current = dailyQuests[q.metric];
                const pct = Math.min(100, Math.round((current / q.target) * 100));
                const ready = current >= q.target;
                const claimed = dailyQuests.claimedIds.includes(q.id);

                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl p-3 flex flex-col justify-between gap-2 transition-colors ring-1 ${
                      claimed
                        ? 'bg-emerald-50/80 ring-emerald-200/70'
                        : ready
                        ? 'bg-amber-50/90 ring-amber-200/70'
                        : 'bg-[#F7F9FC] ring-slate-900/[0.04]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-slate-900 truncate">
                          {q.title}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-amber-700 shrink-0">
                          +{q.rewardXP}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                        {q.subtitle}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500">
                        <span>
                          {Math.min(current, q.target)}/{q.target}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            claimed
                              ? 'bg-emerald-500'
                              : ready
                              ? 'bg-amber-500'
                              : 'bg-slate-900'
                          }`}
                          style={{width: `${pct}%`}}
                        />
                      </div>

                      {claimed ? (
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 pt-0.5">
                          <Check className="w-3 h-3" />
                          <span>Claimed</span>
                        </div>
                      ) : ready ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClaimQuest(q.id, q.rewardXP);
                          }}
                          className="w-full py-1 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white text-[10px] font-bold transition-colors cursor-pointer"
                        >
                          Claim +{q.rewardXP} XP
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Offline Study Focus Timer */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-[26px] bg-gradient-to-br from-slate-950 via-[#0E172A] to-slate-900 text-white ring-1 ring-white/[0.08] shadow-[0_20px_50px_-14px_rgba(15,23,42,0.34)] p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div
              className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl opacity-25 bg-emerald-400"
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-white">Offline Focus Sprint</span>
              </div>
              <div className="flex items-center gap-1">
                {[5, 10, 15].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setFocusRunning(false);
                      setFocusMinutes(mins);
                      setFocusSecondsLeft(mins * 60);
                      setFocusFinished(false);
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      focusMinutes === mins
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-white">
                  {String(Math.floor(focusSecondsLeft / 60)).padStart(2, '0')}:
                  {String(focusSecondsLeft % 60).padStart(2, '0')}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {focusFinished
                    ? 'Focus block complete (+10 XP awarded)'
                    : focusRunning
                    ? 'Deep immersion active · stay focused'
                    : 'Complete a timed block for +10 bonus XP'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setFocusFinished(false);
                    if (focusSecondsLeft === 0) {
                      setFocusSecondsLeft(focusMinutes * 60);
                    }
                    setFocusRunning((r) => !r);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {focusRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{focusSecondsLeft < focusMinutes * 60 && focusSecondsLeft > 0 ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocusRunning(false);
                    setFocusSecondsLeft(focusMinutes * 60);
                    setFocusFinished(false);
                  }}
                  aria-label="Reset focus timer"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{
                  width: `${Math.round(
                    ((focusMinutes * 60 - focusSecondsLeft) / Math.max(1, focusMinutes * 60)) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        </section>

        {/* Row 4: Interactive 6-Tier CEFR Mastery Horizon Strip */}
        <section className="rounded-[26px] bg-white/92 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] hover:shadow-[0_18px_40px_-10px_rgba(15,23,42,0.10)] transition-all px-4 sm:px-5 py-4">
          <button
            type="button"
            onClick={onStartRoadMap}
            aria-label="Open Golden Thread Road Map to inspect all 6 CEFR levels"
            className="w-full space-y-2.5 text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                CEFR A1–C2 Mastery Horizon · Golden Thread Road Map
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 group-hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
                <span>Explore {lessons.length} Stops</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:gap-3.5">
              {CEFR_LEVELS.map((tier) => {
                const tierLessons = lessons.filter((l) => l.level === tier.level);
                const tierDone = tierLessons.filter((l) => completedSet.has(l.id)).length;
                const pct = Math.round((tierDone / Math.max(1, tierLessons.length)) * 100);
                const isCurrentTier = nextLesson.level === tier.level;
                const tierColor = TIER_ACCENTS[tier.level] ?? theme.masteryStroke;

                return (
                  <div key={tier.level} className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono tabular-nums">
                      <span
                        className="font-bold"
                        style={{color: isCurrentTier ? tierColor : '#64748B'}}
                      >
                        {tier.level}
                      </span>
                      <span className="text-slate-400 hidden sm:inline">
                        {tierDone}/{tierLessons.length}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(isCurrentTier && pct === 0 ? 16 : 0, pct)}%`,
                          backgroundColor: tierColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </button>
        </section>
      </div>
    </div>
  );
};
