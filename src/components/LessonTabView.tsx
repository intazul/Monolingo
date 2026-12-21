import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Brain,
  Check,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import type {DialogueTurn, LanguageCourse, QuizQuestion} from '../types/curriculum';
import {
  makeMemoryEntryId,
  type MemoryItemSeed,
  type MemoryRating,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

interface LessonTabViewProps {
  course: LanguageCourse;
  lesson: DeepLesson;
  totalCourseStops: number;
  completedCourseStopsCount: number;
  hasPrevLesson?: boolean;
  hasNextLesson: boolean;
  alreadyCompleted: boolean;
  dueMemoryItems: MemoryVaultEntry[];
  memoryVault: Record<string, MemoryVaultEntry>;
  backLabel?: string;
  onBack?: () => void;
  onBackToRoad: () => void;
  onAwardXP: (xp: number) => void;
  onReviewMemory: (entryId: string, rating: MemoryRating) => void;
  onToggleBookmark: (item: MemoryItemSeed) => void;
  onSaveNote: (item: MemoryItemSeed, note: string) => void;
  onRecordTrickyWord?: (term: string) => void;
  onCompleteLesson: (lesson: DeepLesson, stars: number, timedBonusXP?: number) => void;
  onOpenPrevLesson?: () => void;
  onOpenNextLesson: () => void;
}

type FontScale = 'md' | 'lg' | 'xl';

const FONT_SCALE_KEY = 'monolingua_lesson_font_scale_v1';

const SCALE_CLASSES: Record<
  FontScale,
  {
    hero: string;
    phonetic: string;
    translation: string;
    body: string;
    example: string;
    option: string;
    prompt: string;
  }
> = {
  md: {
    hero: 'text-[1.6rem] sm:text-[2.4rem]',
    phonetic: 'text-sm sm:text-base',
    translation: 'text-[1.05rem] sm:text-xl',
    body: 'text-xs sm:text-sm',
    example: 'text-[14px] sm:text-base',
    option: 'text-[13px] sm:text-[15px]',
    prompt: 'text-[1.05rem] sm:text-xl',
  },
  lg: {
    hero: 'text-[1.85rem] sm:text-[2.75rem]',
    phonetic: 'text-[15px] sm:text-lg',
    translation: 'text-[1.15rem] sm:text-2xl',
    body: 'text-[13.5px] sm:text-[15px]',
    example: 'text-[15px] sm:text-lg',
    option: 'text-[14px] sm:text-[15px]',
    prompt: 'text-[1.1rem] sm:text-2xl',
  },
  xl: {
    hero: 'text-[2.1rem] sm:text-[3.1rem]',
    phonetic: 'text-base sm:text-xl',
    translation: 'text-[1.25rem] sm:text-[1.6rem]',
    body: 'text-sm sm:text-base',
    example: 'text-base sm:text-xl',
    option: 'text-[15px] sm:text-base',
    prompt: 'text-[1.2rem] sm:text-2xl',
  },
};

type LessonSlide =
  | {kind: 'recall'; entry: MemoryVaultEntry}
  | {kind: 'intro'}
  | {kind: 'revision'}
  | {kind: 'word'; item: DeepTeachItem; itemIndex: number; totalItems: number}
  | {kind: 'pick'; item: DeepTeachItem; question: QuizQuestion; itemIndex: number; totalItems: number}
  | {kind: 'context'; item: DeepTeachItem; itemIndex: number; totalItems: number}
  | {kind: 'dialogue'; turns: DialogueTurn[]; pairIndex: number; totalPairs: number}
  | {kind: 'quiz'; question: QuizQuestion; qNum: number; qTotal: number}
  | {kind: 'recovery'}
  | {kind: 'complete'};

const WordGlossChips: React.FC<{
  tokens?: {w: string; m: string}[];
  rtl?: boolean;
  max?: number;
}> = ({tokens, rtl = false, max = 5}) => {
  if (!tokens || tokens.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-center gap-1.5 max-w-full min-w-0" dir={rtl ? 'rtl' : 'ltr'}>
      {tokens.slice(0, max).map((tok, i) => (
        <span
          key={`${tok.w}-${i}`}
          className="inline-flex flex-wrap items-baseline gap-x-1 max-w-full px-2.5 py-1 rounded-xl text-xs leading-tight bg-slate-50 text-slate-900 ring-1 ring-slate-900/[0.06] break-words [overflow-wrap:anywhere]"
        >
          <span className="font-semibold break-words [overflow-wrap:anywhere]">{tok.w}</span>
          <span className="text-slate-500 break-words [overflow-wrap:anywhere]" dir="ltr">
            = {tok.m}
          </span>
        </span>
      ))}
    </div>
  );
};

/**
 * Easy 2-option baby check shown right after meeting a single word.
 */
function buildBabyPickQuestion(
  item: DeepTeachItem,
  allItems: DeepTeachItem[],
  lesson: DeepLesson,
  idx: number
): QuizQuestion {
  const fallbacks = ['Excuse me', 'Good morning', 'Thank you', 'One water, please'];
  const pool = [
    ...allItems.filter((x) => x.term !== item.term).map((x) => x.translation),
    ...fallbacks,
  ];
  const distractor =
    pool.find((cand) => cand && cand !== item.translation) ?? 'Excuse me';

  const putCorrectFirst = (lesson.lessonNumber + idx) % 2 === 0;
  const options = putCorrectFirst
    ? [item.translation, distractor]
    : [distractor, item.translation];

  return {
    id: `${lesson.id}-pick-${idx}`,
    type: 'choice',
    prompt: `Which one means "${item.term}"?`,
    sentenceWithBlank: item.phonetic ? `/${item.phonetic}/` : undefined,
    options,
    correctIndex: options.indexOf(item.translation),
    explanation: `"${item.term}" means "${item.translation}".`,
  };
}

function teachItemToSeed(item: DeepTeachItem, lessonNumber: number): MemoryItemSeed {
  return {
    term: item.term,
    phonetic: item.phonetic,
    translation: item.translation,
    partOfSpeech: item.partOfSpeech,
    memoryTip: item.memoryTip,
    wordBreakdown: item.wordBreakdown,
    exampleNative: item.exampleNative,
    exampleEnglish: item.exampleEnglish,
    exampleBreakdown: item.exampleBreakdown,
    lessonNumber,
  };
}

function loadInitialFontScale(): FontScale {
  if (typeof window === 'undefined') return 'lg';
  try {
    const raw = window.localStorage.getItem(FONT_SCALE_KEY);
    if (raw === 'md' || raw === 'lg' || raw === 'xl') return raw;
  } catch {
    // ignore
  }
  return 'lg';
}

export const LessonTabView: React.FC<LessonTabViewProps> = ({
  course,
  lesson,
  totalCourseStops,
  completedCourseStopsCount,
  hasPrevLesson = false,
  hasNextLesson,
  alreadyCompleted,
  dueMemoryItems,
  memoryVault,
  backLabel = 'Dashboard',
  onBack,
  onBackToRoad,
  onAwardXP,
  onReviewMemory,
  onToggleBookmark,
  onSaveNote,
  onRecordTrickyWord,
  onCompleteLesson,
  onOpenPrevLesson,
  onOpenNextLesson,
}) => {
  const handleGoBack = onBack ?? onBackToRoad;
  const initialDueRef = useRef<MemoryVaultEntry[]>(dueMemoryItems);
  const lastLessonIdRef = useRef<string>('');
  if (lastLessonIdRef.current !== lesson.id) {
    lastLessonIdRef.current = lesson.id;
    initialDueRef.current = dueMemoryItems;
  }

  // True baby-step progression:
  // Recall (if due) -> [Word -> 2-Choice Easy Pick -> Real Sentence] x N -> Mini Chat -> Final Quiz -> Complete
  const baseSlides: LessonSlide[] = useMemo(() => {
    const list: LessonSlide[] = [];

    for (const entry of initialDueRef.current) {
      list.push({kind: 'recall', entry});
    }

    const isExamStop = lesson.lessonKind === 'checkpoint' || lesson.lessonKind === 'capstone';
    const isRevisionStop = lesson.lessonKind === 'revision';

    if (isRevisionStop) {
      list.push({kind: 'revision'});
    } else if (isExamStop) {
      list.push({kind: 'intro'});
    } else {
      lesson.teachItems.forEach((item, idx) => {
        list.push({
          kind: 'word',
          item,
          itemIndex: idx,
          totalItems: lesson.teachItems.length,
        });
        list.push({
          kind: 'pick',
          item,
          question: buildBabyPickQuestion(item, lesson.teachItems, lesson, idx),
          itemIndex: idx,
          totalItems: lesson.teachItems.length,
        });
        list.push({
          kind: 'context',
          item,
          itemIndex: idx,
          totalItems: lesson.teachItems.length,
        });
      });

      const turns = lesson.dialogueTurns;
      const totalPairs = Math.max(1, Math.ceil(turns.length / 2));
      for (let i = 0; i < turns.length; i += 2) {
        list.push({
          kind: 'dialogue',
          turns: turns.slice(i, i + 2),
          pairIndex: Math.floor(i / 2),
          totalPairs,
        });
      }
    }

    lesson.exercises.forEach((q, i) => {
      list.push({
        kind: 'quiz',
        question: q,
        qNum: i + 1,
        qTotal: lesson.exercises.length,
      });
    });

    list.push({kind: 'complete'});
    return list;
  }, [lesson]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'forward' | 'back'>('forward');
  const [inRecoveryMode, setInRecoveryMode] = useState(false);
  const [missedQuestions, setMissedQuestions] = useState<QuizQuestion[]>([]);
  const [recoveryIdx, setRecoveryIdx] = useState(0);

  const [recallRevealed, setRecallRevealed] = useState(false);
  const [fontScale, setFontScale] = useState<FontScale>(() => loadInitialFontScale());
  const [showPhonetics, setShowPhonetics] = useState(true);

  const [revisionPage, setRevisionPage] = useState<0 | 1 | 2>(0);
  const [revisionIndex, setRevisionIndex] = useState(0);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [totalTestAnswered, setTotalTestAnswered] = useState(0);
  const [totalTestCorrect, setTotalTestCorrect] = useState(0);
  const [sessionXP, setSessionXP] = useState(0);
  const [timedChallenge, setTimedChallenge] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [earnedStars, setEarnedStars] = useState(3);
  const completedEmittedRef = useRef(false);
  const reviewedRecallIdsRef = useRef<Set<string>>(new Set());
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const sc = SCALE_CLASSES[fontScale];

  const cycleFontScale = () => {
    const order: FontScale[] = ['md', 'lg', 'xl'];
    const next = order[(order.indexOf(fontScale) + 1) % order.length];
    setFontScale(next);
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setSlideIndex(0);
    setSlideDirection('forward');
    setInRecoveryMode(false);
    setMissedQuestions([]);
    setRecoveryIdx(0);
    setRecallRevealed(false);
    setRevisionPage(0);
    setRevisionIndex(0);
    setSelectedOption(null);
    setEliminatedOptions([]);
    setTotalTestAnswered(0);
    setTotalTestCorrect(0);
    setSessionXP(0);
    setTimedChallenge(false);
    setSecondsLeft(25);
    setEarnedStars(3);
    setNoteOpen(false);
    setNoteDraft('');
    completedEmittedRef.current = false;
    reviewedRecallIdsRef.current = new Set();
  }, [lesson.id]);

  useEffect(() => {
    stageRef.current?.scrollTo({top: 0});
  }, [slideIndex, recoveryIdx, inRecoveryMode, lesson.id]);

  const currentSlide: LessonSlide = inRecoveryMode
    ? {kind: 'recovery'}
    : baseSlides[slideIndex] ?? baseSlides[baseSlides.length - 1];

  const progressPct = inRecoveryMode
    ? 95
    : Math.round(((slideIndex + 1) / baseSlides.length) * 100);

  const overallStats = useMemo(() => {
    const safeTotal = Math.max(1, totalCourseStops);
    const doneNow = completedCourseStopsCount;
    const isCompleteSlide = currentSlide.kind === 'complete';
    const effectiveDone =
      alreadyCompleted || isCompleteSlide
        ? doneNow
        : doneNow + Math.min(0.95, (slideIndex / Math.max(1, baseSlides.length - 1)) * 0.9);
    const pct = Math.min(100, (effectiveDone / safeTotal) * 100);
    const exactCompletedPct = Math.min(100, (doneNow / safeTotal) * 100);
    return {
      pctText: pct.toFixed(1),
      exactText: exactCompletedPct.toFixed(1),
      doneNow,
      safeTotal,
    };
  }, [
    totalCourseStops,
    completedCourseStopsCount,
    alreadyCompleted,
    currentSlide.kind,
    slideIndex,
    baseSlides.length,
  ]);

  useEffect(() => {
    if (!timedChallenge) return;
    if (currentSlide.kind !== 'quiz') return;
    if (selectedOption !== null) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [timedChallenge, currentSlide.kind, selectedOption, slideIndex]);

  const finalizeLesson = useCallback(() => {
    if (!completedEmittedRef.current) {
      completedEmittedRef.current = true;
      const accuracy =
        totalTestAnswered > 0 ? totalTestCorrect / totalTestAnswered : 1;
      const stars = accuracy >= 0.85 ? 3 : accuracy >= 0.55 ? 2 : 1;
      const isGate = lesson.lessonKind === 'checkpoint' || lesson.lessonKind === 'capstone';
      const timedBonus = timedChallenge && isGate && accuracy >= 0.6 ? 15 : 0;
      setEarnedStars(stars);
      onCompleteLesson(lesson, stars, timedBonus);
      const completionBonus =
        lesson.lessonKind === 'capstone'
          ? 50
          : lesson.lessonKind === 'checkpoint'
          ? 35
          : lesson.lessonKind === 'revision'
          ? 25
          : 20;
      setSessionXP((x) => x + (alreadyCompleted ? 5 : completionBonus) + timedBonus);
    }
  }, [
    totalTestAnswered,
    totalTestCorrect,
    lesson,
    timedChallenge,
    onCompleteLesson,
    alreadyCompleted,
  ]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      setRecallRevealed(false);
      setSelectedOption(null);
      setEliminatedOptions([]);
      setSecondsLeft(25);
      setNoteOpen(false);

      const bounded = Math.max(0, Math.min(baseSlides.length - 1, nextIdx));
      setSlideDirection(bounded < slideIndex ? 'back' : 'forward');
      if (baseSlides[bounded]?.kind === 'complete') {
        if (!inRecoveryMode && missedQuestions.length > 0) {
          setInRecoveryMode(true);
          setRecoveryIdx(0);
          return;
        }
        setInRecoveryMode(false);
        finalizeLesson();
      }
      setSlideIndex(bounded);
    },
    [baseSlides, slideIndex, inRecoveryMode, missedQuestions.length, finalizeLesson]
  );

  const handleAdvanceRecovery = useCallback(() => {
    setSelectedOption(null);
    setEliminatedOptions([]);
    setSlideDirection('forward');
    if (recoveryIdx + 1 < missedQuestions.length) {
      setRecoveryIdx((i) => i + 1);
    } else {
      setInRecoveryMode(false);
      setMissedQuestions([]);
      finalizeLesson();
      setSlideIndex(baseSlides.length - 1);
    }
  }, [recoveryIdx, missedQuestions.length, finalizeLesson, baseSlides.length]);

  const handleAdvanceRecall = (entryId: string) => {
    if (!reviewedRecallIdsRef.current.has(entryId)) {
      reviewedRecallIdsRef.current.add(entryId);
      onReviewMemory(entryId, 'good');
      onAwardXP(5);
      setSessionXP((prev) => prev + 5);
    }
    goToSlide(slideIndex + 1);
  };

  const handlePickOption = (optIndex: number, question: QuizQuestion, isRecovery = false) => {
    if (selectedOption !== null || eliminatedOptions.includes(optIndex)) return;
    setSelectedOption(optIndex);
    const isCorrect = optIndex === question.correctIndex;
    if (!isRecovery) {
      setTotalTestAnswered((n) => n + 1);
      if (isCorrect) {
        setTotalTestCorrect((c) => c + 1);
        setSessionXP((x) => x + 10);
        onAwardXP(10);
      } else {
        setMissedQuestions((prev) =>
          prev.some((q) => q.id === question.id) ? prev : [...prev, question]
        );
        const term =
          currentSlide.kind === 'pick'
            ? currentSlide.item.term
            : lesson.teachItems[0]?.term;
        if (term) {
          onRecordTrickyWord?.(term);
        }
      }
    } else if (isCorrect) {
      setSessionXP((x) => x + 5);
      onAwardXP(5);
    }
  };

  const handleUseFiftyFifty = (question: QuizQuestion) => {
    if (selectedOption !== null || eliminatedOptions.length > 0) return;
    if (question.options.length <= 2) return;
    const wrongIndices = question.options
      .map((_, i) => i)
      .filter((i) => i !== question.correctIndex);
    setEliminatedOptions(wrongIndices.slice(0, 2));
  };

  const activeQuestion: QuizQuestion | null =
    currentSlide.kind === 'pick' || currentSlide.kind === 'quiz'
      ? currentSlide.question
      : currentSlide.kind === 'recovery'
      ? missedQuestions[recoveryIdx] ?? null
      : null;

  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === '?') {
      e.preventDefault();
      setShortcutsOpen((v) => !v);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      if (shortcutsOpen) {
        setShortcutsOpen(false);
      } else if (noteOpen) {
        setNoteOpen(false);
      } else {
        handleGoBack();
      }
      return;
    }

    if ((e.key === 'h' || e.key === 'H') && activeQuestion && selectedOption === null) {
      e.preventDefault();
      handleUseFiftyFifty(activeQuestion);
      return;
    }

    if (
      (e.key === 'b' || e.key === 'B') &&
      (currentSlide.kind === 'word' || currentSlide.kind === 'context')
    ) {
      e.preventDefault();
      onToggleBookmark(teachItemToSeed(currentSlide.item, lesson.lessonNumber));
      return;
    }

    if (e.key === 'ArrowLeft' && !inRecoveryMode && slideIndex > 0) {
      e.preventDefault();
      goToSlide(slideIndex - 1);
      return;
    }

    if (activeQuestion && selectedOption === null && ['1', '2', '3', '4'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (
        idx >= 0 &&
        idx < activeQuestion.options.length &&
        !eliminatedOptions.includes(idx)
      ) {
        e.preventDefault();
        handlePickOption(idx, activeQuestion, currentSlide.kind === 'recovery');
      }
      return;
    }

    if (e.key === 'Enter' || e.key === 'ArrowRight') {
      if (currentSlide.kind === 'recall') {
        e.preventDefault();
        if (!recallRevealed && e.key === 'Enter') {
          setRecallRevealed(true);
        } else {
          handleAdvanceRecall(currentSlide.entry.id);
        }
      } else if (
        currentSlide.kind === 'intro' ||
        currentSlide.kind === 'revision' ||
        currentSlide.kind === 'word' ||
        currentSlide.kind === 'context' ||
        currentSlide.kind === 'dialogue'
      ) {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (currentSlide.kind === 'recovery' && selectedOption !== null) {
        e.preventDefault();
        handleAdvanceRecovery();
      } else if (
        (currentSlide.kind === 'pick' || currentSlide.kind === 'quiz') &&
        selectedOption !== null
      ) {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (currentSlide.kind === 'complete' && e.key === 'Enter') {
        e.preventDefault();
        if (hasNextLesson) onOpenNextLesson();
        else onBackToRoad();
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeTeachItem =
    currentSlide.kind === 'word' || currentSlide.kind === 'context'
      ? currentSlide.item
      : undefined;
  const activeTeachEntry = activeTeachItem
    ? memoryVault[makeMemoryEntryId(course.id, activeTeachItem.term)]
    : undefined;

  const slideAnimKey = `${lesson.id}-${
    inRecoveryMode ? `rec-${recoveryIdx}` : `slide-${slideIndex}`
  }`;
  const slideAnimClass =
    slideDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward';

  return (
    <div
      className="h-full w-full overflow-hidden flex flex-col text-slate-900 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 14%, rgba(16,185,129,0.09), transparent 44%), radial-gradient(circle at 88% 18%, rgba(14,165,233,0.09), transparent 46%), linear-gradient(180deg, #F6F8FC 0%, #FFFFFF 100%)',
      }}
    >
      {/* Elevated High-Visibility Lesson Header */}
      <div className="shrink-0 bg-white/98 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.16)]">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-0 sm:min-h-[64px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 min-w-0">
          {/* Primary Row on Mobile: Back + Stop Meta + Controls | Left Zone on Desktop: Back + Title */}
          <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3.5 min-w-0 sm:flex-1">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={handleGoBack}
                title={`Back to ${backLabel} (Esc)`}
                aria-label={`Back to ${backLabel}`}
                className="group inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 h-9 rounded-full bg-slate-100 hover:bg-slate-900 text-slate-900 hover:text-white ring-1 ring-slate-900/[0.08] shadow-xs text-xs font-bold transition-all shrink-0 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span className="hidden sm:inline">{backLabel}</span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono tabular-nums leading-tight min-w-0">
                  <span className="font-bold text-slate-800 whitespace-nowrap shrink-0">
                    Stop {lesson.lessonNumber}/{overallStats.safeTotal}
                  </span>
                  <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
                  <span className="font-bold text-emerald-700 whitespace-nowrap shrink-0">
                    {overallStats.pctText}%
                  </span>
                  <span className="hidden md:inline text-slate-300 shrink-0" aria-hidden="true">·</span>
                  <span className="hidden md:inline font-semibold text-slate-600 whitespace-nowrap shrink-0">
                    CEFR {lesson.level}
                  </span>
                  <span className="hidden lg:inline text-slate-300 shrink-0" aria-hidden="true">·</span>
                  <span className="hidden lg:inline truncate text-slate-500">
                    {course.name}
                  </span>
                </div>
                <div className="hidden sm:block font-display text-base sm:text-[18px] font-bold tracking-tight text-slate-950 truncate leading-snug mt-0.5">
                  {lesson.title}
                </div>
              </div>
            </div>

            {/* Mobile-only right controls so title gets full width below */}
            <div className="flex sm:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleFontScale}
                title="Adjust lesson font size"
                aria-label="Adjust lesson font size"
                className="inline-flex items-center justify-center px-2.5 h-9 min-w-[38px] rounded-full bg-white hover:bg-slate-100 ring-1 ring-slate-900/[0.12] text-slate-900 shadow-xs text-xs font-mono font-bold cursor-pointer whitespace-nowrap"
              >
                {fontScale === 'md' ? 'A' : fontScale === 'lg' ? 'A+' : 'A++'}
              </button>

              <button
                type="button"
                onClick={() => setShowPhonetics((v) => !v)}
                title={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
                aria-label={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full ring-1 shadow-xs cursor-pointer transition-colors ${
                  showPhonetics
                    ? 'bg-sky-100/90 ring-sky-300 text-sky-900 hover:bg-sky-200/80'
                    : 'bg-white ring-slate-900/[0.12] text-slate-500 hover:bg-slate-100'
                }`}
              >
                {showPhonetics ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>

              <span className="inline-flex items-center gap-1 px-2.5 h-9 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 ring-1 ring-amber-300/90 shadow-xs text-xs font-mono font-bold tabular-nums text-amber-900 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-400 shrink-0" />
                <span>+{sessionXP}</span>
              </span>
            </div>
          </div>

          {/* Mobile Full-Width Readable Lesson Title */}
          <div className="sm:hidden flex items-baseline justify-between gap-2 min-w-0 pt-0.5">
            <h1 className="font-display text-[17px] font-bold tracking-tight text-slate-950 leading-snug truncate">
              {lesson.title}
            </h1>
            <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0 whitespace-nowrap">
              {lesson.level} · {course.name.split(' ')[0]}
            </span>
          </div>

          {/* Desktop Right Control Cluster */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleFontScale}
              title="Adjust lesson font size"
              aria-label="Adjust lesson font size"
              className="inline-flex items-center justify-center px-3 h-9 min-w-[44px] rounded-full bg-white hover:bg-slate-100 ring-1 ring-slate-900/[0.12] text-slate-900 shadow-xs text-xs font-mono font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              {fontScale === 'md' ? 'A' : fontScale === 'lg' ? 'A+' : 'A++'}
            </button>

            <button
              type="button"
              onClick={() => setShowPhonetics((v) => !v)}
              title={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
              aria-label={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
              className={`inline-flex items-center justify-center gap-1.5 px-3 h-9 rounded-full ring-1 shadow-xs text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                showPhonetics
                  ? 'bg-sky-100/90 ring-sky-300 text-sky-900 hover:bg-sky-200/80'
                  : 'bg-white ring-slate-900/[0.12] text-slate-500 hover:bg-slate-100'
              }`}
            >
              {showPhonetics ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden md:inline">Guide</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 ring-1 ring-amber-300/90 shadow-xs text-xs font-mono font-bold tabular-nums text-amber-900 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-400 shrink-0" />
              <span>+{sessionXP} XP</span>
            </span>

            <button
              type="button"
              onClick={() => setShortcutsOpen((v) => !v)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden md:flex w-9 h-9 rounded-full bg-white hover:bg-slate-100 ring-1 ring-slate-900/[0.12] text-slate-700 hover:text-slate-950 shadow-xs items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* High-Visibility Lesson Progress Track */}
        <div className="w-full h-1.5 bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-300 ease-out"
            style={{width: `${progressPct}%`}}
          />
        </div>
      </div>

      {/* Shortcuts Dialog */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-xs flex items-center justify-center p-4 animate-backdrop-in"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/[0.06] p-6 space-y-4 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-slate-950">
                Lesson Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-sm">
              {[
                ['1 – 4', 'Pick an answer'],
                ['← / →', 'Previous / Next'],
                ['Enter', 'Reveal / Continue'],
                ['H', '50/50 hint'],
                ['B', 'Pin word'],
                ['Esc', 'Back to Dashboard'],
              ].map(([k, desc]) => (
                <div key={k} className="p-3 rounded-2xl bg-slate-50 flex items-center gap-2.5">
                  <kbd className="px-2 py-1 rounded-lg bg-white ring-1 ring-slate-900/[0.08] font-mono text-xs font-bold text-slate-900 shrink-0">
                    {k}
                  </kbd>
                  <span className="text-slate-700 text-xs leading-snug">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Calm, Centered Baby-Step Stage */}
      <div
        ref={stageRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 sm:px-6 py-3 sm:py-5 flex flex-col"
      >
        <div className="w-full flex flex-col items-center my-auto pb-1">
          {/* QUICK RECALL WARM-UP */}
          {currentSlide.kind === 'recall' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-lg bg-white ring-1 ring-slate-900/[0.06] rounded-[26px] shadow-[0_18px_46px_-16px_rgba(15,23,42,0.10)] p-5 sm:p-7 space-y-4 ${slideAnimClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-800">
                  <Brain className="w-3.5 h-3.5 shrink-0" />
                  Quick Recall
                </span>
                <span className="text-slate-500 tabular-nums">
                  Stop {currentSlide.entry.lessonNumber}
                </span>
              </div>

              <div className="text-center py-3 space-y-1.5 min-w-0">
                <div
                  className={`font-display ${sc.hero} font-bold text-slate-950 leading-tight break-words [overflow-wrap:anywhere]`}
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {currentSlide.entry.term}
                </div>
                {showPhonetics && (
                  <div className={`${sc.phonetic} font-mono text-sky-800 break-words [overflow-wrap:anywhere]`}>
                    /{currentSlide.entry.phonetic}/
                  </div>
                )}
              </div>

              {!recallRevealed ? (
                <button
                  type="button"
                  onClick={() => setRecallRevealed(true)}
                  className="w-full py-3 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 ring-1 ring-sky-900/[0.08] text-sm font-semibold cursor-pointer min-h-[42px]"
                >
                  Tap to Reveal Meaning
                </button>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50/70 ring-1 ring-emerald-900/[0.06] text-center space-y-1 animate-card-flip">
                  <div className={`${sc.translation} font-bold text-emerald-800 break-words [overflow-wrap:anywhere]`}>
                    {currentSlide.entry.translation}
                  </div>
                  <div className={`${sc.body} text-slate-600 break-words [overflow-wrap:anywhere]`}>
                    {currentSlide.entry.exampleEnglish}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => goToSlide(slideIndex - 1)}
                  className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] ${
                    slideIndex === 0
                      ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAdvanceRecall(currentSlide.entry.id)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* MILESTONE INTRO (Checkpoints / Capstones only) */}
          {currentSlide.kind === 'intro' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-lg bg-white ring-1 ring-slate-900/[0.06] rounded-[26px] shadow-[0_18px_46px_-16px_rgba(15,23,42,0.10)] p-5 sm:p-7 text-center space-y-4 ${slideAnimClass}`}
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono font-bold text-amber-700">
                  {lesson.lessonKind === 'capstone'
                    ? `${lesson.level} Level Milestone`
                    : `Chapter ${lesson.unitNumber} Check`}
                </div>
                <h2 className={`font-display ${sc.prompt} font-bold text-slate-950 break-words [overflow-wrap:anywhere]`}>
                  {lesson.title}
                </h2>
                <p className={`${sc.body} text-slate-600 leading-relaxed break-words`}>
                  {lesson.summary}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTimedChallenge((t) => !t)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold min-h-[38px] cursor-pointer ${
                    timedChallenge
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{timedChallenge ? 'Timed On (+15 XP)' : 'Optional Timer'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => goToSlide(slideIndex - 1)}
                  className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] ${
                    slideIndex === 0
                      ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Start Check</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* CHAPTER 16-ITEM REVISION DECK */}
          {currentSlide.kind === 'revision' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-4xl bg-white ring-1 ring-slate-900/[0.06] rounded-[26px] shadow-[0_18px_46px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-4 ${slideAnimClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-sky-800">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Chapter {lesson.unitNumber} Recap · {lesson.teachItems.length} Words</span>
                </div>

                <div className="inline-flex p-1 rounded-full bg-slate-100 text-xs font-mono font-bold shrink-0">
                  {([0, 1, 2] as const)
                    .filter((p) => p * 8 < lesson.teachItems.length)
                    .map((p) => {
                      const start = p * 8 + 1;
                      const end = Math.min(lesson.teachItems.length, (p + 1) * 8);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setRevisionPage(p);
                            setRevisionIndex(
                              Math.min(p * 8, Math.max(0, lesson.teachItems.length - 1))
                            );
                          }}
                          className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                            revisionPage === p ? 'bg-slate-950 text-white' : 'text-slate-600'
                          }`}
                        >
                          {start}–{end}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                <div className="md:col-span-6 grid grid-cols-2 gap-2 min-w-0">
                  {lesson.teachItems
                    .slice(revisionPage * 8, revisionPage * 8 + 8)
                    .map((revItem, localIdx) => {
                      const globalIdx = revisionPage * 8 + localIdx;
                      const active = revisionIndex === globalIdx;
                      return (
                        <button
                          key={revItem.id}
                          type="button"
                          onClick={() => setRevisionIndex(globalIdx)}
                          className={`text-left px-3 py-2.5 rounded-2xl transition-all cursor-pointer min-w-0 ${
                            active
                              ? 'bg-slate-950 text-white'
                              : 'bg-slate-50 hover:bg-sky-50 text-slate-900 ring-1 ring-slate-900/[0.04]'
                          }`}
                        >
                          <div
                            className="text-sm font-bold break-words line-clamp-2"
                            dir={course.rtl ? 'rtl' : 'ltr'}
                          >
                            {revItem.term}
                          </div>
                          <div
                            className={`text-xs truncate mt-0.5 ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {revItem.translation}
                          </div>
                        </button>
                      );
                    })}
                </div>

                {(() => {
                  const spotlight = lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
                  if (!spotlight) return null;
                  const spotPinned = Boolean(
                    memoryVault[makeMemoryEntryId(course.id, spotlight.term)]?.bookmarked
                  );
                  return (
                    <div className="md:col-span-6 p-4 sm:p-5 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] flex flex-col justify-between gap-3 min-w-0">
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <span className="text-xs font-mono font-semibold text-sky-800 block">
                              #{revisionIndex + 1} · {spotlight.partOfSpeech}
                            </span>
                            <div
                              className={`font-display ${sc.translation} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                              dir={course.rtl ? 'rtl' : 'ltr'}
                            >
                              {spotlight.term}
                            </div>
                            {showPhonetics && (
                              <div className="text-sm font-mono text-sky-800 break-words [overflow-wrap:anywhere]">
                                /{spotlight.phonetic}/
                              </div>
                            )}
                            <div className="text-base font-bold text-emerald-800 break-words [overflow-wrap:anywhere]">
                              {spotlight.translation}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBookmark(teachItemToSeed(spotlight, lesson.lessonNumber))
                            }
                            className={`p-2 rounded-full cursor-pointer shrink-0 ${
                              spotPinned
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-white text-slate-500 hover:text-amber-700 ring-1 ring-slate-900/[0.08]'
                            }`}
                            title="Pin word"
                          >
                            <Bookmark className={`w-4 h-4 ${spotPinned ? 'fill-amber-500' : ''}`} />
                          </button>
                        </div>

                        <div className="pt-1 text-sm space-y-0.5 min-w-0">
                          <div
                            className="font-semibold text-slate-950 break-words [overflow-wrap:anywhere]"
                            dir={course.rtl ? 'rtl' : 'ltr'}
                          >
                            {spotlight.exampleNative}
                          </div>
                          <div className="text-slate-600 break-words [overflow-wrap:anywhere]">
                            {spotlight.exampleEnglish}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => goToSlide(slideIndex - 1)}
                  className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] ${
                    slideIndex === 0
                      ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* BABY STEP 1: MEET ONE WORD — calm, airy, single focus */}
          {currentSlide.kind === 'word' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-lg bg-white ring-1 ring-slate-900/[0.06] rounded-[28px] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.10)] p-5 sm:p-8 space-y-5 ${slideAnimClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="font-semibold text-sky-800">
                  Step 1 · Word {currentSlide.itemIndex + 1} of {currentSlide.totalItems}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark(teachItemToSeed(currentSlide.item, lesson.lessonNumber))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-sans text-xs font-semibold cursor-pointer min-h-[30px] shrink-0 ${
                    activeTeachEntry?.bookmarked
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-800'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${activeTeachEntry?.bookmarked ? 'fill-amber-500' : ''}`}
                  />
                  <span>{activeTeachEntry?.bookmarked ? 'Pinned' : 'Pin'}</span>
                </button>
              </div>

              <div className="text-center py-4 sm:py-6 space-y-3 min-w-0">
                <div
                  className={`font-display ${sc.hero} font-bold text-slate-950 leading-[1.15] break-words [overflow-wrap:anywhere]`}
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {currentSlide.item.term}
                </div>
                {showPhonetics && (
                  <div className={`${sc.phonetic} font-mono text-sky-800 break-words [overflow-wrap:anywhere]`}>
                    /{currentSlide.item.phonetic}/
                  </div>
                )}
                <div className={`${sc.translation} font-bold text-emerald-700 pt-1 break-words [overflow-wrap:anywhere]`}>
                  {currentSlide.item.translation}
                </div>
                {currentSlide.item.wordBreakdown && currentSlide.item.wordBreakdown.length > 0 && (
                  <div className="pt-2">
                    <WordGlossChips
                      tokens={currentSlide.item.wordBreakdown}
                      rtl={course.rtl}
                      max={4}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => goToSlide(slideIndex - 1)}
                  className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] ${
                    slideIndex === 0
                      ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* BABY STEP 3: SEE IT IN A REAL SENTENCE */}
          {currentSlide.kind === 'context' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-lg bg-white ring-1 ring-slate-900/[0.06] rounded-[28px] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.10)] p-5 sm:p-7 space-y-4 ${slideAnimClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="font-semibold text-emerald-800">
                  In a Sentence · {currentSlide.itemIndex + 1}/{currentSlide.totalItems}
                </span>
                <span className="text-slate-500 capitalize">
                  {currentSlide.item.partOfSpeech}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] text-center space-y-2 min-w-0">
                <div
                  className={`font-display ${sc.translation} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {currentSlide.item.exampleNative}
                </div>
                <div className={`${sc.example} text-emerald-800 font-medium break-words [overflow-wrap:anywhere]`}>
                  {currentSlide.item.exampleEnglish}
                </div>
                {currentSlide.item.exampleBreakdown && currentSlide.item.exampleBreakdown.length > 0 && (
                  <div className="pt-1.5">
                    <WordGlossChips
                      tokens={currentSlide.item.exampleBreakdown}
                      rtl={course.rtl}
                      max={4}
                    />
                  </div>
                )}
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-amber-50/70 ring-1 ring-amber-900/[0.06] text-xs sm:text-sm text-amber-950 leading-relaxed break-words [overflow-wrap:anywhere]">
                <span className="font-bold text-amber-800">Memory Tip: </span>
                {currentSlide.item.memoryTip}
              </div>

              {noteOpen ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Write your own memory cue…"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 ring-1 ring-slate-900/[0.10] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSaveNote(
                        teachItemToSeed(currentSlide.item, lesson.lessonNumber),
                        noteDraft
                      );
                      setNoteOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-semibold cursor-pointer shrink-0 min-h-[36px]"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs px-1 min-w-0">
                  <span className="text-slate-500 truncate min-w-0">
                    {activeTeachEntry?.personalNote
                      ? `Note: ${activeTeachEntry.personalNote}`
                      : 'Add a personal memory note'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNoteDraft(activeTeachEntry?.personalNote ?? '');
                      setNoteOpen(true);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-sky-800 hover:text-sky-950 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{activeTeachEntry?.personalNote ? 'Edit' : '+ Note'}</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex - 1)}
                  className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-800 min-h-[40px] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* BABY STEP 2 (2-Choice Easy Pick), FINAL QUIZ & RECOVERY */}
          {(currentSlide.kind === 'pick' ||
            currentSlide.kind === 'quiz' ||
            currentSlide.kind === 'recovery') &&
            activeQuestion && (
              <div
                key={slideAnimKey}
                className={`w-full ${currentSlide.kind === 'pick' ? 'max-w-lg' : 'max-w-2xl'} bg-white ring-1 ring-slate-900/[0.06] rounded-[28px] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.10)] p-5 sm:p-7 space-y-4 ${slideAnimClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span
                    className={`font-semibold ${
                      currentSlide.kind === 'recovery'
                        ? 'text-rose-800'
                        : currentSlide.kind === 'pick'
                        ? 'text-emerald-800'
                        : 'text-amber-800'
                    }`}
                  >
                    {currentSlide.kind === 'recovery'
                      ? `Try Again ${recoveryIdx + 1}/${missedQuestions.length} · +5 XP`
                      : currentSlide.kind === 'pick'
                      ? `Easy Pick · ${currentSlide.itemIndex + 1}/${currentSlide.totalItems}`
                      : `Final Check ${currentSlide.qNum}/${currentSlide.qTotal}`}
                  </span>
                  <div className="flex items-center gap-2 tabular-nums">
                    {selectedOption === null &&
                      eliminatedOptions.length === 0 &&
                      activeQuestion.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleUseFiftyFifty(activeQuestion)}
                          title="Remove 2 wrong choices (H)"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 font-sans text-xs font-semibold cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>50/50</span>
                        </button>
                      )}
                    {timedChallenge && currentSlide.kind === 'quiz' && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          secondsLeft <= 6 ? 'text-rose-700' : 'text-amber-800'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {secondsLeft}s
                      </span>
                    )}
                    <span className="text-slate-500">
                      {totalTestCorrect}/{totalTestAnswered}
                    </span>
                  </div>
                </div>

                <h2 className={`font-display ${sc.prompt} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}>
                  {activeQuestion.prompt}
                </h2>

                {activeQuestion.sentenceWithBlank && (showPhonetics || !activeQuestion.sentenceWithBlank.startsWith('/')) && (
                  <div
                    className="px-4 py-2.5 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] font-mono text-sm sm:text-base text-slate-800 leading-snug break-words [overflow-wrap:anywhere]"
                    dir={course.rtl && !activeQuestion.sentenceWithBlank.startsWith('/') ? 'rtl' : 'ltr'}
                  >
                    {activeQuestion.sentenceWithBlank}
                  </div>
                )}

                <div
                  className={`grid gap-2.5 ${
                    activeQuestion.options.length <= 2
                      ? 'grid-cols-1'
                      : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {activeQuestion.options.map((opt, idx) => {
                    const answered = selectedOption !== null;
                    const isEliminated = eliminatedOptions.includes(idx);
                    const isCorrect = idx === activeQuestion.correctIndex;
                    const isSelected = idx === selectedOption;

                    let style =
                      'bg-slate-50 hover:bg-sky-50 text-slate-900 ring-1 ring-slate-900/[0.06]';
                    if (isEliminated && !answered) {
                      style = 'bg-slate-50 text-slate-300 line-through opacity-50 cursor-not-allowed';
                    } else if (answered) {
                      if (isCorrect) {
                        style = 'bg-emerald-600 text-white';
                      } else if (isSelected) {
                        style = 'bg-rose-100 text-rose-900 ring-1 ring-rose-300';
                      } else {
                        style = 'bg-slate-50 text-slate-400 opacity-65';
                      }
                    }

                    return (
                      <button
                        key={`${activeQuestion.id}-opt-${idx}`}
                        type="button"
                        disabled={answered || isEliminated}
                        onClick={() =>
                          handlePickOption(idx, activeQuestion, currentSlide.kind === 'recovery')
                        }
                        className={`p-3.5 rounded-2xl text-left transition-all flex items-center gap-3 min-h-[50px] min-w-0 cursor-pointer ${style}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                            answered && isCorrect
                              ? 'bg-white/25 text-white'
                              : 'bg-white text-slate-800 ring-1 ring-slate-900/[0.08]'
                          }`}
                        >
                          {answered && isCorrect ? (
                            <Check className="w-4 h-4" />
                          ) : answered && isSelected && !isCorrect ? (
                            <X className="w-4 h-4" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <span className={`${sc.option} font-semibold leading-snug break-words [overflow-wrap:anywhere] min-w-0 flex-1`}>
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] px-4 py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] animate-panel-reveal">
                    <span
                      className={`font-bold mr-1.5 ${
                        selectedOption === activeQuestion.correctIndex
                          ? 'text-emerald-800'
                          : 'text-rose-800'
                      }`}
                    >
                      {selectedOption === activeQuestion.correctIndex ? 'Nice!' : 'Remember:'}
                    </span>
                    <span className="text-slate-700">{activeQuestion.explanation}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2.5 pt-0.5">
                  {currentSlide.kind !== 'recovery' ? (
                    <button
                      type="button"
                      disabled={slideIndex === 0}
                      onClick={() => goToSlide(slideIndex - 1)}
                      className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] ${
                        slideIndex === 0
                          ? 'bg-slate-50 text-slate-300 cursor-not-allowed'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer'
                      }`}
                    >
                      <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                      <span>Previous</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {selectedOption !== null && (
                    <button
                      type="button"
                      onClick={() =>
                        currentSlide.kind === 'recovery'
                          ? handleAdvanceRecovery()
                          : goToSlide(slideIndex + 1)
                      }
                      className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

          {/* BABY STEP 4: MINI CONVERSATION */}
          {currentSlide.kind === 'dialogue' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-2xl bg-white ring-1 ring-slate-900/[0.06] rounded-[28px] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.10)] p-5 sm:p-7 space-y-4 ${slideAnimClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  Mini Chat · {currentSlide.pairIndex + 1}/{currentSlide.totalPairs}
                </span>
              </div>

              <div className="space-y-3">
                {currentSlide.turns.map((turn, idx) => (
                  <div
                    key={`${turn.speaker}-${idx}`}
                    className={`p-4 rounded-2xl space-y-1.5 ring-1 min-w-0 ${
                      idx % 2 === 0
                        ? 'bg-slate-50 ring-slate-900/[0.05] mr-3 sm:mr-8'
                        : 'bg-emerald-50/70 ring-emerald-900/[0.06] ml-3 sm:ml-8'
                    }`}
                  >
                    <div className="text-[11px] font-mono font-bold text-slate-500">
                      {turn.speaker}
                    </div>
                    <div
                      className={`font-display ${sc.translation} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                      dir={course.rtl ? 'rtl' : 'ltr'}
                    >
                      {turn.native}
                    </div>
                    {showPhonetics && turn.phonetic && (
                      <div className="text-xs sm:text-sm font-mono text-sky-800 break-words [overflow-wrap:anywhere]">
                        /{turn.phonetic}/
                      </div>
                    )}
                    <div className="text-sm font-medium text-emerald-900 break-words [overflow-wrap:anywhere]">
                      {turn.english}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex - 1)}
                  className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-800 min-h-[40px] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          )}

          {/* COMPLETE — Previous / Road Map / Next */}
          {currentSlide.kind === 'complete' && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-lg bg-white ring-1 ring-slate-900/[0.06] rounded-[28px] shadow-[0_20px_50px_-18px_rgba(15,23,42,0.12)] p-5 sm:p-7 text-center space-y-4 ${slideAnimClass}`}
            >
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto animate-pop-star">
                <Award className="w-6 h-6" />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="text-xs font-mono font-bold text-emerald-800">
                  Stop {lesson.lessonNumber} Complete
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 break-words [overflow-wrap:anywhere]">
                  {lesson.title}
                </h2>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((s, starIdx) => (
                  <Star
                    key={s}
                    style={{animationDelay: `${starIdx * 90 + 100}ms`}}
                    className={`w-6 h-6 animate-pop-star ${
                      s <= earnedStars ? 'text-amber-500 fill-amber-400' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>

              <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] p-4 space-y-2 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-semibold text-slate-800">
                    Overall {course.name} Progress
                  </span>
                  <span className="font-mono font-bold text-emerald-800 tabular-nums whitespace-nowrap">
                    {overallStats.exactText}% ({overallStats.doneNow}/{overallStats.safeTotal})
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white ring-1 ring-slate-900/[0.05] overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-700"
                    style={{width: `${Math.max(2, Number(overallStats.exactText))}%`}}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-600 tabular-nums">
                  <span>+{sessionXP} XP earned</span>
                  <span>
                    Accuracy{' '}
                    {totalTestAnswered > 0
                      ? Math.round((totalTestCorrect / totalTestAnswered) * 100)
                      : 100}
                    %
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (hasPrevLesson && onOpenPrevLesson) onOpenPrevLesson();
                    else goToSlide(slideIndex - 1);
                  }}
                  className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>
                    {hasPrevLesson && onOpenPrevLesson
                      ? `Previous (${lesson.lessonNumber - 1})`
                      : 'Previous'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onBackToRoad}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                >
                  <span>Road Map</span>
                </button>
                {hasNextLesson && (
                  <button
                    type="button"
                    onClick={onOpenNextLesson}
                    className="group inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[40px] cursor-pointer"
                  >
                    <span>Next ({lesson.lessonNumber + 1})</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Slide Progress Dots */}
      {!inRecoveryMode && (
        <div className="shrink-0 h-9 sm:h-10 w-full bg-white/90 backdrop-blur-sm ring-1 ring-slate-900/[0.04] overflow-x-auto">
          <div className="h-full min-w-full w-fit mx-auto flex items-center justify-center gap-1.5 px-4">
            {baseSlides.map((s, idx) => {
              const active = idx === slideIndex;
              const past = idx < slideIndex;
              return (
                <button
                  key={`dot-${idx}-${s.kind}`}
                  type="button"
                  aria-label={`Go to step ${idx + 1}: ${s.kind}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-200 cursor-pointer shrink-0 ${
                    active
                      ? 'w-7 bg-slate-950'
                      : past
                      ? 'w-2.5 bg-emerald-500 hover:bg-emerald-600'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
