import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  Clock,
  Gauge,
  Mic,
  MicOff,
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
import type {MemoryVaultEntry} from '../utils/srsMemory';

interface LessonTabViewProps {
  course: LanguageCourse;
  lesson: DeepLesson;
  hasNextLesson: boolean;
  alreadyCompleted: boolean;
  dueMemoryItems: MemoryVaultEntry[];
  onBackToRoad: () => void;
  onAwardXP: (xp: number) => void;
  onReviewMemory: (entryId: string, remembered: boolean) => void;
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
  | {kind: 'complete'};

const WordGlossChips: React.FC<{
  tokens?: {w: string; m: string}[];
  rtl?: boolean;
  variant?: 'light' | 'emerald';
  max?: number;
}> = ({tokens, rtl = false, variant = 'light', max = 6}) => {
  if (!tokens || tokens.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1" dir={rtl ? 'rtl' : 'ltr'}>
      {tokens.slice(0, max).map((tok, i) => (
        <span
          key={`${tok.w}-${i}`}
          className={`inline-flex items-baseline gap-1 px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] leading-tight ${
            variant === 'emerald'
              ? 'bg-white/15 text-white'
              : 'bg-white/95 text-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.06)]'
          }`}
        >
          <span className="font-semibold">{tok.w}</span>
          <span
            className={variant === 'emerald' ? 'text-emerald-100' : 'text-slate-500'}
            dir="ltr"
          >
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

export const LessonTabView: React.FC<LessonTabViewProps> = ({
  course,
  lesson,
  hasNextLesson,
  alreadyCompleted,
  dueMemoryItems,
  onBackToRoad,
  onAwardXP,
  onReviewMemory,
  onCompleteLesson,
  onOpenNextLesson,
}) => {
  const initialDueRef = useRef<MemoryVaultEntry[]>(dueMemoryItems);
  const lastLessonIdRef = useRef<string>('');
  if (lastLessonIdRef.current !== lesson.id) {
    lastLessonIdRef.current = lesson.id;
    initialDueRef.current = dueMemoryItems;
  }

  const slides: LessonSlide[] = useMemo(() => {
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
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [slowMode, setSlowMode] = useState(false);
  const [revisionPage, setRevisionPage] = useState<0 | 1>(0);
  const [revisionIndex, setRevisionIndex] = useState(0);

  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceEval, setVoiceEval] = useState<PronunciationEvaluation | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [totalTestAnswered, setTotalTestAnswered] = useState(0);
  const [totalTestCorrect, setTotalTestCorrect] = useState(0);
  const [sessionXP, setSessionXP] = useState(0);
  const [timedChallenge, setTimedChallenge] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [earnedStars, setEarnedStars] = useState(3);
  const completedEmittedRef = useRef(false);

  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    stopSpeaking();
    stopRecRef.current?.();
    setSlideIndex(0);
    setRecallRevealed(false);
    setSpeakingId(null);
    setRevisionPage(0);
    setRevisionIndex(0);
    setListening(false);
    setSpokenText('');
    setVoiceError(null);
    setVoiceEval(null);
    setSelectedOption(null);
    setTotalTestAnswered(0);
    setTotalTestCorrect(0);
    setSessionXP(0);
    setTimedChallenge(false);
    setSecondsLeft(25);
    setEarnedStars(3);
    completedEmittedRef.current = false;
  }, [lesson.id]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopRecRef.current?.();
    };
  }, []);

  const currentSlide = slides[slideIndex] ?? slides[slides.length - 1];
  const progressPct = Math.round(((slideIndex + 1) / slides.length) * 100);

  // Calm countdown timer for Timed Checkpoint Challenge slides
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

  const goToSlide = (nextIdx: number) => {
    stopSpeaking();
    stopRecRef.current?.();
    setListening(false);
    setRecallRevealed(false);
    setSelectedOption(null);
    setSpokenText('');
    setVoiceError(null);
    setVoiceEval(null);
    setSecondsLeft(25);

    const bounded = Math.max(0, Math.min(slides.length - 1, nextIdx));
    if (slides[bounded]?.kind === 'complete' && !completedEmittedRef.current) {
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
    setSlideIndex(bounded);
  };

  const triggerSpeak = (text: string, key: string, slowOverride?: boolean) => {
    speakPhrase(text, {
      lang: course.speechLang,
      slow: slowOverride ?? slowMode,
      onStart: () => setSpeakingId(key),
      onEnd: () => setSpeakingId(null),
    });
  };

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

  const handleRecallDecision = (entryId: string, remembered: boolean) => {
    onReviewMemory(entryId, remembered);
    if (remembered) {
      onAwardXP(5);
      setSessionXP((prev) => prev + 5);
      playFeedbackTone('success');
    } else {
      playFeedbackTone('retry');
    }
    goToSlide(slideIndex + 1);
  };

  const handlePickOption = (optIndex: number, question: QuizQuestion) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIndex);
    setTotalTestAnswered((n) => n + 1);
    const isCorrect = optIndex === question.correctIndex;
    if (isCorrect) {
      playFeedbackTone('success');
      setTotalTestCorrect((c) => c + 1);
      setSessionXP((x) => x + 10);
      onAwardXP(10);
    } else {
      playFeedbackTone('retry');
    }
  };

  const useTwoColOptions =
    (currentSlide.kind === 'check' || currentSlide.kind === 'quiz') &&
    currentSlide.question.options.every((opt) => opt.length <= 42);

  // Keyboard shortcuts: 1-4 answer pick, R replay audio, Enter continue/reveal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'r' || e.key === 'R') {
        if (currentSlide.kind === 'recall') {
          triggerSpeak(currentSlide.entry.term, 'recall-key');
        } else if (currentSlide.kind === 'teach') {
          triggerSpeak(currentSlide.item.term, 'teach-key');
        } else if (currentSlide.kind === 'revision') {
          const item = lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
          if (item) triggerSpeak(item.term, 'rev-key');
        } else if (
          (currentSlide.kind === 'check' || currentSlide.kind === 'quiz') &&
          currentSlide.question.audioText
        ) {
          triggerSpeak(currentSlide.question.audioText, 'q-key');
        } else if (currentSlide.kind === 'dialogue' && currentSlide.turns[0]) {
          triggerSpeak(currentSlide.turns[0].native, 'dlg-key');
        }
        return;
      }

      if (
        (currentSlide.kind === 'check' || currentSlide.kind === 'quiz') &&
        selectedOption === null &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentSlide.question.options.length) {
          e.preventDefault();
          handlePickOption(idx, currentSlide.question);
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

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="h-[100dvh] w-full overflow-hidden flex flex-col text-slate-900"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.16), transparent 44%), radial-gradient(circle at 86% 22%, rgba(251,191,36,0.13), transparent 44%), radial-gradient(circle at 50% 88%, rgba(16,185,129,0.12), transparent 50%), linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
      }}
    >
      {/* Compact Frosted Top Lesson Bar */}
      <div className="shrink-0 bg-white/80 backdrop-blur-xl shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToRoad}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 hover:bg-emerald-50 text-[11px] font-semibold text-slate-700 hover:text-emerald-800 transition-colors min-h-[32px] shrink-0 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Road Map</span>
            </button>

            <div className="min-w-0">
              <div className="text-[10px] font-mono text-slate-500 truncate tabular-nums leading-tight">
                {course.name} · Stop {lesson.lessonNumber} · {slideIndex + 1}/{slides.length}
              </div>
              <div className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate leading-tight">
                {lesson.title}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline text-[10px] font-mono text-slate-400 whitespace-nowrap">
              1–4 pick · R audio · Enter next
            </span>

            <button
              type="button"
              onClick={() => setSlowMode((s) => !s)}
              title="Toggle default audio playback speed"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                slowMode
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <Gauge className="w-3 h-3 shrink-0" />
              <span>{slowMode ? '0.75x' : '1.0x'}</span>
            </button>

            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 text-[11px] font-mono font-bold tabular-nums text-amber-700 shrink-0 shadow-xs whitespace-nowrap">
              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
              <span>+{sessionXP} XP</span>
            </div>
          </div>
        </div>

        {/* Smooth Pastel Progress Strip */}
        <div className="w-full h-1 bg-slate-100/90">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
            style={{width: `${progressPct}%`}}
          />
        </div>
      </div>

      {/* Strict Zero-Vertical-Scroll Centered Slide Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-3 sm:px-6 py-2 sm:py-3.5 overflow-hidden">
        {/* SLIDE 1: MEMORY RECALL */}
        {currentSlide.kind === 'recall' && (
          <div className="w-full max-w-xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700">
                <Brain className="w-3.5 h-3.5" />
                Memory Recall Check
              </span>
              <span className="text-slate-500 tabular-nums">
                Stop {currentSlide.entry.lessonNumber} · {currentSlide.entry.strength}%
              </span>
            </div>

            <div>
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

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => triggerSpeak(currentSlide.entry.term, 'recall-fast')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white text-xs font-semibold cursor-pointer min-h-[34px] shadow-xs whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>
                  {speakingId === 'recall-fast' ? 'Speaking…' : `Listen ${slowMode ? '0.75x' : '1.0x'}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => triggerSpeak(currentSlide.entry.term, 'recall-slow', true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold cursor-pointer min-h-[34px] whitespace-nowrap shrink-0"
              >
                <span>0.7x Slow</span>
              </button>
            </div>

            {!recallRevealed ? (
              <button
                type="button"
                onClick={() => setRecallRevealed(true)}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[38px] shadow-sm"
              >
                Reveal Meaning
              </button>
            ) : (
              <div className="pt-1 space-y-3">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/50 space-y-1.5">
                  <div className="text-base sm:text-lg font-bold text-emerald-700">
                    {currentSlide.entry.translation}
                  </div>
                  <WordGlossChips
                    tokens={currentSlide.entry.wordBreakdown}
                    rtl={course.rtl}
                    max={5}
                  />
                  <div className="text-xs sm:text-sm text-slate-700">
                    {currentSlide.entry.exampleNative}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {currentSlide.entry.exampleEnglish}
                  </div>
                  <WordGlossChips
                    tokens={currentSlide.entry.exampleBreakdown}
                    rtl={course.rtl}
                    max={5}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRecallDecision(currentSlide.entry.id, false)}
                    className="py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer min-h-[36px]"
                  >
                    Review Again
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRecallDecision(currentSlide.entry.id, true)}
                    className="py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold cursor-pointer min-h-[36px]"
                  >
                    Remembered (+5 XP)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SLIDE 2: GRAMMAR PRINCIPLE OR CHECKPOINT BRIEFING */}
        {currentSlide.kind === 'grammar' && (
          <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-4 sm:p-6 space-y-3 sm:space-y-4">
            <div className="space-y-2.5 sm:space-y-3.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-700">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lesson.lessonKind === 'capstone'
                    ? `${lesson.level} Graduation Exam · ${lesson.exercises.length} Tests`
                    : lesson.lessonKind === 'checkpoint'
                    ? `Chapter ${lesson.unitNumber} Checkpoint · ${lesson.exercises.length} Tests`
                    : lesson.lessonKind === 'revision'
                    ? `Chapter ${lesson.unitNumber} Revision · ${lesson.teachItems.length} Items + ${lesson.exercises.length} Tests`
                    : `Key Pattern · ${lesson.teachItems.length} Phrases + ${lesson.teachItems.length + lesson.exercises.length} Tests`}
                </span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance leading-snug">
                {lesson.lessonKind === 'lesson' ? lesson.grammarTitle : lesson.title}
              </h2>

              <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/80 text-xs sm:text-sm leading-relaxed text-slate-800 space-y-1.5">
                <p>{lesson.grammarRule}</p>
                {lesson.lessonKind !== 'lesson' && (
                  <p className="text-[11px] font-mono text-slate-600 line-clamp-2">
                    Covers:{' '}
                    {lesson.teachItems
                      .slice(0, 6)
                      .map((it) => it.term)
                      .join(' · ')}
                    {lesson.teachItems.length > 6
                      ? ` · +${lesson.teachItems.length - 6} more`
                      : ''}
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
                      {timedChallenge
                        ? 'Timed Sprint On (+15 XP)'
                        : 'Timed Challenge (+15 XP)'}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] shadow-[0_6px_18px_rgba(16,185,129,0.24)] cursor-pointer"
                >
                  <span>
                    {lesson.lessonKind === 'lesson'
                      ? 'Learn Expression 1'
                      : lesson.lessonKind === 'revision'
                      ? 'Open Revision Deck'
                      : 'Start Checkpoint'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* INTERACTIVE 16-ITEM CHAPTER REVISION DECK */}
        {currentSlide.kind === 'revision' && (
          <div className="w-full max-w-3xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-sky-700">
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Chapter {lesson.unitNumber} Revision · All {lesson.teachItems.length} Items</span>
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
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Words 1–8
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRevisionPage(1);
                    setRevisionIndex(Math.min(8, Math.max(0, lesson.teachItems.length - 1)));
                  }}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    revisionPage === 1
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Phrases 9–16
                </button>
              </div>
            </div>

            {/* 8-Tile Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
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
                      className={`text-left px-2.5 py-1.5 rounded-xl transition-all cursor-pointer min-w-0 ${
                        active
                          ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm'
                          : 'bg-slate-50/95 hover:bg-sky-50 text-slate-800'
                      }`}
                    >
                      <div
                        className="text-xs font-bold truncate"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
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

            {/* Spotlight Card for Active Revision Item */}
            {(() => {
              const spotlight =
                lesson.teachItems[revisionIndex] ?? lesson.teachItems[0];
              if (!spotlight) return null;
              return (
                <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-sky-50/85 via-white to-emerald-50/60 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono font-semibold text-sky-700 uppercase">
                        {spotlight.partOfSpeech} · #{revisionIndex + 1}
                      </span>
                      <div
                        className="font-display text-lg sm:text-2xl font-bold text-slate-900 leading-tight truncate"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {spotlight.term}
                      </div>
                      <div className="text-[11px] font-mono text-sky-700 truncate">
                        /{spotlight.phonetic}/ ·{' '}
                        <span className="font-sans font-bold text-emerald-700">
                          {spotlight.translation}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => triggerSpeak(spotlight.term, 'rev-fast')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 text-white text-[11px] font-semibold cursor-pointer min-h-[30px]"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{speakingId === 'rev-fast' ? 'Speaking…' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerSpeak(spotlight.term, 'rev-slow', true)}
                        className="px-2.5 py-1.5 rounded-full bg-white hover:bg-sky-100 text-sky-800 text-[11px] font-semibold cursor-pointer min-h-[30px] shadow-xs"
                      >
                        0.7x
                      </button>
                    </div>
                  </div>

                  <WordGlossChips
                    tokens={spotlight.wordBreakdown}
                    rtl={course.rtl}
                    max={5}
                  />

                  <div className="pt-0.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span
                          className="font-semibold text-slate-900"
                          dir={course.rtl ? 'rtl' : 'ltr'}
                        >
                          {spotlight.exampleNative}
                        </span>
                        <span className="text-slate-500 ml-1.5">
                          — {spotlight.exampleEnglish}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          triggerSpeak(spotlight.exampleNative, 'rev-ex')
                        }
                        aria-label="Listen to revision example"
                        className="w-7 h-7 rounded-full bg-white hover:bg-sky-50 text-sky-700 shadow-xs flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                    <WordGlossChips
                      tokens={spotlight.exampleBreakdown}
                      rtl={course.rtl}
                      max={5}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[34px] cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold min-h-[36px] shadow-[0_6px_16px_rgba(14,165,233,0.24)] cursor-pointer"
              >
                <span>Start Revision Quiz</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 3: TEACH ONE EXPRESSION PER SLIDE */}
        {currentSlide.kind === 'teach' && (
          <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-4 sm:p-6">
            <div className="space-y-2 sm:space-y-3 min-w-0">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold text-sky-700">
                  {currentSlide.item.partOfSpeech}
                </span>
                <span className="text-slate-500 tabular-nums">
                  {currentSlide.itemIndex + 1} / {currentSlide.totalItems}
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                <div
                  className="font-display text-xl sm:text-3xl font-bold text-slate-900 leading-tight break-words"
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {currentSlide.item.term}
                </div>
                <div className="text-[11px] sm:text-xs font-mono text-sky-700 truncate">
                  /{currentSlide.item.phonetic}/
                </div>
                <div className="text-sm sm:text-lg font-bold text-emerald-700 leading-snug">
                  {currentSlide.item.translation}
                </div>
                <WordGlossChips
                  tokens={currentSlide.item.wordBreakdown}
                  rtl={course.rtl}
                  max={5}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => triggerSpeak(currentSlide.item.term, 'teach-fast')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-semibold min-h-[32px] cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{speakingId === 'teach-fast' ? 'Speaking…' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSpeak(currentSlide.item.term, 'teach-slow', true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold min-h-[32px] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>0.7x Slow</span>
                </button>
                {micSupported && (
                  <button
                    type="button"
                    onClick={() => handleToggleMic(currentSlide.item.term)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[32px] cursor-pointer ${
                      listening
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {listening ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" />
                        <span>Listening…</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {(voiceError || spokenText) && (
                <div className="px-3 py-1 rounded-xl bg-slate-50 text-[11px]">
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

              <div className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-slate-50/90 to-sky-50/50 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-xs sm:text-sm font-semibold text-slate-900 truncate"
                      dir={course.rtl ? 'rtl' : 'ltr'}
                    >
                      {currentSlide.item.exampleNative}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {currentSlide.item.exampleEnglish}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      triggerSpeak(currentSlide.item.exampleNative, 'teach-ex')
                    }
                    aria-label="Listen to example sentence"
                    className="w-8 h-8 rounded-full bg-white hover:bg-sky-50 text-sky-700 shadow-xs flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <WordGlossChips
                  tokens={currentSlide.item.exampleBreakdown}
                  rtl={course.rtl}
                  max={6}
                />
                <p className="text-[11px] text-slate-600 leading-snug line-clamp-1">
                  <span className="font-semibold text-amber-700">Tip: </span>
                  {currentSlide.item.memoryTip}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex - 1)}
                  className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[34px] cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[34px] shadow-[0_6px_16px_rgba(16,185,129,0.22)] cursor-pointer"
                >
                  <span>Test This Step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 4 & 6: IMMEDIATE INTERACTIVE CHECK / QUIZ */}
        {(currentSlide.kind === 'check' || currentSlide.kind === 'quiz') && (
          <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-amber-700">
                {currentSlide.kind === 'check'
                  ? 'Instant Check · +10 XP'
                  : `Question ${currentSlide.qNum} / ${currentSlide.qTotal} · +10 XP`}
              </span>
              <div className="flex items-center gap-2.5 tabular-nums">
                {timedChallenge && (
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

            {currentSlide.question.audioText && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    triggerSpeak(
                      currentSlide.question.audioText!,
                      `q-${currentSlide.question.id}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-semibold min-h-[34px] cursor-pointer shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Play Audio</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerSpeak(
                      currentSlide.question.audioText!,
                      `q-slow-${currentSlide.question.id}`,
                      true
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold min-h-[34px] cursor-pointer"
                >
                  <span>0.7x Slow</span>
                </button>
              </div>
            )}

            <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 leading-snug text-balance">
              {currentSlide.question.prompt}
            </h2>

            {currentSlide.question.sentenceWithBlank && (
              <div
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-slate-50 to-sky-50/70 font-mono text-xs sm:text-sm text-slate-900 leading-snug"
                dir={course.rtl ? 'rtl' : 'ltr'}
              >
                {currentSlide.question.sentenceWithBlank}
              </div>
            )}

            <div
              className={`grid gap-2 ${
                useTwoColOptions ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {currentSlide.question.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isCorrect = idx === currentSlide.question.correctIndex;
                const isSelected = idx === selectedOption;

                let styleClass =
                  'bg-slate-50/95 hover:bg-sky-50 text-slate-900 shadow-[0_1px_4px_rgba(15,23,42,0.03)]';
                if (answered) {
                  if (isCorrect) {
                    styleClass =
                      'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm';
                  } else if (isSelected) {
                    styleClass = 'bg-rose-50 text-rose-800';
                  } else {
                    styleClass = 'bg-slate-50/60 text-slate-400';
                  }
                }

                return (
                  <button
                    key={`${currentSlide.question.id}-${idx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handlePickOption(idx, currentSlide.question)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-semibold leading-snug transition-all flex items-center justify-between gap-2 min-h-[38px] ${
                      answered ? 'cursor-default' : 'cursor-pointer'
                    } ${styleClass}`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className={`hidden sm:inline-flex items-center justify-center w-5 h-5 rounded-md font-mono text-[10px] font-bold shrink-0 ${
                          answered && isCorrect
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-slate-500 shadow-xs'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span>{opt}</span>
                    </span>
                    {answered && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        {isSelected ? '+10 XP' : 'Correct'}
                      </span>
                    )}
                    {answered && isSelected && !isCorrect && (
                      <X className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div
                  className={`flex-1 px-3 py-2 rounded-xl text-[11px] sm:text-xs leading-snug ${
                    selectedOption === currentSlide.question.correctIndex
                      ? 'bg-emerald-50 text-emerald-950'
                      : 'bg-rose-50 text-rose-950'
                  }`}
                >
                  <span className="font-bold">
                    {selectedOption === currentSlide.question.correctIndex
                      ? 'Well done (+10 XP)! '
                      : 'Take note: '}
                  </span>
                  <span className="line-clamp-3">{currentSlide.question.explanation}</span>
                </div>

                <button
                  type="button"
                  onClick={() => goToSlide(slideIndex + 1)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold min-h-[36px] shrink-0 cursor-pointer shadow-sm"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* SLIDE 5: NATURAL CONVERSATION EXCHANGE */}
        {currentSlide.kind === 'dialogue' && (
          <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_14px_40px_rgba(15,23,42,0.07)] p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-teal-700">
                Dialogue · Exchange {currentSlide.pairIndex + 1} / {currentSlide.totalPairs}
              </span>
              <span className="text-slate-500">{lesson.level}</span>
            </div>

            <div className="space-y-2.5">
              {currentSlide.turns.map((turn, idx) => {
                const isYou = turn.role === 'You';
                return (
                  <div
                    key={turn.id}
                    className={`flex ${isYou ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-lg w-full p-3 sm:p-3.5 rounded-2xl space-y-1 ${
                        isYou
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm'
                          : 'bg-gradient-to-br from-sky-50/95 to-indigo-50/50 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-mono font-semibold ${
                            isYou ? 'text-emerald-100' : 'text-sky-700'
                          }`}
                        >
                          {turn.speaker} ({turn.role})
                        </span>
                        <button
                          type="button"
                          onClick={() => triggerSpeak(turn.native, `dlg-${idx}`)}
                          aria-label={`Play line by ${turn.speaker}`}
                          className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${
                            isYou
                              ? 'bg-white/20 hover:bg-white/30 text-white'
                              : 'bg-white hover:bg-sky-100 text-sky-700 shadow-xs'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div
                        className="text-sm sm:text-base font-bold leading-snug"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {turn.native}
                      </div>
                      {turn.phonetic.trim().length > 0 && (
                        <div
                          className={`text-[11px] font-mono ${
                            isYou ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          /{turn.phonetic}/
                        </div>
                      )}
                      <div className={`text-xs ${isYou ? 'text-white/95' : 'text-slate-700'}`}>
                        {turn.english}
                      </div>
                      <WordGlossChips
                        tokens={turn.wordBreakdown}
                        rtl={course.rtl}
                        variant={isYou ? 'emerald' : 'light'}
                        max={6}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => goToSlide(slideIndex - 1)}
                className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 min-h-[36px] cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => goToSlide(slideIndex + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[36px] shadow-sm cursor-pointer"
              >
                <span>
                  {currentSlide.pairIndex + 1 < currentSlide.totalPairs
                    ? 'Next Exchange'
                    : 'Final Check'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 7: CELEBRATION SUMMARY */}
        {currentSlide.kind === 'complete' && (
          <div className="w-full max-w-lg p-5 sm:p-6 rounded-3xl bg-white/95 backdrop-blur-md shadow-[0_18px_46px_rgba(16,185,129,0.14)] text-center space-y-3.5">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-md">
              <Award className="w-6 h-6" />
            </div>

            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((starNum) => (
                <Star
                  key={starNum}
                  className={`w-5 h-5 transition-transform ${
                    starNum <= earnedStars
                      ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                      : 'text-slate-200 fill-slate-100'
                  }`}
                />
              ))}
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-mono font-semibold text-emerald-700 uppercase tracking-widest">
                {lesson.lessonKind === 'capstone'
                  ? `${lesson.level} Capstone Cleared`
                  : lesson.lessonKind === 'checkpoint'
                  ? `Checkpoint ${lesson.unitNumber} Unlocked`
                  : lesson.lessonKind === 'revision'
                  ? `Chapter ${lesson.unitNumber} Revised`
                  : `Lesson ${lesson.lessonNumber} Mastered`}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {lesson.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {lesson.lessonKind === 'lesson'
                  ? `${lesson.teachItems.length} expressions saved to your Memory Vault.`
                  : lesson.lessonKind === 'revision'
                  ? `${lesson.teachItems.length} chapter words & phrases consolidated across ${lesson.exercises.length} recall tests.`
                  : `Mastery verified across ${lesson.exercises.length} tests and ${lesson.teachItems.length} core concepts.`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-gradient-to-r from-emerald-50/85 via-white to-amber-50/85">
              <div>
                <div className="text-[11px] text-slate-500">Checks Passed</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-700">
                  {totalTestCorrect} / {totalTestAnswered}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">XP Earned</div>
                <div className="text-xl font-bold font-mono tabular-nums text-amber-600">
                  +{sessionXP}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={onBackToRoad}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 min-h-[38px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Road Map</span>
              </button>

              {hasNextLesson ? (
                <button
                  type="button"
                  onClick={onOpenNextLesson}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold min-h-[38px] shadow-sm cursor-pointer"
                >
                  <span>Next Lesson</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToSlide(0)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold min-h-[38px] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Practice Again</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
