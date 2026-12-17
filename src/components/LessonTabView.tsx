import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Brain,
  Check,
  Clock,
  Edit3,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  Repeat,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import type {DialogueTurn, LanguageCourse, QuizQuestion} from '../types/curriculum';
import {
  evaluatePronunciation,
  isSpeechRecognitionSupported,
  playFeedbackTone,
  speakPhrase,
  startVoiceRecognition,
  stopSpeaking,
  type PronunciationEvaluation,
} from '../utils/audioSpeech';
import {
  makeMemoryEntryId,
  previewNextInterval,
  type MemoryItemSeed,
  type MemoryRating,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

interface LessonTabViewProps {
  course: LanguageCourse;
  lesson: DeepLesson;
  totalCourseStops: number;
  completedCourseStopsCount: number;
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
  onCompleteLesson: (lesson: DeepLesson, stars: number, timedBonusXP?: number) => void;
  onOpenNextLesson: () => void;
}

type LessonSlide =
  | {kind: 'recall'; entry: MemoryVaultEntry}
  | {kind: 'grammar'}
  | {kind: 'revision'}
  | {kind: 'teach'; item: DeepTeachItem; itemIndex: number; totalItems: number}
  | {kind: 'check'; item: DeepTeachItem; question: QuizQuestion}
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
    <div className="flex flex-wrap gap-1" dir={rtl ? 'rtl' : 'ltr'}>
      {tokens.slice(0, max).map((tok, i) => (
        <span
          key={`${tok.w}-${i}`}
          className="inline-flex items-baseline gap-1 px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] leading-tight bg-white/95 text-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
        >
          <span className="font-semibold">{tok.w}</span>
          <span className="text-slate-500" dir="ltr">
            = {tok.m}
          </span>
        </span>
      ))}
    </div>
  );
};

function buildQuickCheckQuestion(
  item: DeepTeachItem,
  allItems: DeepTeachItem[],
  lesson: DeepLesson,
  idx: number
): QuizQuestion {
  const fallbackMeanings = [
    'Excuse me',
    'One coffee please',
    'Where is the station?',
    'Thank you very much',
    'Good morning',
    'How much is this?',
  ];

  const pool = [
    ...allItems.filter((x) => x.term !== item.term).map((x) => x.translation),
    ...fallbackMeanings,
  ];
  const distractors: string[] = [];
  for (const cand of pool) {
    if (cand !== item.translation && !distractors.includes(cand)) {
      distractors.push(cand);
      if (distractors.length === 3) break;
    }
  }

  const options = [item.translation, ...distractors];
  const shift = (lesson.lessonNumber + idx) % options.length;
  const rotated = options.map((_, i) => options[(i - shift + options.length) % options.length]);
  const isListeningCheck = idx % 2 === 1;

  return {
    id: `${lesson.id}-check-${idx}`,
    type: isListeningCheck ? 'listening' : 'choice',
    audioText: isListeningCheck ? item.term : undefined,
    prompt: isListeningCheck
      ? `Listen closely and choose the meaning of "${item.term}":`
      : `Quick Check: What does "${item.term}" mean?`,
    options: rotated,
    correctIndex: rotated.indexOf(item.translation),
    explanation: `"${item.term}" (${item.phonetic}) means "${item.translation}".`,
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

export const LessonTabView: React.FC<LessonTabViewProps> = ({
  course,
  lesson,
  totalCourseStops,
  completedCourseStopsCount,
  hasNextLesson,
  alreadyCompleted,
  dueMemoryItems,
  memoryVault,
  backLabel = 'Road Map',
  onBack,
  onBackToRoad,
  onAwardXP,
  onReviewMemory,
  onToggleBookmark,
  onSaveNote,
  onCompleteLesson,
  onOpenNextLesson,
}) => {
  const handleGoBack = onBack ?? onBackToRoad;
  const initialDueRef = useRef<MemoryVaultEntry[]>(dueMemoryItems);
  const lastLessonIdRef = useRef<string>('');
  if (lastLessonIdRef.current !== lesson.id) {
    lastLessonIdRef.current = lesson.id;
    initialDueRef.current = dueMemoryItems;
  }

  const baseSlides: LessonSlide[] = useMemo(() => {
    const list: LessonSlide[] = [];

    for (const entry of initialDueRef.current) {
      list.push({kind: 'recall', entry});
    }

    const isExamStop = lesson.lessonKind === 'checkpoint' || lesson.lessonKind === 'capstone';
    const isRevisionStop = lesson.lessonKind === 'revision';
    list.push({kind: 'grammar'});

    if (isRevisionStop) {
      list.push({kind: 'revision'});
    } else if (!isExamStop) {
      lesson.teachItems.forEach((item, idx) => {
        list.push({
          kind: 'teach',
          item,
          itemIndex: idx,
          totalItems: lesson.teachItems.length,
        });
        list.push({
          kind: 'check',
          item,
          question: buildQuickCheckQuestion(item, lesson.teachItems, lesson, idx),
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

    const finalQuestions = lesson.exercises;
    finalQuestions.forEach((q, i) => {
      list.push({
        kind: 'quiz',
        question: q,
        qNum: i + 1,
        qTotal: finalQuestions.length,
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
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [echoActive, setEchoActive] = useState(false);
  const echoTimerRef = useRef<number | null>(null);

  const [revisionPage, setRevisionPage] = useState<0 | 1>(0);
  const [revisionIndex, setRevisionIndex] = useState(0);

  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceEval, setVoiceEval] = useState<PronunciationEvaluation | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [totalTestAnswered, setTotalTestAnswered] = useState(0);
  const [totalTestCorrect, setTotalTestCorrect] = useState(0);
  const [sessionXP, setSessionXP] = useState(0);
  const [timedChallenge, setTimedChallenge] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [earnedStars, setEarnedStars] = useState(3);
  const completedEmittedRef = useRef(false);

  // Personal mnemonic note drawer inside teach slide
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  // Keyboard shortcuts popover
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  const clearEchoTimer = () => {
    if (echoTimerRef.current !== null) {
      window.clearTimeout(echoTimerRef.current);
      echoTimerRef.current = null;
    }
    setEchoActive(false);
  };

  useEffect(() => {
    stopSpeaking();
    clearEchoTimer();
    stopRecRef.current?.();
    setSlideIndex(0);
    setSlideDirection('forward');
    setInRecoveryMode(false);
    setMissedQuestions([]);
    setRecoveryIdx(0);
    setRecallRevealed(false);
    setSpeakingId(null);
    setRevisionPage(0);
    setRevisionIndex(0);
    setListening(false);
    setSpokenText('');
    setVoiceError(null);
    setVoiceEval(null);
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
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      clearEchoTimer();
      stopRecRef.current?.();
    };
  }, []);

  const currentSlide: LessonSlide = inRecoveryMode
    ? {kind: 'recovery'}
    : baseSlides[slideIndex] ?? baseSlides[baseSlides.length - 1];

  const progressPct = inRecoveryMode
    ? 95
    : Math.round(((slideIndex + 1) / baseSlides.length) * 100);

  // Live overall language completion % (includes fractional progress of current stop if not yet completed)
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
      pctText: pct > 0 && pct < 1 ? pct.toFixed(1) : pct.toFixed(1),
      exactText: exactCompletedPct.toFixed(1),
      pctNumber: pct,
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

  const triggerSpeak = useCallback(
    (text: string, key: string, slowOverride?: boolean) => {
      clearEchoTimer();
      speakPhrase(text, {
        lang: course.speechLang,
        slow: slowOverride ?? false,
        onStart: () => setSpeakingId(key),
        onEnd: () => setSpeakingId(null),
      });
    },
    [course.speechLang]
  );

  // Echo Shadowing Loop: plays 1.0x -> 1.2s pause -> 0.72x slow so learner echoes along
  const triggerEchoShadow = useCallback(
    (text: string, key: string) => {
      clearEchoTimer();
      stopSpeaking();
      setEchoActive(true);
      speakPhrase(text, {
        lang: course.speechLang,
        rate: 1,
        onStart: () => setSpeakingId(key),
        onEnd: () => {
          setSpeakingId(null);
          echoTimerRef.current = window.setTimeout(() => {
            speakPhrase(text, {
              lang: course.speechLang,
              rate: 0.72,
              onStart: () => setSpeakingId(`${key}-slow`),
              onEnd: () => {
                setSpeakingId(null);
                setEchoActive(false);
              },
            });
          }, 1150);
        },
      });
    },
    [course.speechLang]
  );

  // Countdown timer for Timed Checkpoint Challenge slides
  useEffect(() => {
    if (!timedChallenge) return;
    if (currentSlide.kind !== 'quiz' && currentSlide.kind !== 'check') return;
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
      stopSpeaking();
      clearEchoTimer();
      stopRecRef.current?.();
      setListening(false);
      setRecallRevealed(false);
      setSelectedOption(null);
      setEliminatedOptions([]);
      setSpokenText('');
      setVoiceError(null);
      setVoiceEval(null);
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
    stopSpeaking();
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

  const handleToggleMic = (expectedPhrase: string) => {
    if (listening) {
      stopRecRef.current?.();
      setListening(false);
      return;
    }
    setVoiceError(null);
    setVoiceEval(null);
    setSpokenText('');
    setListening(true);

    stopRecRef.current = startVoiceRecognition(course.speechLang, {
      onResult: ({transcript}) => {
        setSpokenText(transcript);
        const evaluation = evaluatePronunciation(expectedPhrase, transcript);
        setVoiceEval(evaluation);
        if (evaluation.score >= 55) {
          playFeedbackTone('success');
        }
      },
      onError: (msg) => setVoiceError(msg),
      onEnd: () => setListening(false),
    });
  };

  const handleRecallGrade = (entryId: string, rating: MemoryRating) => {
    onReviewMemory(entryId, rating);
    if (rating === 'again') {
      playFeedbackTone('retry');
    } else {
      const xp = rating === 'easy' ? 7 : rating === 'good' ? 5 : 3;
      onAwardXP(xp);
      setSessionXP((prev) => prev + xp);
      playFeedbackTone('success');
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
        playFeedbackTone('success');
        setTotalTestCorrect((c) => c + 1);
        setSessionXP((x) => x + 10);
        onAwardXP(10);
      } else {
        playFeedbackTone('retry');
        setMissedQuestions((prev) =>
          prev.some((q) => q.id === question.id) ? prev : [...prev, question]
        );
      }
    } else {
      if (isCorrect) {
        playFeedbackTone('success');
        setSessionXP((x) => x + 5);
        onAwardXP(5);
      } else {
        playFeedbackTone('retry');
      }
    }
  };

  const handleUseFiftyFifty = (question: QuizQuestion) => {
    if (selectedOption !== null || eliminatedOptions.length > 0) return;
    const wrongIndices = question.options
      .map((_, i) => i)
      .filter((i) => i !== question.correctIndex);
    setEliminatedOptions(wrongIndices.slice(0, 2));
  };

  const activeQuestion: QuizQuestion | null =
    currentSlide.kind === 'check' || currentSlide.kind === 'quiz'
      ? currentSlide.question
      : currentSlide.kind === 'recovery'
      ? missedQuestions[recoveryIdx] ?? null
      : null;

  // Keyboard shortcuts: 1-4 answer/SM-2 grade, R audio, H 50/50 hint, B bookmark, ? shortcuts, Enter continue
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

    if (e.key === 'r' || e.key === 'R') {
      if (currentSlide.kind === 'recall') {
        triggerSpeak(currentSlide.entry.term, 'recall-key');
      } else if (currentSlide.kind === 'teach') {
        triggerSpeak(currentSlide.item.term, 'teach-key');
      } else if (currentSlide.kind === 'revision') {
        const item = lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
        if (item) triggerSpeak(item.term, 'rev-key');
      } else if (activeQuestion?.audioText) {
        triggerSpeak(activeQuestion.audioText, 'q-key');
      } else if (currentSlide.kind === 'dialogue' && currentSlide.turns[0]) {
        triggerSpeak(currentSlide.turns[0].native, 'dlg-key');
      }
      return;
    }

    if ((e.key === 'h' || e.key === 'H') && activeQuestion && selectedOption === null) {
      e.preventDefault();
      handleUseFiftyFifty(activeQuestion);
      return;
    }

    if ((e.key === 'b' || e.key === 'B') && currentSlide.kind === 'teach') {
      e.preventDefault();
      onToggleBookmark(teachItemToSeed(currentSlide.item, lesson.lessonNumber));
      return;
    }

    if (
      currentSlide.kind === 'recall' &&
      recallRevealed &&
      ['1', '2', '3', '4'].includes(e.key)
    ) {
      e.preventDefault();
      const map: Record<string, MemoryRating> = {
        '1': 'again',
        '2': 'hard',
        '3': 'good',
        '4': 'easy',
      };
      handleRecallGrade(currentSlide.entry.id, map[e.key]);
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

    if (e.key === 'Enter') {
      if (currentSlide.kind === 'recall' && !recallRevealed) {
        e.preventDefault();
        setRecallRevealed(true);
      } else if (
        currentSlide.kind === 'grammar' ||
        currentSlide.kind === 'revision' ||
        currentSlide.kind === 'teach' ||
        currentSlide.kind === 'dialogue'
      ) {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (currentSlide.kind === 'recovery' && selectedOption !== null) {
        e.preventDefault();
        handleAdvanceRecovery();
      } else if (
        (currentSlide.kind === 'check' || currentSlide.kind === 'quiz') &&
        selectedOption !== null
      ) {
        e.preventDefault();
        goToSlide(slideIndex + 1);
      } else if (currentSlide.kind === 'complete') {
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

  const activeTeachEntry =
    currentSlide.kind === 'teach'
      ? memoryVault[makeMemoryEntryId(course.id, currentSlide.item.term)]
      : undefined;

  const slideAnimKey = `${lesson.id}-${
    inRecoveryMode ? `rec-${recoveryIdx}` : `slide-${slideIndex}`
  }`;
  const slideAnimClass =
    slideDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward';

  return (
    <div
      className="h-[100dvh] w-full overflow-hidden flex flex-col text-slate-900 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.16), transparent 44%), radial-gradient(circle at 86% 22%, rgba(251,191,36,0.13), transparent 44%), radial-gradient(circle at 50% 88%, rgba(16,185,129,0.12), transparent 50%), linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
      }}
    >
      {/* Compact Frosted Top Lesson Bar with Overall Language Completion % */}
      <div className="shrink-0 bg-white/90 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] shadow-[0_4px_18px_rgba(15,23,42,0.04)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleGoBack}
              title={`Back to ${backLabel} (Esc)`}
              className="group inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100/90 hover:bg-emerald-50 text-[11px] font-semibold text-slate-700 hover:text-emerald-800 min-h-[32px] shrink-0 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">{backLabel}</span>
            </button>

            <div className="min-w-0">
              <div className="text-[10px] font-mono text-slate-500 truncate tabular-nums leading-tight">
                Stop {lesson.lessonNumber}/{overallStats.safeTotal} ·{' '}
                {inRecoveryMode
                  ? `Recovery ${recoveryIdx + 1}/${missedQuestions.length}`
                  : `Slide ${slideIndex + 1}/${baseSlides.length}`}
              </div>
              <div className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate leading-tight">
                {lesson.title}
              </div>
            </div>
          </div>

          {/* Center-Right: Overall Language Completion % Indicator */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50/90 text-emerald-800 shadow-[0_1px_4px_rgba(16,185,129,0.12)]"
              title={`Overall ${course.name} mastery: ${overallStats.doneNow} of ${overallStats.safeTotal} stops completed`}
            >
              <span className="text-[11px] font-mono font-bold tabular-nums whitespace-nowrap">
                {overallStats.pctText}% {course.name.split(' ')[0]}
              </span>
              <div className="hidden sm:block w-14 h-1.5 rounded-full bg-emerald-200/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-500"
                  style={{width: `${Math.max(2, overallStats.pctNumber)}%`}}
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 text-[11px] font-mono font-bold tabular-nums text-amber-700 shrink-0 whitespace-nowrap">
              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
              <span>+{sessionXP}</span>
            </div>

            <button
              type="button"
              onClick={() => setShortcutsOpen((v) => !v)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden sm:flex w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 items-center justify-center cursor-pointer shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Lesson Progress Track */}
        <div className="w-full h-1 bg-slate-100/90">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
            style={{width: `${progressPct}%`}}
          />
        </div>
      </div>

      {/* Shortcuts Popover */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-xs flex items-center justify-center p-4 animate-backdrop-in"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white shadow-2xl p-5 space-y-3 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Lesson Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="group w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-90" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['1 – 4', 'Pick answer / SM-2 grade'],
                ['Enter', 'Reveal / Next slide'],
                ['R', 'Play pronunciation audio'],
                ['H', 'Use 50/50 smart hint'],
                ['B', 'Pin word to Memory Vault'],
                ['Esc', 'Back / Close dialog'],
              ].map(([k, desc]) => (
                <div key={k} className="p-2 rounded-xl bg-slate-50 flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white shadow-xs font-mono text-[10px] font-bold text-slate-800 shrink-0">
                    {k}
                  </kbd>
                  <span className="text-slate-600 text-[11px] leading-tight">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STRICT ZERO-VERTICAL-SCROLL CENTERED SLIDE STAGE */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-3 sm:px-6 py-2 sm:py-3 overflow-hidden">
        {/* SLIDE 1: 4-TIER SM-2 MEMORY RECALL */}
        {currentSlide.kind === 'recall' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-3 ${slideAnimClass}`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700">
                <Brain className="w-3.5 h-3.5" />
                SM-2 Memory Warm-Up
              </span>
              <span className="text-slate-500 tabular-nums">
                Stop {currentSlide.entry.lessonNumber} · Strength {currentSlide.entry.strength}%
              </span>
            </div>

            <div className="text-center py-1">
              <div
                className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight"
                dir={course.rtl ? 'rtl' : 'ltr'}
              >
                {currentSlide.entry.term}
              </div>
              <div className="text-xs font-mono text-sky-700 mt-0.5">
                /{currentSlide.entry.phonetic}/
              </div>
            </div>

            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => triggerSpeak(currentSlide.entry.term, 'recall-fast')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white text-xs font-semibold cursor-pointer min-h-[34px] shadow-xs"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{speakingId === 'recall-fast' ? 'Speaking…' : 'Listen'}</span>
              </button>
              <button
                type="button"
                onClick={() => triggerSpeak(currentSlide.entry.term, 'recall-slow', true)}
                className="px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold cursor-pointer min-h-[34px]"
              >
                0.7x Slow
              </button>
            </div>

            {!recallRevealed ? (
              <button
                type="button"
                onClick={() => setRecallRevealed(true)}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[38px] shadow-sm"
              >
                Reveal Meaning (Enter)
              </button>
            ) : (
              <div className="space-y-2.5 animate-card-flip">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/50 space-y-1">
                  <div className="text-base sm:text-lg font-bold text-emerald-700">
                    {currentSlide.entry.translation}
                  </div>
                  <div className="text-xs text-slate-700 line-clamp-1">
                    {currentSlide.entry.exampleNative}
                  </div>
                  <div className="text-[11px] text-slate-500 line-clamp-1">
                    {currentSlide.entry.exampleEnglish}
                  </div>
                  {currentSlide.entry.personalNote && (
                    <div className="text-[11px] text-sky-700 font-medium">
                      Note: {currentSlide.entry.personalNote}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      {r: 'again', label: '1 Again', cls: 'bg-rose-50 hover:bg-rose-100 text-rose-700'},
                      {r: 'hard', label: '2 Hard', cls: 'bg-amber-50 hover:bg-amber-100 text-amber-800'},
                      {r: 'good', label: '3 Good', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white'},
                      {r: 'easy', label: '4 Easy', cls: 'bg-sky-600 hover:bg-sky-700 text-white'},
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.r}
                      type="button"
                      onClick={() => handleRecallGrade(currentSlide.entry.id, b.r)}
                      className={`py-2 px-2 rounded-2xl text-center transition-colors cursor-pointer ${b.cls}`}
                    >
                      <div className="text-[11px] font-bold leading-tight">{b.label}</div>
                      <div className="text-[10px] font-mono opacity-80 tabular-nums">
                        {previewNextInterval(currentSlide.entry, b.r)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SLIDE 2: GRAMMAR BRIEFING */}
        {currentSlide.kind === 'grammar' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-2xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-5 sm:p-6 space-y-3.5 ${slideAnimClass}`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 truncate">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                {lesson.lessonKind === 'capstone'
                  ? `${lesson.level} Graduation Exam · ${lesson.exercises.length} Tests`
                  : lesson.lessonKind === 'checkpoint'
                  ? `Chapter ${lesson.unitNumber} Checkpoint · ${lesson.exercises.length} Tests`
                  : lesson.lessonKind === 'revision'
                  ? `Chapter ${lesson.unitNumber} Revision · ${lesson.teachItems.length} Items`
                  : `Chapter ${lesson.unitNumber} · ${lesson.teachItems.length} Expressions`}
              </span>
              <span className="text-slate-400 tabular-nums shrink-0">{lesson.level}</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
              {lesson.lessonKind === 'lesson' ? lesson.grammarTitle : lesson.title}
            </h2>

            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/80 text-xs sm:text-sm leading-relaxed text-slate-800 space-y-1.5">
              <p>{lesson.grammarRule}</p>
              {lesson.lessonKind !== 'lesson' && (
                <p className="text-[11px] font-mono text-slate-600 line-clamp-2">
                  Focus:{' '}
                  {lesson.teachItems
                    .slice(0, 6)
                    .map((it) => it.term)
                    .join(' · ')}
                  {lesson.teachItems.length > 6 ? ` · +${lesson.teachItems.length - 6} more` : ''}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
              {lesson.lessonKind === 'checkpoint' || lesson.lessonKind === 'capstone' ? (
                <button
                  type="button"
                  onClick={() => setTimedChallenge((t) => !t)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[36px] transition-colors cursor-pointer ${
                    timedChallenge
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {timedChallenge ? 'Timed Sprint On (+15 XP)' : 'Timed Challenge (+15 XP)'}
                  </span>
                </button>
              ) : (
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  Course progress: {overallStats.doneNow}/{overallStats.safeTotal} stops ({overallStats.exactText}%)
                </span>
              )}

              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] shadow-[0_6px_18px_rgba(16,185,129,0.24)] cursor-pointer"
              >
                <span>
                  {lesson.lessonKind === 'lesson'
                    ? 'Learn Expression 1'
                    : lesson.lessonKind === 'revision'
                    ? 'Open Revision Deck'
                    : 'Start Checkpoint'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 2B: 16-ITEM CHAPTER REVISION DECK (2-Column Zero-Scroll) */}
        {currentSlide.kind === 'revision' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-4xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-5 space-y-3 ${slideAnimClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-sky-700">
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Chapter {lesson.unitNumber} Revision · {lesson.teachItems.length} Items
                </span>
              </div>

              <div className="inline-flex p-0.5 rounded-full bg-slate-100 text-[11px] font-mono font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setRevisionPage(0);
                    setRevisionIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    revisionPage === 0
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  1–8
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRevisionPage(1);
                    setRevisionIndex(Math.min(8, Math.max(0, lesson.teachItems.length - 1)));
                  }}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    revisionPage === 1
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  9–16
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
              {/* Left: 8-Tile Selector */}
              <div className="md:col-span-6 grid grid-cols-2 gap-1.5">
                {lesson.teachItems
                  .slice(revisionPage * 8, revisionPage * 8 + 8)
                  .map((revItem, localIdx) => {
                    const globalIdx = revisionPage * 8 + localIdx;
                    const active = revisionIndex === globalIdx;
                    return (
                      <button
                        key={revItem.id}
                        type="button"
                        onClick={() => {
                          setRevisionIndex(globalIdx);
                          triggerSpeak(revItem.term, `rev-${revItem.id}`);
                        }}
                        className={`text-left px-2.5 py-2 rounded-xl transition-all cursor-pointer min-w-0 ${
                          active
                            ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm'
                            : 'bg-slate-50/95 hover:bg-sky-50 text-slate-800'
                        }`}
                      >
                        <div className="text-xs font-bold truncate" dir={course.rtl ? 'rtl' : 'ltr'}>
                          {revItem.term}
                        </div>
                        <div
                          className={`text-[10px] truncate ${
                            active ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          {revItem.translation}
                        </div>
                      </button>
                    );
                  })}
              </div>

              {/* Right: Active Spotlight */}
              {(() => {
                const spotlight = lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
                if (!spotlight) return null;
                const spotPinned = Boolean(
                  memoryVault[makeMemoryEntryId(course.id, spotlight.term)]?.bookmarked
                );
                return (
                  <div className="md:col-span-6 p-3.5 rounded-2xl bg-gradient-to-br from-sky-50/85 via-white to-emerald-50/60 flex flex-col justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-mono font-semibold text-sky-700 uppercase">
                            {spotlight.partOfSpeech} · #{revisionIndex + 1}
                          </span>
                          <div
                            className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-tight"
                            dir={course.rtl ? 'rtl' : 'ltr'}
                          >
                            {spotlight.term}
                          </div>
                          <div className="text-[11px] font-mono text-sky-700">
                            /{spotlight.phonetic}/
                          </div>
                          <div className="text-sm font-bold text-emerald-700">
                            {spotlight.translation}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark(teachItemToSeed(spotlight, lesson.lessonNumber))
                          }
                          className={`p-1.5 rounded-full cursor-pointer shrink-0 ${
                            spotPinned
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-white text-slate-400 hover:text-amber-600'
                          }`}
                          title="Pin to Memory Vault"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${spotPinned ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>

                      <WordGlossChips tokens={spotlight.wordBreakdown} rtl={course.rtl} max={4} />

                      <div className="pt-1 text-xs space-y-0.5">
                        <div className="font-semibold text-slate-900 line-clamp-2" dir={course.rtl ? 'rtl' : 'ltr'}>
                          {spotlight.exampleNative}
                        </div>
                        <div className="text-slate-500 line-clamp-1">{spotlight.exampleEnglish}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerSpeak(spotlight.term, 'rev-fast')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-600 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{speakingId === 'rev-fast' ? 'Speaking' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerSpeak(spotlight.term, 'rev-slow', true)}
                        className="px-2.5 py-1.5 rounded-full bg-white text-sky-800 text-[11px] font-semibold cursor-pointer shadow-xs"
                      >
                        0.7x
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[34px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold min-h-[36px] shadow-sm cursor-pointer"
              >
                <span>Start Revision Quiz</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 3: TEACH EXPRESSION — HORIZONTAL 2-COLUMN ZERO-SCROLL CARD */}
        {currentSlide.kind === 'teach' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-4xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-3.5 ${slideAnimClass}`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-sky-700 uppercase">
                {currentSlide.item.partOfSpeech}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-slate-500 tabular-nums">
                  Expression {currentSlide.itemIndex + 1} / {currentSlide.totalItems}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark(teachItemToSeed(currentSlide.item, lesson.lessonNumber))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-sans text-[11px] font-semibold cursor-pointer transition-colors ${
                    activeTeachEntry?.bookmarked
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                  }`}
                >
                  <Bookmark
                    className={`w-3 h-3 ${activeTeachEntry?.bookmarked ? 'fill-amber-500' : ''}`}
                  />
                  <span>{activeTeachEntry?.bookmarked ? 'Pinned' : 'Pin'}</span>
                </button>
              </div>
            </div>

            {/* 2-Column Balanced Interior so Zero Vertical Scrolling is Needed */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
              {/* Left Pane: Core Phrase + Audio/Echo/Mic Controls */}
              <div className="md:col-span-6 flex flex-col justify-between gap-2.5 min-w-0">
                <div className="space-y-1.5">
                  <div
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight break-words"
                    dir={course.rtl ? 'rtl' : 'ltr'}
                  >
                    {currentSlide.item.term}
                  </div>
                  <div className="text-xs font-mono text-sky-700">
                    /{currentSlide.item.phonetic}/
                  </div>
                  <div className="text-base sm:text-lg font-bold text-emerald-700 leading-snug">
                    {currentSlide.item.translation}
                  </div>
                  <WordGlossChips
                    tokens={currentSlide.item.wordBreakdown}
                    rtl={course.rtl}
                    max={4}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerSpeak(currentSlide.item.term, 'teach-fast')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-semibold min-h-[32px] cursor-pointer shadow-xs whitespace-nowrap"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingId === 'teach-fast' ? 'Speaking…' : 'Listen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerSpeak(currentSlide.item.term, 'teach-slow', true)}
                      className="px-2.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold min-h-[32px] cursor-pointer whitespace-nowrap"
                    >
                      0.7x
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerEchoShadow(currentSlide.item.term, 'teach-echo')}
                      title="Plays normal speed, pauses for your echo, then replays slowly"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold min-h-[32px] cursor-pointer whitespace-nowrap transition-colors ${
                        echoActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      <Repeat className="w-3 h-3" />
                      <span>{echoActive ? 'Echoing…' : 'Echo'}</span>
                    </button>
                    {micSupported && (
                      <button
                        type="button"
                        onClick={() => handleToggleMic(currentSlide.item.term)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold min-h-[32px] cursor-pointer ${
                          listening
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                      >
                        {listening ? (
                          <MicOff className="w-3.5 h-3.5" />
                        ) : (
                          <Mic className="w-3.5 h-3.5" />
                        )}
                        <span>{listening ? 'Stop' : 'Speak'}</span>
                      </button>
                    )}
                  </div>

                  {(voiceError || spokenText) && (
                    <div className="px-2.5 py-1 rounded-xl bg-slate-50 text-[11px]">
                      {voiceError ? (
                        <span className="text-rose-700">{voiceError}</span>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-600 truncate">
                            Heard: <strong className="text-slate-900">“{spokenText}”</strong>
                          </span>
                          {voiceEval && (
                            <span className="font-mono font-bold text-emerald-700 shrink-0 tabular-nums">
                              {voiceEval.score}% · {voiceEval.label}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pane: Real-Life Example, Tip & Personal Mnemonic Note */}
              <div className="md:col-span-6 p-3.5 rounded-2xl bg-gradient-to-br from-slate-50/95 to-sky-50/55 flex flex-col justify-between gap-2 min-w-0">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        In Context
                      </div>
                      <div
                        className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {currentSlide.item.exampleNative}
                      </div>
                      <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                        {currentSlide.item.exampleEnglish}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerSpeak(currentSlide.item.exampleNative, 'teach-ex')}
                      aria-label="Listen to example sentence"
                      className="w-8 h-8 rounded-full bg-white hover:bg-sky-50 text-sky-700 shadow-xs flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <WordGlossChips
                    tokens={currentSlide.item.exampleBreakdown}
                    rtl={course.rtl}
                    max={4}
                  />

                  <p className="text-[11px] text-slate-600 leading-snug line-clamp-2 pt-0.5">
                    <span className="font-semibold text-amber-700">Memory Tip: </span>
                    {currentSlide.item.memoryTip}
                  </p>
                </div>

                {/* Compact Personal Mnemonic Note Bar */}
                {noteOpen ? (
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write your own memory cue..."
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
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
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="text-slate-500 truncate">
                      {activeTeachEntry?.personalNote
                        ? `Your note: ${activeTeachEntry.personalNote}`
                        : 'Add a personal memory cue'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraft(activeTeachEntry?.personalNote ?? '');
                        setNoteOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{activeTeachEntry?.personalNote ? 'Edit' : '+ Note'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[34px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[36px] shadow-[0_6px_16px_rgba(16,185,129,0.22)] cursor-pointer"
              >
                <span>Test This Step</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 4, 6 & RECOVERY: INTERACTIVE CHECK / QUIZ / MISTAKE RECOVERY */}
        {(currentSlide.kind === 'check' ||
          currentSlide.kind === 'quiz' ||
          currentSlide.kind === 'recovery') &&
          activeQuestion && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-2xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-3 ${slideAnimClass}`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span
                  className={`font-semibold ${
                    currentSlide.kind === 'recovery' ? 'text-rose-700' : 'text-amber-700'
                  }`}
                >
                  {currentSlide.kind === 'recovery'
                    ? `Fix Missed Item ${recoveryIdx + 1}/${missedQuestions.length} · +5 XP`
                    : currentSlide.kind === 'check'
                    ? 'Instant Check · +10 XP'
                    : `Question ${currentSlide.qNum} / ${currentSlide.qTotal} · +10 XP`}
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  {selectedOption === null && eliminatedOptions.length === 0 && (
                    <button
                      type="button"
                      onClick={() => handleUseFiftyFifty(activeQuestion)}
                      title="Eliminate 2 wrong choices (H)"
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 font-sans text-[11px] font-semibold cursor-pointer"
                    >
                      <Lightbulb className="w-3 h-3" />
                      <span>50/50</span>
                    </button>
                  )}
                  {timedChallenge && currentSlide.kind !== 'recovery' && (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        secondsLeft <= 6 ? 'text-rose-600' : 'text-amber-700'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {secondsLeft}s
                    </span>
                  )}
                  <span className="text-slate-500">
                    Score {totalTestCorrect}/{totalTestAnswered}
                  </span>
                </div>
              </div>

              {activeQuestion.audioText && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(activeQuestion.audioText!, `q-${activeQuestion.id}`)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-semibold min-h-[32px] cursor-pointer shadow-xs"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play Audio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(activeQuestion.audioText!, `q-slow-${activeQuestion.id}`, true)
                    }
                    className="px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold min-h-[32px] cursor-pointer"
                  >
                    0.7x Slow
                  </button>
                </div>
              )}

              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 leading-snug">
                {activeQuestion.prompt}
              </h2>

              {activeQuestion.sentenceWithBlank && (
                <div
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-slate-50 to-sky-50/70 font-mono text-xs sm:text-sm text-slate-900 leading-snug"
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {activeQuestion.sentenceWithBlank}
                </div>
              )}

              {/* Compact 2x2 Option Grid on sm+ to Guarantee Zero Vertical Scroll */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isEliminated = eliminatedOptions.includes(idx);
                  const isCorrect = idx === activeQuestion.correctIndex;
                  const isSelected = idx === selectedOption;

                  let style =
                    'bg-slate-50/90 hover:bg-sky-50/90 text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)]';
                  if (isEliminated && !answered) {
                    style = 'bg-slate-50 text-slate-300 line-through opacity-45 cursor-not-allowed';
                  } else if (answered) {
                    if (isCorrect) {
                      style = 'bg-emerald-600 text-white shadow-sm';
                    } else if (isSelected) {
                      style = 'bg-rose-100 text-rose-800';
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
                      className={`p-3 rounded-2xl text-left transition-all flex items-center gap-2.5 min-h-[48px] cursor-pointer ${style}`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          answered && isCorrect
                            ? 'bg-white/25 text-white'
                            : 'bg-white text-slate-700 shadow-xs'
                        }`}
                      >
                        {answered && isCorrect ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : answered && isSelected && !isCorrect ? (
                          <X className="w-3.5 h-3.5" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 rounded-2xl bg-slate-50/90 p-3 animate-panel-reveal">
                  <div className="text-xs leading-snug min-w-0">
                    <span
                      className={`font-bold mr-1.5 ${
                        selectedOption === activeQuestion.correctIndex
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {selectedOption === activeQuestion.correctIndex
                        ? 'Correct!'
                        : 'Review this:'}
                    </span>
                    <span className="text-slate-700">{activeQuestion.explanation}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {currentSlide.kind !== 'recovery' && slideIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => goToSlide(slideIndex - 1)}
                        className="group inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer shadow-xs"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                        <span>Prev</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        currentSlide.kind === 'recovery'
                          ? handleAdvanceRecovery()
                          : goToSlide(slideIndex + 1)
                      }
                      className="group inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              ) : (
                currentSlide.kind !== 'recovery' &&
                slideIndex > 0 && (
                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={() => goToSlide(slideIndex - 1)}
                      className="group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[32px] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                      <span>Previous</span>
                    </button>
                    <span className="text-[11px] font-mono text-slate-400">
                      Press 1–4 to answer
                    </span>
                  </div>
                )
              )}
            </div>
          )}

        {/* SLIDE 5: DIALOGUE PRACTICE (Side-by-side on md+) */}
        {currentSlide.kind === 'dialogue' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-4xl max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_64px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-3.5 ${slideAnimClass}`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-emerald-700">
                Live Dialogue · Exchange {currentSlide.pairIndex + 1}/{currentSlide.totalPairs}
              </span>
              <span className="text-slate-400">Tap any line to listen</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentSlide.turns.map((turn, idx) => (
                <div
                  key={`${turn.speaker}-${idx}`}
                  className={`p-4 rounded-2xl space-y-2 ${
                    idx % 2 === 0
                      ? 'bg-gradient-to-br from-sky-50/85 to-white'
                      : 'bg-gradient-to-br from-emerald-50/80 to-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      {turn.speaker}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => triggerSpeak(turn.native, `dlg-${idx}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-sky-700 text-[11px] font-semibold shadow-xs cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{speakingId === `dlg-${idx}` ? 'Playing' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerSpeak(turn.native, `dlg-s-${idx}`, true)}
                        className="px-2 py-1 rounded-full bg-white/80 text-slate-600 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        0.7x
                      </button>
                    </div>
                  </div>
                  <div
                    className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug"
                    dir={course.rtl ? 'rtl' : 'ltr'}
                  >
                    {turn.native}
                  </div>
                  <div className="text-[11px] font-mono text-sky-700">/{turn.phonetic}/</div>
                  <div className="text-xs text-slate-600">{turn.english}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[34px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[36px] shadow-sm cursor-pointer"
              >
                <span>
                  {currentSlide.pairIndex + 1 < currentSlide.totalPairs
                    ? 'Next Exchange'
                    : 'Start Final Quiz'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 7: LESSON COMPLETE WITH OVERALL LANGUAGE COMPLETION % */}
        {currentSlide.kind === 'complete' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-lg max-h-full bg-white/95 backdrop-blur-2xl ring-1 ring-slate-900/[0.05] rounded-[28px] shadow-[0_24px_68px_-14px_rgba(15,23,42,0.12)] p-6 sm:p-7 text-center space-y-4 ${slideAnimClass}`}
          >
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-md animate-pop-star">
              <Award className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700">
                Stop {lesson.lessonNumber} Mastered
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">{lesson.title}</h2>
            </div>

            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((s, starIdx) => (
                <Star
                  key={s}
                  style={{animationDelay: `${starIdx * 90 + 100}ms`}}
                  className={`w-6 h-6 animate-pop-star ${
                    s <= earnedStars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                  }`}
                />
              ))}
            </div>

            {/* Overall Language Completion Readout */}
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 to-sky-50/70 p-4 space-y-2 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Overall {course.name} Progress
                </span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {overallStats.exactText}% ({overallStats.doneNow}/{overallStats.safeTotal})
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-700"
                  style={{width: `${Math.max(2, Number(overallStats.exactText))}%`}}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums pt-0.5">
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

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onBackToRoad}
                className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Road Map</span>
              </button>
              {hasNextLesson && (
                <button
                  type="button"
                  onClick={onOpenNextLesson}
                  className="group inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
                >
                  <span>Next Stop ({lesson.lessonNumber + 1})</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
