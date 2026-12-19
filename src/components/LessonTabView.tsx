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
  Eye,
  EyeOff,
  Gauge,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import type {DialogueTurn, LanguageCourse, QuizQuestion} from '../types/curriculum';
import {
  evaluatePronunciation,
  getAudioEngineStatus,
  getAudioPrefs,
  isSpeechRecognitionSupported,
  playDialogueSequence,
  playFeedbackTone,
  setAudioPrefs,
  speakPhrase,
  startVoiceRecognition,
  stopSpeaking,
  type AudioEngineKind,
  type AudioMode,
  type AudioSpeed,
  type PronunciationEvaluation,
} from '../utils/audioSpeech';
import {
  makeMemoryEntryId,
  type MemoryItemSeed,
  type MemoryRating,
  type MemoryVaultEntry,
} from '../utils/srsMemory';
import {LessonGrammarDrawer} from './LessonGrammarDrawer';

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
  onCompleteLesson: (lesson: DeepLesson, stars: number, timedBonusXP?: number) => void;
  onOpenPrevLesson?: () => void;
  onOpenNextLesson: () => void;
}

type FontScale = 'md' | 'lg' | 'xl';

const FONT_SCALE_KEY = 'monolingua_lesson_font_scale_v1';
const SPEED_STEPS: AudioSpeed[] = [0.6, 0.75, 1, 1.2];
const MODE_CYCLE: AudioMode[] = ['auto', 'offline', 'native'];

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
    hero: 'text-[1.45rem] sm:text-[2.1rem]',
    phonetic: 'text-xs sm:text-sm',
    translation: 'text-[0.95rem] sm:text-lg',
    body: 'text-xs sm:text-sm',
    example: 'text-[13px] sm:text-[15px]',
    option: 'text-[13px] sm:text-sm',
    prompt: 'text-[0.98rem] sm:text-xl',
  },
  lg: {
    hero: 'text-[1.65rem] sm:text-[2.35rem]',
    phonetic: 'text-[13px] sm:text-[15px]',
    translation: 'text-[1.05rem] sm:text-xl',
    body: 'text-[13px] sm:text-[15px]',
    example: 'text-[14px] sm:text-base',
    option: 'text-[13.5px] sm:text-[15px]',
    prompt: 'text-[1.05rem] sm:text-xl',
  },
  xl: {
    hero: 'text-[1.9rem] sm:text-[2.75rem]',
    phonetic: 'text-sm sm:text-base',
    translation: 'text-[1.15rem] sm:text-[1.35rem]',
    body: 'text-sm sm:text-[15px]',
    example: 'text-[15px] sm:text-lg',
    option: 'text-sm sm:text-base',
    prompt: 'text-[1.15rem] sm:text-2xl',
  },
};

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
    <div className="flex flex-wrap gap-1 max-w-full min-w-0" dir={rtl ? 'rtl' : 'ltr'}>
      {tokens.slice(0, max).map((tok, i) => (
        <span
          key={`${tok.w}-${i}`}
          className="inline-flex flex-wrap items-baseline gap-x-1 max-w-full px-2 py-0.5 rounded-lg text-[11px] leading-tight bg-white text-slate-900 ring-1 ring-slate-900/[0.06] break-words [overflow-wrap:anywhere]"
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
    audioPhonetic: isListeningCheck ? item.phonetic : undefined,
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
  backLabel = 'Road Map',
  onBack,
  onBackToRoad,
  onAwardXP,
  onReviewMemory,
  onToggleBookmark,
  onSaveNote,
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
  const [activeEngine, setActiveEngine] = useState<AudioEngineKind | null>(null);
  const [echoActive, setEchoActive] = useState(false);
  const echoTimerRef = useRef<number | null>(null);
  const stopDlgSeqRef = useRef<(() => void) | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [playingDlgIdx, setPlayingDlgIdx] = useState<number | null>(null);

  const [fontScale, setFontScale] = useState<FontScale>(() => loadInitialFontScale());
  const [showPhonetics, setShowPhonetics] = useState(true);
  const [audioPrefs, setAudioPrefsState] = useState(() => getAudioPrefs());
  const [grammarDrawerOpen, setGrammarDrawerOpen] = useState(false);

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
  const reviewedRecallIdsRef = useRef<Set<string>>(new Set());

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const engineStatus = useMemo(
    () => getAudioEngineStatus(course.speechLang),
    [course.speechLang]
  );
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

  const cycleSpeed = () => {
    const idx = SPEED_STEPS.indexOf(audioPrefs.speed);
    const nextSpeed = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    setAudioPrefsState(setAudioPrefs({speed: nextSpeed}));
  };

  const cycleAudioMode = () => {
    const idx = MODE_CYCLE.indexOf(audioPrefs.mode);
    const nextMode = MODE_CYCLE[(idx + 1) % MODE_CYCLE.length];
    setAudioPrefsState(setAudioPrefs({mode: nextMode}));
  };

  const toggleLoopPref = () => {
    setAudioPrefsState(setAudioPrefs({loop: !audioPrefs.loop}));
  };

  const clearEchoTimer = () => {
    if (echoTimerRef.current !== null) {
      window.clearTimeout(echoTimerRef.current);
      echoTimerRef.current = null;
    }
    setEchoActive(false);
  };

  const stopAllAudio = useCallback(() => {
    stopDlgSeqRef.current?.();
    stopDlgSeqRef.current = null;
    setPlayingDlgIdx(null);
    stopSpeaking();
    clearEchoTimer();
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    stopAllAudio();
    stopRecRef.current?.();
    setSlideIndex(0);
    setSlideDirection('forward');
    setInRecoveryMode(false);
    setMissedQuestions([]);
    setRecoveryIdx(0);
    setRecallRevealed(false);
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
    setGrammarDrawerOpen(false);
    completedEmittedRef.current = false;
    reviewedRecallIdsRef.current = new Set();
  }, [lesson.id, stopAllAudio]);

  useEffect(() => {
    stageRef.current?.scrollTo({top: 0});
  }, [slideIndex, recoveryIdx, inRecoveryMode, lesson.id]);

  useEffect(() => {
    return () => {
      stopAllAudio();
      stopRecRef.current?.();
    };
  }, [stopAllAudio]);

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
    (
      text: string,
      key: string,
      opts?: {slow?: boolean; phonetic?: string; loop?: boolean}
    ) => {
      stopDlgSeqRef.current?.();
      stopDlgSeqRef.current = null;
      setPlayingDlgIdx(null);
      clearEchoTimer();
      const slow = opts?.slow ?? false;
      speakPhrase(text, {
        lang: course.speechLang,
        phonetic: opts?.phonetic,
        slow,
        rate: slow ? 0.66 : audioPrefs.speed,
        mode: audioPrefs.mode,
        loop: opts?.loop ?? false,
        onEngine: (eng) => setActiveEngine(eng),
        onStart: () => setSpeakingId(key),
        onEnd: () => setSpeakingId(null),
      });
    },
    [course.speechLang, audioPrefs.speed, audioPrefs.mode]
  );

  const triggerEchoShadow = useCallback(
    (text: string, key: string, phonetic?: string) => {
      stopAllAudio();
      setEchoActive(true);
      speakPhrase(text, {
        lang: course.speechLang,
        phonetic,
        rate: audioPrefs.speed,
        mode: audioPrefs.mode,
        onEngine: (eng) => setActiveEngine(eng),
        onStart: () => setSpeakingId(key),
        onEnd: () => {
          setSpeakingId(null);
          echoTimerRef.current = window.setTimeout(() => {
            speakPhrase(text, {
              lang: course.speechLang,
              phonetic,
              rate: 0.66,
              mode: audioPrefs.mode,
              onEngine: (eng) => setActiveEngine(eng),
              onStart: () => setSpeakingId(`${key}-slow`),
              onEnd: () => {
                setSpeakingId(null);
                setEchoActive(false);
              },
            });
          }, 1100);
        },
      });
    },
    [course.speechLang, audioPrefs.speed, audioPrefs.mode, stopAllAudio]
  );

  const handlePlayAllDialogue = useCallback(
    (turns: DialogueTurn[]) => {
      if (playingDlgIdx !== null) {
        stopAllAudio();
        return;
      }
      stopAllAudio();
      stopDlgSeqRef.current = playDialogueSequence(
        turns.map((t) => ({text: t.native, phonetic: t.phonetic})),
        {
          lang: course.speechLang,
          rate: audioPrefs.speed,
          mode: audioPrefs.mode,
          onEngine: (eng) => setActiveEngine(eng),
          onTurnChange: (idx) => setPlayingDlgIdx(idx),
          onDone: () => {
            setPlayingDlgIdx(null);
            stopDlgSeqRef.current = null;
          },
        }
      );
    },
    [playingDlgIdx, stopAllAudio, course.speechLang, audioPrefs.speed, audioPrefs.mode]
  );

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
      stopAllAudio();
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
    [baseSlides, slideIndex, inRecoveryMode, missedQuestions.length, finalizeLesson, stopAllAudio]
  );

  const handleAdvanceRecovery = useCallback(() => {
    stopAllAudio();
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
  }, [recoveryIdx, missedQuestions.length, finalizeLesson, baseSlides.length, stopAllAudio]);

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

  const handleAdvanceRecall = (entryId: string) => {
    if (!reviewedRecallIdsRef.current.has(entryId)) {
      reviewedRecallIdsRef.current.add(entryId);
      onReviewMemory(entryId, 'good');
      onAwardXP(5);
      setSessionXP((prev) => prev + 5);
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

  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandlerRef.current = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || grammarDrawerOpen) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === '?') {
      e.preventDefault();
      setShortcutsOpen((v) => !v);
      return;
    }

    if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      setGrammarDrawerOpen((v) => !v);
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
        triggerSpeak(currentSlide.entry.term, 'recall-key', {
          phonetic: currentSlide.entry.phonetic,
        });
      } else if (currentSlide.kind === 'teach') {
        triggerSpeak(currentSlide.item.term, 'teach-key', {
          phonetic: currentSlide.item.phonetic,
        });
      } else if (currentSlide.kind === 'grammar') {
        triggerSpeak(lesson.grammarPatternExample, 'gram-key', {
          phonetic: lesson.grammarPatternPhonetic,
        });
      } else if (currentSlide.kind === 'revision') {
        const item = lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
        if (item) triggerSpeak(item.term, 'rev-key', {phonetic: item.phonetic});
      } else if (activeQuestion?.audioText) {
        triggerSpeak(activeQuestion.audioText, 'q-key', {
          phonetic: activeQuestion.audioPhonetic,
        });
      } else if (currentSlide.kind === 'dialogue' && currentSlide.turns[0]) {
        triggerSpeak(currentSlide.turns[0].native, 'dlg-key', {
          phonetic: currentSlide.turns[0].phonetic,
        });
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

  const activeTeachEntry =
    currentSlide.kind === 'teach'
      ? memoryVault[makeMemoryEntryId(course.id, currentSlide.item.term)]
      : undefined;

  const slideAnimKey = `${lesson.id}-${
    inRecoveryMode ? `rec-${recoveryIdx}` : `slide-${slideIndex}`
  }`;
  const slideAnimClass =
    slideDirection === 'back' ? 'animate-slide-backward' : 'animate-slide-forward';

  const modeLabel =
    audioPrefs.mode === 'offline'
      ? 'Offline Synth'
      : audioPrefs.mode === 'native'
      ? 'Device Voice'
      : activeEngine === 'cache'
      ? 'Cached'
      : activeEngine === 'synth'
      ? 'Offline Synth'
      : activeEngine === 'voice'
      ? 'Local Voice'
      : 'Auto Audio';

  return (
    <div
      className="h-full w-full overflow-hidden flex flex-col text-slate-900 select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 14%, rgba(16,185,129,0.10), transparent 44%), radial-gradient(circle at 88% 18%, rgba(14,165,233,0.10), transparent 46%), linear-gradient(180deg, #F6F8FC 0%, #FFFFFF 100%)',
      }}
    >
      {/* Elevated Studio Lesson Header */}
      <div className="shrink-0 bg-white/95 backdrop-blur-xl ring-1 ring-slate-900/[0.06] shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-6 py-1.5 sm:py-0 sm:h-12 flex items-center justify-between gap-2 min-w-0">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={handleGoBack}
              title={`Back to ${backLabel} (Esc)`}
              className="group inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 min-h-[34px] min-w-[34px] justify-center shrink-0 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span className="hidden sm:inline">{backLabel}</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-mono text-slate-500 tabular-nums leading-tight min-w-0">
                <span className="whitespace-nowrap shrink-0">
                  {lesson.lessonNumber}/{overallStats.safeTotal}
                </span>
                <span className="text-slate-300 shrink-0">·</span>
                <span className="whitespace-nowrap font-semibold text-emerald-700 shrink-0">
                  {overallStats.pctText}%
                </span>
                <span className="hidden sm:inline truncate text-slate-500">
                  {course.name.split(' ')[0]}
                </span>
              </div>
              <div className="font-display text-[13px] sm:text-base font-bold text-slate-950 truncate leading-tight">
                {lesson.title}
              </div>
            </div>
          </div>

          {/* Right: Helpful Live Lesson Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setGrammarDrawerOpen(true)}
              title="Open full Grammar Atlas (G)"
              aria-label="Open full Grammar Atlas"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold min-h-[38px] min-w-[38px] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Grammar</span>
            </button>

            <button
              type="button"
              onClick={cycleFontScale}
              title="Adjust lesson font size"
              aria-label="Adjust lesson font size"
              className="px-2.5 sm:px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-mono font-bold min-h-[38px] min-w-[38px] cursor-pointer whitespace-nowrap"
            >
              {fontScale === 'md' ? 'A' : fontScale === 'lg' ? 'A+' : 'A++'}
            </button>

            <button
              type="button"
              onClick={() => setShowPhonetics((v) => !v)}
              title={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
              aria-label={showPhonetics ? 'Hide pronunciation guide' : 'Show pronunciation guide'}
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-full text-xs font-semibold min-h-[38px] cursor-pointer ${
                showPhonetics
                  ? 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {showPhonetics ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              title="Change offline audio speed"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-mono font-bold min-h-[38px] cursor-pointer tabular-nums"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>{audioPrefs.speed}x</span>
            </button>

            <button
              type="button"
              onClick={cycleAudioMode}
              title={`Audio engine: ${engineStatus.detail}. Tap to switch Auto / Offline Synth / Device Voice.`}
              className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-mono font-semibold min-h-[38px] cursor-pointer whitespace-nowrap ${
                audioPrefs.mode === 'offline'
                  ? 'bg-slate-950 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{modeLabel}</span>
            </button>

            <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full bg-amber-50 text-[11px] sm:text-xs font-mono font-bold tabular-nums text-amber-800 whitespace-nowrap min-h-[34px]">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600 fill-amber-400 shrink-0" />
              <span>+{sessionXP}</span>
            </span>

            <button
              type="button"
              onClick={() => setShortcutsOpen((v) => !v)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden md:flex w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 items-center justify-center cursor-pointer shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Progress Track */}
        <div className="w-full h-1 bg-slate-100">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-300"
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
                ['1 – 4', 'Choose quiz answer'],
                ['← / →', 'Previous / Next slide'],
                ['Enter', 'Reveal / Continue'],
                ['R', 'Play offline audio'],
                ['G', 'Open Grammar Atlas'],
                ['H', '50/50 smart hint'],
                ['B', 'Pin to Memory Vault'],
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

      {/* COMPACT SCROLL-SAFE CENTERED SLIDE STAGE */}
      <div
        ref={stageRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain px-2.5 sm:px-5 py-2 sm:py-3.5 flex flex-col"
      >
        <div className="w-full flex flex-col items-center my-auto pb-1">
        {/* SLIDE 1: MEMORY WARM-UP (Previous / Next — no Easy/Hard rating clutter) */}
        {currentSlide.kind === 'recall' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-2xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-3 sm:space-y-4 ${slideAnimClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-800 whitespace-nowrap">
                <Brain className="w-3.5 h-3.5 shrink-0" />
                Quick Recall Review
              </span>
              <span className="text-slate-500 tabular-nums whitespace-nowrap">
                Stop {currentSlide.entry.lessonNumber}
              </span>
            </div>

            <div className="text-center py-1 space-y-1 min-w-0">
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

            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerSpeak(currentSlide.entry.term, 'recall-fast', {
                    phonetic: currentSlide.entry.phonetic,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-950 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[36px]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{speakingId === 'recall-fast' ? 'Playing…' : 'Listen'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerSpeak(currentSlide.entry.term, 'recall-slow', {
                    slow: true,
                    phonetic: currentSlide.entry.phonetic,
                  })
                }
                className="px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs sm:text-sm font-semibold cursor-pointer min-h-[36px]"
              >
                0.7x Slow
              </button>
            </div>

            {!recallRevealed ? (
              <button
                type="button"
                onClick={() => setRecallRevealed(true)}
                className="w-full py-2.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 ring-1 ring-sky-900/[0.08] text-sm font-semibold cursor-pointer min-h-[40px]"
              >
                Reveal Meaning
              </button>
            ) : (
              <div className="p-3 sm:p-4 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] space-y-1 min-w-0 animate-card-flip">
                <div className={`${sc.translation} font-bold text-emerald-800 break-words [overflow-wrap:anywhere]`}>
                  {currentSlide.entry.translation}
                </div>
                <div className={`${sc.example} text-slate-800 break-words [overflow-wrap:anywhere]`} dir={course.rtl ? 'rtl' : 'ltr'}>
                  {currentSlide.entry.exampleNative}
                </div>
                <div className="text-xs sm:text-sm text-slate-600 break-words [overflow-wrap:anywhere]">
                  {currentSlide.entry.exampleEnglish}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-0.5">
              <button
                type="button"
                disabled={slideIndex === 0}
                onClick={() => goToSlide(slideIndex - 1)}
                className={`group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[38px] ${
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
                className="group inline-flex items-center gap-1.5 px-5 sm:px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 2: INTEGRATED GRAMMAR BRIEFING */}
        {currentSlide.kind === 'grammar' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-3xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.10)] p-3.5 sm:p-6 space-y-2.5 sm:space-y-3.5 ${slideAnimClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] sm:text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 min-w-0">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="break-words">
                  {lesson.lessonKind === 'capstone'
                    ? `${lesson.level} Graduation Exam · ${lesson.exercises.length} Tests`
                    : lesson.lessonKind === 'checkpoint'
                    ? `Chapter ${lesson.unitNumber} Checkpoint · ${lesson.exercises.length} Tests`
                    : lesson.lessonKind === 'revision'
                    ? `Chapter ${lesson.unitNumber} Revision · ${lesson.teachItems.length} Items`
                    : `Ch ${lesson.unitNumber} · ${lesson.level} · Grammar`}
                </span>
              </span>
              <span className="text-slate-500 font-semibold break-words">
                {lesson.wordOrder.split('(')[0].trim()}
              </span>
            </div>

            <h2 className={`font-display ${sc.prompt} font-bold tracking-tight text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}>
              {lesson.lessonKind === 'lesson' ? lesson.grammarTitle : lesson.title}
            </h2>

            <p className={`${sc.body} leading-snug text-slate-700 break-words [overflow-wrap:anywhere]`}>
              {lesson.grammarRule}
            </p>

            {/* Live Grammar Pattern Example with Offline Audio */}
            <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.06] p-3 sm:p-4 space-y-1.5 sm:space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-mono font-bold text-sky-800 break-words [overflow-wrap:anywhere] min-w-0">
                  {lesson.grammarPatternTitle} · {lesson.grammarFormula}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(lesson.grammarPatternExample, 'gram-ex', {
                        phonetic: lesson.grammarPatternPhonetic,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer min-h-[30px]"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{speakingId === 'gram-ex' ? 'Playing…' : 'Listen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(lesson.grammarPatternExample, 'gram-ex-s', {
                        slow: true,
                        phonetic: lesson.grammarPatternPhonetic,
                      })
                    }
                    className="px-2 py-1 rounded-full bg-white hover:bg-slate-100 text-slate-800 text-xs font-mono font-bold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[30px]"
                  >
                    0.7x
                  </button>
                </div>
              </div>

              <div
                className={`font-display ${sc.translation} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                dir={course.rtl ? 'rtl' : 'ltr'}
              >
                {lesson.grammarPatternExample}
              </div>
              {showPhonetics && (
                <div className="text-xs sm:text-sm font-mono text-sky-800 break-words [overflow-wrap:anywhere]">
                  /{lesson.grammarPatternPhonetic}/
                </div>
              )}
              <div className="text-xs sm:text-sm font-semibold text-emerald-800 break-words [overflow-wrap:anywhere]">
                {lesson.grammarPatternEnglish}
              </div>
              <div className="text-[11.5px] sm:text-xs text-slate-600 leading-snug break-words [overflow-wrap:anywhere]">
                <span className="font-semibold text-amber-800">Pitfall: </span>
                {lesson.grammarPitfall}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2">
                {slideIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => goToSlide(slideIndex - 1)}
                    className="group inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    <span>Previous</span>
                  </button>
                )}
                {lesson.lessonKind === 'checkpoint' || lesson.lessonKind === 'capstone' ? (
                  <button
                    type="button"
                    onClick={() => setTimedChallenge((t) => !t)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[38px] transition-colors cursor-pointer ${
                      timedChallenge
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{timedChallenge ? 'Timed On' : 'Timed'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setGrammarDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold min-h-[38px] cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Atlas</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center justify-center gap-1.5 px-5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 2B: 16-ITEM CHAPTER REVISION DECK */}
        {currentSlide.kind === 'revision' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-5xl bg-white ring-1 ring-slate-900/[0.06] rounded-[24px] sm:rounded-[28px] shadow-[0_20px_50px_-16px_rgba(15,23,42,0.10)] p-4 sm:p-6 space-y-4 ${slideAnimClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-sky-800">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>
                  Chapter {lesson.unitNumber} Revision · {lesson.teachItems.length} Items
                </span>
              </div>

              <div className="inline-flex p-1 rounded-full bg-slate-100 text-xs font-mono font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRevisionPage(0);
                    setRevisionIndex(0);
                  }}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    revisionPage === 0 ? 'bg-slate-950 text-white' : 'text-slate-600'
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
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    revisionPage === 1 ? 'bg-slate-950 text-white' : 'text-slate-600'
                  }`}
                >
                  9–16
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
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
                        onClick={() => {
                          setRevisionIndex(globalIdx);
                          triggerSpeak(revItem.term, `rev-${revItem.id}`, {
                            phonetic: revItem.phonetic,
                          });
                        }}
                        className={`text-left px-3 py-2.5 rounded-2xl transition-all cursor-pointer min-w-0 ${
                          active
                            ? 'bg-slate-950 text-white'
                            : 'bg-slate-50 hover:bg-sky-50 text-slate-900 ring-1 ring-slate-900/[0.04]'
                        }`}
                      >
                        <div className="text-sm font-bold break-words line-clamp-2" dir={course.rtl ? 'rtl' : 'ltr'}>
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
                            {spotlight.partOfSpeech} · #{revisionIndex + 1}
                          </span>
                          <div
                            className={`font-display ${sc.translation} font-bold text-slate-950 leading-tight break-words [overflow-wrap:anywhere]`}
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
                          title="Pin to Memory Vault"
                        >
                          <Bookmark className={`w-4 h-4 ${spotPinned ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>

                      <WordGlossChips tokens={spotlight.wordBreakdown} rtl={course.rtl} max={4} />

                      <div className="pt-1 text-sm space-y-0.5 min-w-0">
                        <div className="font-semibold text-slate-950 break-words [overflow-wrap:anywhere]" dir={course.rtl ? 'rtl' : 'ltr'}>
                          {spotlight.exampleNative}
                        </div>
                        <div className="text-slate-600 break-words [overflow-wrap:anywhere]">{spotlight.exampleEnglish}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerSpeak(spotlight.term, 'rev-fast', {
                            phonetic: spotlight.phonetic,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{speakingId === 'rev-fast' ? 'Playing…' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          triggerSpeak(spotlight.term, 'rev-slow', {
                            slow: true,
                            phonetic: spotlight.phonetic,
                          })
                        }
                        className="px-3.5 py-2 rounded-full bg-white text-slate-800 text-xs font-semibold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[38px]"
                      >
                        0.7x Slow
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-800 min-h-[42px] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-2 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold min-h-[42px] cursor-pointer"
              >
                <span>Start Revision Quiz</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 3: TEACH EXPRESSION — COMPACT, BALANCED, MINIMAL SCROLL */}
        {currentSlide.kind === 'teach' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-5xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.10)] p-3.5 sm:p-5 lg:p-6 space-y-2.5 sm:space-y-3.5 ${slideAnimClass}`}
          >
            {/* Top metadata row */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] sm:text-xs font-mono">
              <div className="flex flex-wrap items-center gap-x-2 min-w-0">
                <span className="font-semibold text-sky-800 capitalize break-words">
                  {currentSlide.item.partOfSpeech}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500 tabular-nums whitespace-nowrap">
                  {currentSlide.itemIndex + 1} / {currentSlide.totalItems}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark(teachItemToSeed(currentSlide.item, lesson.lessonNumber))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-sans text-xs font-semibold cursor-pointer transition-colors min-h-[28px] shrink-0 whitespace-nowrap ${
                  activeTeachEntry?.bookmarked
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-800'
                }`}
              >
                <Bookmark
                  className={`w-3 h-3 ${activeTeachEntry?.bookmarked ? 'fill-amber-500' : ''}`}
                />
                <span>{activeTeachEntry?.bookmarked ? 'Pinned' : 'Pin'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-stretch">
              {/* Left: Hero Native Expression + Single-Row Audio Bar */}
              <div className="md:col-span-6 flex flex-col justify-between gap-2.5 min-w-0">
                <div className="space-y-1 sm:space-y-1.5 min-w-0">
                  <div
                    className={`font-display ${sc.hero} font-bold text-slate-950 leading-[1.12] break-words [overflow-wrap:anywhere]`}
                    dir={course.rtl ? 'rtl' : 'ltr'}
                  >
                    {currentSlide.item.term}
                  </div>
                  {showPhonetics && (
                    <div className={`${sc.phonetic} font-mono text-sky-800 leading-tight break-words [overflow-wrap:anywhere]`}>
                      /{currentSlide.item.phonetic}/
                    </div>
                  )}
                  <div className={`${sc.translation} font-bold text-emerald-800 leading-tight break-words [overflow-wrap:anywhere]`}>
                    {currentSlide.item.translation}
                  </div>
                  <div className="pt-0.5">
                    <WordGlossChips
                      tokens={currentSlide.item.wordBreakdown}
                      rtl={course.rtl}
                      max={4}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        triggerSpeak(currentSlide.item.term, 'teach-fast', {
                          phonetic: currentSlide.item.phonetic,
                          loop: audioPrefs.loop,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-950 hover:bg-sky-700 text-white text-xs sm:text-[13px] font-semibold min-h-[34px] cursor-pointer whitespace-nowrap"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingId === 'teach-fast' ? 'Playing…' : 'Listen'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSpeak(currentSlide.item.term, 'teach-slow', {
                          slow: true,
                          phonetic: currentSlide.item.phonetic,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs sm:text-[13px] font-semibold min-h-[34px] cursor-pointer whitespace-nowrap"
                    >
                      0.7x
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerEchoShadow(
                          currentSlide.item.term,
                          'teach-echo',
                          currentSlide.item.phonetic
                        )
                      }
                      title="Plays normal, pauses for your echo, then replays slowly"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold min-h-[34px] cursor-pointer whitespace-nowrap transition-colors ${
                        echoActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      <Repeat className="w-3 h-3" />
                      <span>{echoActive ? 'Echo…' : 'Echo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleLoopPref}
                      title="Toggle continuous repeat loop"
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-mono font-bold min-h-[34px] cursor-pointer whitespace-nowrap ${
                        audioPrefs.loop
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {audioPrefs.loop ? 'Loop On' : 'Loop'}
                    </button>
                    {micSupported && (
                      <button
                        type="button"
                        onClick={() => handleToggleMic(currentSlide.item.term)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold min-h-[34px] cursor-pointer whitespace-nowrap ${
                          listening
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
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
                    <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 ring-1 ring-slate-900/[0.05] text-xs break-words">
                      {voiceError ? (
                        <span className="text-rose-800">{voiceError}</span>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-700 break-words">
                            Heard: <strong className="text-slate-950">“{spokenText}”</strong>
                          </span>
                          {voiceEval && (
                            <span className="font-mono font-bold text-emerald-800 shrink-0 tabular-nums">
                              {voiceEval.score}% · {voiceEval.label}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Context Sentence, Grammar In Action & Note */}
              <div className="md:col-span-6 p-3 sm:p-4 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] flex flex-col justify-between gap-2 min-w-0">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[11px] font-mono font-semibold text-slate-500">
                        In Context
                      </div>
                      <div
                        className={`${sc.example} font-semibold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {currentSlide.item.exampleNative}
                      </div>
                      <div className="text-xs sm:text-[13px] text-slate-600 leading-snug break-words [overflow-wrap:anywhere]">
                        {currentSlide.item.exampleEnglish}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSpeak(currentSlide.item.exampleNative, 'teach-ex', {
                          phonetic: currentSlide.item.phonetic,
                        })
                      }
                      aria-label="Listen to example sentence"
                      className="w-8 h-8 rounded-full bg-white hover:bg-sky-50 text-sky-800 ring-1 ring-slate-900/[0.08] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <WordGlossChips
                    tokens={currentSlide.item.exampleBreakdown}
                    rtl={course.rtl}
                    max={3}
                  />

                  {currentSlide.item.grammarInsight && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50/80 ring-1 ring-emerald-900/[0.06] text-[11.5px] sm:text-xs text-emerald-950 leading-snug break-words [overflow-wrap:anywhere]">
                      <span className="font-bold text-emerald-800">Grammar: </span>
                      {currentSlide.item.grammarInsight}
                    </div>
                  )}

                  <p className="text-[11.5px] sm:text-xs text-slate-700 leading-snug break-words [overflow-wrap:anywhere]">
                    <span className="font-semibold text-amber-800">Tip: </span>
                    {currentSlide.item.memoryTip}
                  </p>
                </div>

                {noteOpen ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write your own memory cue…"
                      className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl bg-white ring-1 ring-slate-900/[0.10] text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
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
                      className="px-3 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-semibold cursor-pointer shrink-0 min-h-[32px]"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-[11px] min-w-0">
                    <span className="text-slate-500 truncate min-w-0">
                      {activeTeachEntry?.personalNote
                        ? `Note: ${activeTeachEntry.personalNote}`
                        : 'Personal memory cue'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraft(activeTeachEntry?.personalNote ?? '');
                        setNoteOpen(true);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-sky-800 hover:text-sky-950 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{activeTeachEntry?.personalNote ? 'Edit' : '+ Note'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-800 min-h-[38px] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-1.5 px-5 sm:px-6 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 4, 6 & RECOVERY: CHECK / QUIZ / RECOVERY */}
        {(currentSlide.kind === 'check' ||
          currentSlide.kind === 'quiz' ||
          currentSlide.kind === 'recovery') &&
          activeQuestion && (
            <div
              key={slideAnimKey}
              className={`w-full max-w-3xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.10)] p-3.5 sm:p-6 space-y-2.5 sm:space-y-3.5 ${slideAnimClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span
                  className={`font-semibold ${
                    currentSlide.kind === 'recovery' ? 'text-rose-800' : 'text-amber-800'
                  }`}
                >
                  {currentSlide.kind === 'recovery'
                    ? `Fix Missed Item ${recoveryIdx + 1}/${missedQuestions.length} · +5 XP`
                    : currentSlide.kind === 'check'
                    ? 'Instant Check · +10 XP'
                    : `Question ${currentSlide.qNum} / ${currentSlide.qTotal} · +10 XP`}
                </span>
                <div className="flex flex-wrap items-center gap-2 tabular-nums">
                  {selectedOption === null && eliminatedOptions.length === 0 && (
                    <button
                      type="button"
                      onClick={() => handleUseFiftyFifty(activeQuestion)}
                      title="Eliminate 2 wrong choices (H)"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 font-sans text-xs font-semibold cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>50/50</span>
                    </button>
                  )}
                  {timedChallenge && currentSlide.kind !== 'recovery' && (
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
                    Score {totalTestCorrect}/{totalTestAnswered}
                  </span>
                </div>
              </div>

              {activeQuestion.audioText && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(activeQuestion.audioText!, `q-${activeQuestion.id}`, {
                        phonetic: activeQuestion.audioPhonetic,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-950 hover:bg-sky-700 text-white text-sm font-semibold min-h-[40px] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{speakingId === `q-${activeQuestion.id}` ? 'Playing…' : 'Play Offline Audio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(activeQuestion.audioText!, `q-slow-${activeQuestion.id}`, {
                        slow: true,
                        phonetic: activeQuestion.audioPhonetic,
                      })
                    }
                    className="px-4 py-2 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-900 text-sm font-semibold min-h-[40px] cursor-pointer"
                  >
                    0.7x Slow
                  </button>
                </div>
              )}

              <h2 className={`font-display ${sc.prompt} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}>
                {activeQuestion.prompt}
              </h2>

              {activeQuestion.sentenceWithBlank && (
                <div
                  className="px-4 py-2.5 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] font-mono text-sm sm:text-base text-slate-900 leading-snug break-words [overflow-wrap:anywhere]"
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {activeQuestion.sentenceWithBlank}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      className={`p-2.5 sm:p-3.5 rounded-2xl text-left transition-all flex items-center gap-2.5 min-h-[46px] min-w-0 cursor-pointer ${style}`}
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
                      <span className={`${sc.option} font-semibold leading-snug break-words [overflow-wrap:anywhere] min-w-0 flex-1`}>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] p-4 animate-panel-reveal">
                  <div className="text-sm leading-relaxed min-w-0 break-words [overflow-wrap:anywhere]">
                    <span
                      className={`font-bold mr-1.5 ${
                        selectedOption === activeQuestion.correctIndex
                          ? 'text-emerald-800'
                          : 'text-rose-800'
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
                        className="group inline-flex items-center gap-1 px-3.5 py-2.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[42px]"
                      >
                        <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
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
                      className="group inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-slate-950 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer shrink-0 min-h-[42px]"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              ) : (
                currentSlide.kind !== 'recovery' &&
                slideIndex > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => goToSlide(slideIndex - 1)}
                      className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-800 min-h-[40px] cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                      <span>Previous</span>
                    </button>
                    <span className="text-xs font-mono text-slate-400">
                      Keys 1–4 to answer · R to replay
                    </span>
                  </div>
                )
              )}
            </div>
          )}

        {/* SLIDE 5: DIALOGUE PRACTICE WITH PLAY ALL */}
        {currentSlide.kind === 'dialogue' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-5xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.10)] p-3.5 sm:p-6 space-y-3 sm:space-y-4 ${slideAnimClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-mono font-semibold text-emerald-800">
                Live Dialogue · Exchange {currentSlide.pairIndex + 1}/{currentSlide.totalPairs}
              </div>
              <button
                type="button"
                onClick={() => handlePlayAllDialogue(currentSlide.turns)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer min-h-[40px] shrink-0 ${
                  playingDlgIdx !== null
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950 hover:bg-emerald-700 text-white'
                }`}
              >
                {playingDlgIdx !== null ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop Dialogue</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Full Exchange</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentSlide.turns.map((turn, idx) => {
                const isTurnActive = playingDlgIdx === idx;
                return (
                  <div
                    key={`${turn.speaker}-${idx}`}
                    className={`p-4 sm:p-5 rounded-2xl space-y-2.5 transition-all ring-1 min-w-0 ${
                      isTurnActive
                        ? 'bg-emerald-50 ring-emerald-500/60 shadow-sm'
                        : idx % 2 === 0
                        ? 'bg-slate-50 ring-slate-900/[0.05]'
                        : 'bg-sky-50/60 ring-sky-900/[0.06]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-600 break-words">
                        {turn.speaker}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            triggerSpeak(turn.native, `dlg-${idx}`, {phonetic: turn.phonetic})
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-semibold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[34px]"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{speakingId === `dlg-${idx}` ? 'Playing' : 'Listen'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerSpeak(turn.native, `dlg-s-${idx}`, {
                              slow: true,
                              phonetic: turn.phonetic,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-full bg-white text-slate-700 text-xs font-mono font-bold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[34px]"
                        >
                          0.7x
                        </button>
                      </div>
                    </div>
                    <div
                      className={`font-display ${sc.translation} font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]`}
                      dir={course.rtl ? 'rtl' : 'ltr'}
                    >
                      {turn.native}
                    </div>
                    {showPhonetics && turn.phonetic && (
                      <div className="text-sm font-mono text-sky-800 break-words [overflow-wrap:anywhere]">/{turn.phonetic}/</div>
                    )}
                    <div className={`${sc.body} text-slate-700 break-words [overflow-wrap:anywhere]`}>{turn.english}</div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-800 min-h-[42px] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="group inline-flex items-center gap-2 px-6 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm sm:text-base font-semibold min-h-[44px] cursor-pointer"
              >
                <span>
                  {currentSlide.pairIndex + 1 < currentSlide.totalPairs
                    ? 'Next Exchange'
                    : 'Start Final Quiz'}
                </span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 7: COMPLETE — clean Previous / Road Map / Next */}
        {currentSlide.kind === 'complete' && (
          <div
            key={slideAnimKey}
            className={`w-full max-w-xl bg-white ring-1 ring-slate-900/[0.06] rounded-[22px] sm:rounded-[26px] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.12)] p-4 sm:p-7 text-center space-y-3.5 sm:space-y-4 ${slideAnimClass}`}
          >
            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto animate-pop-star">
              <Award className="w-6 h-6" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="text-xs font-mono font-bold text-emerald-800">
                Stop {lesson.lessonNumber} Mastered
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 break-words [overflow-wrap:anywhere]">{lesson.title}</h2>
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

            <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-900/[0.05] p-3.5 sm:p-4 space-y-2 text-left">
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
                <span>{hasPrevLesson && onOpenPrevLesson ? `Previous (${lesson.lessonNumber - 1})` : 'Previous'}</span>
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

      {/* Bottom Slide Scrubber Bar — scrolls horizontally if many dots */}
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
                  aria-label={`Go to slide ${idx + 1}: ${s.kind}`}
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

      {/* Slide-out Grammar Companion Drawer */}
      <LessonGrammarDrawer
        open={grammarDrawerOpen}
        course={course}
        activeLevel={lesson.level}
        onClose={() => setGrammarDrawerOpen(false)}
      />
    </div>
  );
};
