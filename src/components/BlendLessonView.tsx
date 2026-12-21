import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Columns2,
  HelpCircle,
  Layers,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import type {LanguageCourse} from '../types/curriculum';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import {
  makeMemoryEntryId,
  type MemoryItemSeed,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

type FontScale = 'sm' | 'md' | 'lg';

export interface BlendCourseStyle {
  solidBg: string;
  solidText: string;
  softBg: string;
  softText: string;
  border: string;
  bar: string;
}

export const BLEND_PALETTE: BlendCourseStyle[] = [
  {
    solidBg: 'bg-emerald-600',
    solidText: 'text-white',
    softBg: 'bg-emerald-50',
    softText: 'text-emerald-800',
    border: 'border-emerald-200',
    bar: 'bg-emerald-500',
  },
  {
    solidBg: 'bg-sky-600',
    solidText: 'text-white',
    softBg: 'bg-sky-50',
    softText: 'text-sky-800',
    border: 'border-sky-200',
    bar: 'bg-sky-500',
  },
  {
    solidBg: 'bg-indigo-600',
    solidText: 'text-white',
    softBg: 'bg-indigo-50',
    softText: 'text-indigo-800',
    border: 'border-indigo-200',
    bar: 'bg-indigo-500',
  },
  {
    solidBg: 'bg-rose-600',
    solidText: 'text-white',
    softBg: 'bg-rose-50',
    softText: 'text-rose-800',
    border: 'border-rose-200',
    bar: 'bg-rose-500',
  },
  {
    solidBg: 'bg-amber-600',
    solidText: 'text-white',
    softBg: 'bg-amber-50',
    softText: 'text-amber-900',
    border: 'border-amber-200',
    bar: 'bg-amber-500',
  },
  {
    solidBg: 'bg-teal-600',
    solidText: 'text-white',
    softBg: 'bg-teal-50',
    softText: 'text-teal-800',
    border: 'border-teal-200',
    bar: 'bg-teal-500',
  },
  {
    solidBg: 'bg-violet-600',
    solidText: 'text-white',
    softBg: 'bg-violet-50',
    softText: 'text-violet-800',
    border: 'border-violet-200',
    bar: 'bg-violet-500',
  },
  {
    solidBg: 'bg-orange-600',
    solidText: 'text-white',
    softBg: 'bg-orange-50',
    softText: 'text-orange-900',
    border: 'border-orange-200',
    bar: 'bg-orange-500',
  },
];

export function getCourseShortCode(courseId: string): string {
  const map: Record<string, string> = {
    english: 'EN',
    bangla: 'BN',
    spanish: 'ES',
    french: 'FR',
    german: 'DE',
    italian: 'IT',
    portuguese: 'PT',
    russian: 'RU',
    dutch: 'NL',
    greek: 'EL',
    swedish: 'SV',
    polish: 'PL',
    norwegian: 'NO',
    japanese: 'JA',
    mandarin: 'ZH',
    korean: 'KO',
    vietnamese: 'VI',
    indonesian: 'ID',
    hindi: 'HI',
    arabic: 'AR',
    turkish: 'TR',
    swahili: 'SW',
    thai: 'TH',
    urdu: 'UR',
    persian: 'FA',
    hebrew: 'HE',
    ukrainian: 'UK',
    czech: 'CS',
    finnish: 'FI',
    romanian: 'RO',
    melayu: 'MS',
    tagalog: 'TL',
    hungarian: 'HU',
    danish: 'DA',
    bulgarian: 'BG',
    croatian: 'HR',
    serbian: 'SR',
    slovak: 'SK',
    tamil: 'TA',
    telugu: 'TE',
    punjabi: 'PA',
    hausa: 'HA',
  };
  return map[courseId] ?? courseId.slice(0, 2).toUpperCase();
}

export interface BlendLessonEntry {
  course: LanguageCourse;
  lesson: DeepLesson;
}

type BlendSlide =
  | {
      kind: 'word';
      key: string;
      entryIndex: number;
      course: LanguageCourse;
      lesson: DeepLesson;
      item: DeepTeachItem;
      itemNumInCourse: number;
      totalInCourse: number;
    }
  | {
      kind: 'pick';
      key: string;
      entryIndex: number;
      course: LanguageCourse;
      lesson: DeepLesson;
      item: DeepTeachItem;
      options: string[];
      correctIndex: number;
    }
  | {
      kind: 'dialogue';
      key: string;
      entryIndex: number;
      course: LanguageCourse;
      lesson: DeepLesson;
    }
  | {
      kind: 'quiz';
      key: string;
      entryIndex: number;
      course: LanguageCourse;
      lesson: DeepLesson;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      hint?: string;
    }
  | {
      kind: 'complete';
      key: string;
    };

interface BlendLessonViewProps {
  entries: BlendLessonEntry[];
  stopNumber: number;
  totalStops: number;
  completedLessonIds: string[];
  fontScale?: FontScale;
  showPhonetics?: boolean;
  dailyPace?: 'baby' | 'steady' | 'deep';
  memoryVault?: Record<string, MemoryVaultEntry>;
  onToggleBookmarkForCourse?: (courseId: string, item: MemoryItemSeed) => void;
  onRecordTrickyWord?: (courseId: string, term: string) => void;
  onBack: () => void;
  onAwardXP: (xp: number, minutes?: number) => void;
  onCompleteBlendStop: (
    stopNumber: number,
    stars: number,
    entries: BlendLessonEntry[]
  ) => void;
  onOpenPrevStop?: () => void;
  onOpenNextStop?: () => void;
}

export const BlendLessonView: React.FC<BlendLessonViewProps> = ({
  entries,
  stopNumber,
  totalStops,
  completedLessonIds,
  fontScale = 'md',
  showPhonetics = true,
  dailyPace = 'steady',
  memoryVault = {},
  onToggleBookmarkForCourse,
  onRecordTrickyWord,
  onBack,
  onAwardXP,
  onCompleteBlendStop,
  onOpenPrevStop,
  onOpenNextStop,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [scoreMap, setScoreMap] = useState<Record<string, boolean>>({});
  const [savedCompletion, setSavedCompletion] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const perCourseCount =
    dailyPace === 'baby'
      ? 2
      : dailyPace === 'deep'
      ? entries.length <= 3
        ? 6
        : 4
      : entries.length <= 2
      ? 4
      : entries.length <= 4
      ? 3
      : 2;

  const slides = useMemo<BlendSlide[]>(() => {
    const deck: BlendSlide[] = [];

    // 1. Interleaved round-robin baby steps: Word -> Quick 2-choice Pick per language!
    for (let round = 0; round < perCourseCount; round++) {
      entries.forEach((entry, entryIdx) => {
        const items = entry.lesson.teachItems;
        if (items.length === 0) return;
        const item = items[round % items.length];
        if (!item) return;

        deck.push({
          kind: 'word',
          key: `w-${entry.course.id}-${round}`,
          entryIndex: entryIdx,
          course: entry.course,
          lesson: entry.lesson,
          item,
          itemNumInCourse: round + 1,
          totalInCourse: Math.min(perCourseCount, items.length),
        });

        // Build a super-easy 2-choice distractor from the same language
        const alt =
          items.find((x) => x.translation !== item.translation) ??
          entry.lesson.teachItems[(round + 1) % items.length];
        const distractor =
          alt && alt.translation !== item.translation
            ? alt.translation
            : 'See you tomorrow';
        const correctFirst = (entryIdx + round + stopNumber) % 2 === 0;
        const options = correctFirst
          ? [item.translation, distractor]
          : [distractor, item.translation];

        deck.push({
          kind: 'pick',
          key: `p-${entry.course.id}-${round}`,
          entryIndex: entryIdx,
          course: entry.course,
          lesson: entry.lesson,
          item,
          options,
          correctIndex: options.indexOf(item.translation),
        });
      });
    }

    // 2. Mini real-life chat turn per language (clearly labeled)
    entries.forEach((entry, entryIdx) => {
      if (entry.lesson.dialogueTurns.length > 0) {
        deck.push({
          kind: 'dialogue',
          key: `d-${entry.course.id}`,
          entryIndex: entryIdx,
          course: entry.course,
          lesson: entry.lesson,
        });
      }
    });

    // 3. One crisp final check question per language
    entries.forEach((entry, entryIdx) => {
      const q = entry.lesson.exercises[0];
      if (q) {
        deck.push({
          kind: 'quiz',
          key: `q-${entry.course.id}`,
          entryIndex: entryIdx,
          course: entry.course,
          lesson: entry.lesson,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          hint: q.sentenceWithBlank,
        });
      }
    });

    deck.push({kind: 'complete', key: 'blend-complete'});
    return deck;
  }, [entries, perCourseCount, stopNumber]);

  useEffect(() => {
    setSlideIndex(0);
    setSelectedOpt(null);
    setScoreMap({});
    setSavedCompletion(false);
  }, [stopNumber, entries.map((e) => e.course.id).join(',')]);

  const current = slides[Math.min(slideIndex, Math.max(0, slides.length - 1))];
  const isCompleteSlide = current?.kind === 'complete';
  const activeEntryIndex =
    current && current.kind !== 'complete' ? current.entryIndex : 0;
  const activeEntry = entries[activeEntryIndex] ?? entries[0];
  const activeStyle = BLEND_PALETTE[activeEntryIndex % BLEND_PALETTE.length];

  const progressPct = useMemo(() => {
    if (slides.length <= 1) return 100;
    return Math.round(((slideIndex + 1) / slides.length) * 100);
  }, [slideIndex, slides.length]);

  const handlePickOption = useCallback(
    (idx: number) => {
      if (!current || (current.kind !== 'pick' && current.kind !== 'quiz')) return;
      if (selectedOpt !== null) return;
      setSelectedOpt(idx);
      const isRight = idx === current.correctIndex;
      setScoreMap((prev) => ({...prev, [current.key]: isRight}));
      if (isRight) {
        onAwardXP(current.kind === 'quiz' ? 12 : 6, 0);
      } else {
        const trickyTerm =
          current.kind === 'pick'
            ? current.item.term
            : current.lesson.teachItems[0]?.term;
        if (trickyTerm) {
          onRecordTrickyWord?.(current.course.id, trickyTerm);
        }
      }
    },
    [current, selectedOpt, onAwardXP, onRecordTrickyWord]
  );

  const finalizeIfNeeded = useCallback(() => {
    if (savedCompletion) return;
    setSavedCompletion(true);
    const quizVals = Object.values(scoreMap);
    const rightCount = quizVals.filter(Boolean).length;
    const ratio = quizVals.length > 0 ? rightCount / quizVals.length : 1;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : 1;
    onCompleteBlendStop(stopNumber, stars, entries);
  }, [entries, onCompleteBlendStop, savedCompletion, scoreMap, stopNumber]);

  const goNext = useCallback(() => {
    if (slideIndex < slides.length - 1) {
      const nextIdx = slideIndex + 1;
      setSlideIndex(nextIdx);
      setSelectedOpt(null);
      if (slides[nextIdx]?.kind === 'complete') {
        finalizeIfNeeded();
      }
    }
  }, [finalizeIfNeeded, slideIndex, slides]);

  const goPrev = useCallback(() => {
    if (slideIndex > 0) {
      setSlideIndex((prev) => prev - 1);
      setSelectedOpt(null);
    }
  }, [slideIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (compareOpen) {
          setCompareOpen(false);
          return;
        }
        onBack();
        return;
      }
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !isCompleteSlide)) {
        if (current && (current.kind === 'pick' || current.kind === 'quiz') && selectedOpt === null) {
          return;
        }
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (
          current &&
          (current.kind === 'pick' || current.kind === 'quiz') &&
          idx < current.options.length
        ) {
          handlePickOption(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareOpen, current, goNext, goPrev, handlePickOption, isCompleteSlide, onBack, selectedOpt]);

  const termSizeClass =
    fontScale === 'lg'
      ? 'text-3xl sm:text-5xl'
      : fontScale === 'sm'
      ? 'text-2xl sm:text-3xl'
      : 'text-3xl sm:text-4xl';

  const bodySizeClass =
    fontScale === 'lg'
      ? 'text-lg sm:text-xl'
      : fontScale === 'sm'
      ? 'text-sm sm:text-base'
      : 'text-base sm:text-lg';

  const primaryLesson = activeEntry?.lesson;

  const syncedCompletedAfterThis = useMemo(() => {
    const sample = entries[0];
    if (!sample) return 0;
    const baseDone = completedLessonIds.filter((id) =>
      id.startsWith(`${sample.course.id}:L`)
    ).length;
    const thisAlreadyDone = completedLessonIds.includes(
      `${sample.course.id}:L${stopNumber}`
    );
    return Math.min(totalStops, baseDone + (savedCompletion && !thisAlreadyDone ? 1 : 0));
  }, [completedLessonIds, entries, savedCompletion, stopNumber, totalStops]);

  const canAdvance =
    current && (current.kind === 'pick' || current.kind === 'quiz')
      ? selectedOpt !== null
      : true;

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Crisp Matched-Height Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-3 pb-2.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="h-9 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    <Layers className="w-3.5 h-3.5" />
                    Blend Stop {stopNumber}/{totalStops}
                  </span>
                  {primaryLesson && (
                    <span className="text-[11px] font-mono text-slate-400">
                      · Ch {primaryLesson.unitNumber} · {primaryLesson.level}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Active Language Rotation Strip — unmistakably shows which language is given now */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {entries.map((entry, idx) => {
              const st = BLEND_PALETTE[idx % BLEND_PALETTE.length];
              const isActive = !isCompleteSlide && idx === activeEntryIndex;
              return (
                <div
                  key={entry.course.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all border ${
                    isActive
                      ? `${st.solidBg} ${st.solidText} border-transparent shadow-sm scale-[1.03]`
                      : 'bg-slate-50 text-slate-500 border-slate-200/80 opacity-75'
                  }`}
                >
                  <span className="font-mono font-bold tracking-wide">
                    {getCourseShortCode(entry.course.id)}
                  </span>
                  <span>{entry.course.name}</span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Thicker Crisp Progress Bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isCompleteSlide ? 'bg-emerald-500' : activeStyle.bar
              }`}
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>
      </header>

      {/* Main Centered Minimal-Scroll Learning Stage */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-3 sm:px-6 py-5 sm:py-8 flex flex-col justify-center">
        {current && current.kind !== 'complete' && (
          <section className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_14px_40px_rgba(15,23,42,0.06)] overflow-hidden">
            {/* Vivid Active Language Banner inside the card */}
            <div
              className={`px-5 py-3 flex items-center justify-between gap-3 ${activeStyle.solidBg} ${activeStyle.solidText}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-white/20 text-[11px] font-mono font-bold tracking-wider shrink-0">
                  {getCourseShortCode(current.course.id)}
                </span>
                <div className="flex items-baseline gap-2 min-w-0 flex-wrap">
                  <span className="text-sm sm:text-base font-bold truncate">
                    {current.course.name}
                  </span>
                  <span className="text-xs opacity-90 truncate">
                    {current.course.nativeName}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono font-semibold bg-black/15 px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                {activeEntryIndex + 1} of {entries.length} · Now
              </span>
            </div>

            <div className="p-5 sm:p-8 flex flex-col gap-5">
              {/* WORD SLIDE */}
              {current.kind === 'word' && (() => {
                const entryId = makeMemoryEntryId(current.course.id, current.item.term);
                const isBookmarked = Boolean(memoryVault[entryId]?.bookmarked);
                const handleBookmark = () => {
                  onToggleBookmarkForCourse?.(current.course.id, {
                    term: current.item.term,
                    phonetic: current.item.phonetic,
                    translation: current.item.translation,
                    partOfSpeech: current.item.partOfSpeech,
                    memoryTip: current.item.memoryTip,
                    wordBreakdown: current.item.wordBreakdown,
                    exampleNative: current.item.exampleNative,
                    exampleEnglish: current.item.exampleEnglish,
                    exampleBreakdown: current.item.exampleBreakdown,
                    lessonNumber: current.lesson.lessonNumber,
                  });
                };
                return (
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="w-16 shrink-0 hidden sm:block" aria-hidden="true" />
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${activeStyle.softBg} ${activeStyle.softText} ${activeStyle.border}`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {current.course.name} Word {current.itemNumInCourse}/{current.totalInCourse}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCompareOpen(true)}
                        title="Compare across selected languages"
                        aria-label="Compare word across languages"
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-950 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                      </button>
                      {onToggleBookmarkForCourse && (
                        <button
                          type="button"
                          onClick={handleBookmark}
                          title={isBookmarked ? 'Remove bookmark' : 'Bookmark to Memory Vault'}
                          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark word'}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            isBookmarked
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-amber-700'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500' : ''}`} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    dir={current.course.rtl ? 'rtl' : 'ltr'}
                    className={`${termSizeClass} font-bold tracking-tight text-slate-950 leading-snug break-words max-w-full`}
                  >
                    {current.item.term}
                  </div>

                  {showPhonetics && current.item.phonetic && (
                    <div className="text-sm sm:text-base font-mono text-slate-500 break-words max-w-full">
                      /{current.item.phonetic}/
                    </div>
                  )}

                  <div className="w-16 h-px bg-slate-200" />

                  <div className="text-xl sm:text-2xl font-bold text-slate-900 break-words max-w-full">
                    {current.item.translation}
                  </div>

                  {current.item.exampleNative && (
                    <div className="w-full rounded-2xl bg-slate-50 border border-slate-200/70 px-4 py-3 text-left flex flex-col gap-1">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        In a real {current.course.name} sentence
                      </div>
                      <div
                        dir={current.course.rtl ? 'rtl' : 'ltr'}
                        className={`${bodySizeClass} font-semibold text-slate-900 break-words`}
                      >
                        {current.item.exampleNative}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-600 break-words">
                        {current.item.exampleEnglish}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* QUICK 2-CHOICE PICK SLIDE */}
              {current.kind === 'pick' && (
                <div className="flex flex-col items-center text-center gap-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${activeStyle.softBg} ${activeStyle.softText} ${activeStyle.border}`}
                  >
                    Quick Pick · {current.course.name}
                  </span>

                  <div
                    dir={current.course.rtl ? 'rtl' : 'ltr'}
                    className={`${termSizeClass} font-bold text-slate-950 leading-snug break-words max-w-full`}
                  >
                    {current.item.term}
                  </div>

                  {showPhonetics && current.item.phonetic && (
                    <div className="text-sm font-mono text-slate-500">
                      /{current.item.phonetic}/
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-slate-500">
                    Tap the matching meaning in English
                  </p>

                  <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {current.options.map((opt, idx) => {
                      const picked = selectedOpt === idx;
                      const isRight = idx === current.correctIndex;
                      let btnStyle =
                        'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900';
                      if (selectedOpt !== null) {
                        if (isRight) {
                          btnStyle =
                            'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500';
                        } else if (picked) {
                          btnStyle =
                            'bg-rose-50 border-rose-400 text-rose-900';
                        } else {
                          btnStyle =
                            'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                        }
                      }
                      return (
                        <button
                          key={opt + idx}
                          type="button"
                          onClick={() => handlePickOption(idx)}
                          className={`p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${btnStyle}`}
                        >
                          <span className={`${bodySizeClass} font-semibold break-words`}>
                            {opt}
                          </span>
                          {selectedOpt !== null && isRight && (
                            <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                          )}
                          {selectedOpt !== null && picked && !isRight && (
                            <X className="w-5 h-5 text-rose-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MINI DIALOGUE SLIDE */}
              {current.kind === 'dialogue' && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${activeStyle.softBg} ${activeStyle.softText} ${activeStyle.border}`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Mini Chat · {current.course.name}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {current.lesson.dialogueTurns.slice(0, 2).map((turn) => {
                      const isYou = turn.role === 'You';
                      return (
                        <div
                          key={turn.id}
                          className={`rounded-2xl p-4 border flex flex-col gap-1 ${
                            isYou
                              ? `${activeStyle.softBg} ${activeStyle.border}`
                              : 'bg-slate-50 border-slate-200/80'
                          }`}
                        >
                          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                            {turn.speaker}
                          </div>
                          <div
                            dir={current.course.rtl ? 'rtl' : 'ltr'}
                            className={`${bodySizeClass} font-bold text-slate-950 break-words`}
                          >
                            {turn.native}
                          </div>
                          {showPhonetics && turn.phonetic && (
                            <div className="text-xs font-mono text-slate-500 break-words">
                              /{turn.phonetic}/
                            </div>
                          )}
                          <div className="text-xs sm:text-sm text-slate-700 break-words">
                            {turn.english}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FINAL CHECK QUIZ SLIDE */}
              {current.kind === 'quiz' && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${activeStyle.softBg} ${activeStyle.softText} ${activeStyle.border}`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Final Check · {current.course.name}
                    </span>
                  </div>

                  <div
                    dir={current.course.rtl ? 'rtl' : 'ltr'}
                    className={`${bodySizeClass} font-bold text-slate-950 break-words`}
                  >
                    {current.prompt}
                  </div>
                  {showPhonetics && current.hint && (
                    <div className="text-sm font-mono text-slate-500 break-words">
                      {current.hint}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5">
                    {current.options.map((opt, idx) => {
                      const picked = selectedOpt === idx;
                      const isRight = idx === current.correctIndex;
                      let style =
                        'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900';
                      if (selectedOpt !== null) {
                        if (isRight) {
                          style =
                            'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500';
                        } else if (picked) {
                          style = 'bg-rose-50 border-rose-400 text-rose-900';
                        } else {
                          style = 'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                        }
                      }
                      return (
                        <button
                          key={opt + idx}
                          type="button"
                          onClick={() => handlePickOption(idx)}
                          className={`px-4 py-3 rounded-2xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${style}`}
                        >
                          <span className="text-sm sm:text-base font-semibold break-words">
                            {opt}
                          </span>
                          {selectedOpt !== null && isRight && (
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          {selectedOpt !== null && picked && !isRight && (
                            <X className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOpt !== null && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm text-slate-700">
                      {current.explanation}
                    </div>
                  )}
                </div>
              )}

              {/* Previous / Next Navigation Bar */}
              <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={slideIndex === 0}
                  className={`h-11 px-4 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold transition-all ${
                    slideIndex === 0
                      ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canAdvance}
                  className={`h-11 px-5 rounded-full inline-flex items-center gap-1.5 text-sm font-bold transition-all ${
                    canAdvance
                      ? 'bg-slate-950 hover:bg-slate-800 text-white cursor-pointer shadow-sm'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>
                    {slideIndex === slides.length - 2 ? 'Finish Stop' : 'Next'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Synced Simultaneous Completion Screen */}
        {isCompleteSlide && (
          <section className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_14px_40px_rgba(15,23,42,0.06)] p-6 sm:p-8 flex flex-col items-center text-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Award className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                Combined Stop {stopNumber} Complete!
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                All {entries.length} languages advanced together in lockstep and are saved to finish at Stop {totalStops}.
              </p>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {entries.map((entry, idx) => {
                const st = BLEND_PALETTE[idx % BLEND_PALETTE.length];
                const courseDoneCount = completedLessonIds.filter((id) =>
                  id.startsWith(`${entry.course.id}:L`)
                ).length;
                const pct = Math.min(
                  100,
                  Math.round(
                    (Math.max(courseDoneCount, syncedCompletedAfterThis) / totalStops) * 100
                  )
                );
                return (
                  <div
                    key={entry.course.id}
                    className={`rounded-2xl border p-3.5 text-left flex flex-col gap-2 ${st.softBg} ${st.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${st.solidBg} ${st.solidText}`}
                        >
                          {getCourseShortCode(entry.course.id)}
                        </span>
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {entry.course.name}
                        </span>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${st.bar}`}
                        style={{width: `${Math.max(pct, 2)}%`}}
                      />
                    </div>
                    <div className="text-[11px] font-mono font-semibold text-slate-600">
                      Stop {stopNumber}/{totalStops} synced · {pct}%
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="w-full flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {onOpenPrevStop && stopNumber > 1 && (
                <button
                  type="button"
                  onClick={onOpenPrevStop}
                  className="h-11 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous ({stopNumber - 1})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onBack}
                className="h-11 px-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold cursor-pointer"
              >
                Dashboard
              </button>

              {onOpenNextStop && stopNumber < totalStops && (
                <button
                  type="button"
                  onClick={onOpenNextStop}
                  className="h-11 px-6 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span>Next ({stopNumber + 1})</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Side-by-Side Multi-Language Comparison Modal */}
      {compareOpen && current && current.kind === 'word' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare word across languages"
          onClick={() => setCompareOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-md flex items-center justify-center p-4 animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85dvh] flex flex-col rounded-[28px] bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.08] shadow-[0_28px_80px_-16px_rgba(15,23,42,0.28)] p-5 sm:p-6 gap-4 animate-modal-in"
          >
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Side-by-Side · Word {current.itemNumInCourse}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-950 truncate mt-0.5">
                  {current.item.translation}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                aria-label="Close comparison"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 pr-0.5">
              {entries.map((entry, idx) => {
                const st = BLEND_PALETTE[idx % BLEND_PALETTE.length];
                const items = entry.lesson.teachItems;
                const matchedItem =
                  items[Math.min(Math.max(0, current.itemNumInCourse - 1), Math.max(0, items.length - 1))];
                if (!matchedItem) return null;
                return (
                  <div
                    key={entry.course.id}
                    className={`rounded-2xl border p-4 flex flex-col gap-1.5 ${st.softBg} ${st.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${st.solidBg} ${st.solidText}`}
                      >
                        {getCourseShortCode(entry.course.id)} · {entry.course.name}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate">
                        {entry.course.nativeName}
                      </span>
                    </div>
                    <div
                      dir={entry.course.rtl ? 'rtl' : 'ltr'}
                      className="text-2xl font-bold text-slate-950 leading-snug break-words mt-1"
                    >
                      {matchedItem.term}
                    </div>
                    {showPhonetics && matchedItem.phonetic && (
                      <div className="text-xs font-mono text-slate-500 break-words">
                        /{matchedItem.phonetic}/
                      </div>
                    )}
                    <div className="text-sm font-semibold text-slate-800">
                      {matchedItem.translation}
                    </div>
                    {matchedItem.exampleNative && (
                      <div className="pt-1.5 mt-1 border-t border-slate-900/[0.06] space-y-0.5">
                        <div
                          dir={entry.course.rtl ? 'rtl' : 'ltr'}
                          className="text-xs font-semibold text-slate-900 break-words"
                        >
                          {matchedItem.exampleNative}
                        </div>
                        <div className="text-[11px] text-slate-600 break-words">
                          {matchedItem.exampleEnglish}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
