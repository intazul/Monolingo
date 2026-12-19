import React, {useEffect, useState} from 'react';
import {AlertTriangle, BookOpen, Volume2, X} from 'lucide-react';
import {getGrammarAtlas} from '../data/grammarAtlas';
import type {CEFRLevel, LanguageCourse} from '../types/curriculum';
import {speakPhrase, stopSpeaking} from '../utils/audioSpeech';

interface LessonGrammarDrawerProps {
  open: boolean;
  course: LanguageCourse;
  activeLevel: CEFRLevel;
  onClose: () => void;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const LessonGrammarDrawer: React.FC<LessonGrammarDrawerProps> = ({
  open,
  course,
  activeLevel,
  onClose,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(activeLevel);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    setSelectedLevel(activeLevel);
  }, [activeLevel, open]);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      stopSpeaking();
      setPlayingKey(null);
      setClosing(true);
      const t = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 210);
      return () => window.clearTimeout(t);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!rendered) return null;

  const atlas = getGrammarAtlas(course.id);
  const guide = atlas.levelGuides[selectedLevel] ?? atlas.levelGuides.A1;

  const playGuide = (text: string, phonetic: string, key: string, slow = false) => {
    speakPhrase(text, {
      lang: course.speechLang,
      phonetic,
      slow,
      onStart: () => setPlayingKey(key),
      onEnd: () => setPlayingKey(null),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${course.name} Grammar Guide`}
      onClick={onClose}
      className={`fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs ${
        closing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg bg-[#F7F9FC] h-full flex flex-col shadow-[0_24px_80px_rgba(15,23,42,0.28)] ${
          closing ? 'animate-drawer-out' : 'animate-drawer-in'
        }`}
      >
        <div className="shrink-0 bg-white px-5 pt-5 pb-4 ring-1 ring-slate-900/[0.06] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Integrated Grammar Atlas</span>
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 truncate">
              {course.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close grammar guide"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Active CEFR Pattern Spotlight */}
          <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-900/[0.06] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-slate-500">
                CEFR Pattern Blueprint
              </span>
              <span className="text-xs font-mono font-bold text-emerald-700">
                {selectedLevel}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1 p-1 rounded-2xl bg-slate-100">
              {LEVELS.map((lv) => {
                const active = lv === selectedLevel;
                return (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setSelectedLevel(lv)}
                    className={`py-1.5 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {lv}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-1 min-w-0">
              <h3 className="font-display text-xl font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]">
                {guide.title}
              </h3>
              <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 font-mono text-sm font-semibold text-sky-900 ring-1 ring-slate-900/[0.05] break-words [overflow-wrap:anywhere]">
                {guide.formula}
              </div>

              <div className="rounded-2xl bg-emerald-50/70 p-4 space-y-2 ring-1 ring-emerald-900/[0.06] min-w-0">
                <div
                  className="font-display text-xl font-bold text-slate-950 leading-snug break-words [overflow-wrap:anywhere]"
                  dir={course.rtl ? 'rtl' : 'ltr'}
                >
                  {guide.example}
                </div>
                <div className="text-sm font-mono text-sky-800 break-words [overflow-wrap:anywhere]">/{guide.phonetic}/</div>
                <div className="text-sm font-medium text-emerald-900 break-words [overflow-wrap:anywhere]">{guide.english}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => playGuide(guide.example, guide.phonetic, `g-${selectedLevel}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-950 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{playingKey === `g-${selectedLevel}` ? 'Playing…' : 'Listen Offline'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playGuide(guide.example, guide.phonetic, `g-s-${selectedLevel}`, true)
                    }
                    className="px-3.5 py-2 rounded-full bg-white hover:bg-emerald-100 text-slate-800 text-xs font-semibold ring-1 ring-slate-900/[0.08] cursor-pointer min-h-[38px]"
                  >
                    0.7x Slow
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 break-words [overflow-wrap:anywhere]">{guide.note}</p>
            </div>
          </section>

          {/* Complete Language Architecture Reference */}
          <section className="space-y-3">
            <h3 className="text-xs font-mono font-semibold text-slate-500 px-1">
              Whole-Language Grammar System
            </h3>
            <div className="space-y-2.5">
              {[
                {label: 'Word Order', value: atlas.wordOrder},
                {label: 'Script & Rhythm', value: atlas.scriptNote},
                {label: 'Nouns & Agreement', value: atlas.nounSystem},
                {label: 'Verbs & Tense', value: atlas.verbSystem},
                {label: 'Politeness & Register', value: atlas.politeness},
                {label: 'Negation & Questions', value: atlas.negationQuestions},
                {label: 'Essential Connectors', value: atlas.connectors},
              ].map((row) => (
                <div
                  key={row.label}
                  className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] space-y-1 min-w-0"
                >
                  <div className="text-xs font-mono font-bold text-slate-500">{row.label}</div>
                  <div className="text-sm leading-relaxed text-slate-800 break-words [overflow-wrap:anywhere]">{row.value}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Key Pitfall */}
          <section className="p-4 rounded-2xl bg-amber-50 ring-1 ring-amber-900/[0.08] flex items-start gap-3 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-mono font-bold text-amber-900">Watch Out For</div>
              <p className="text-sm leading-relaxed text-amber-950 break-words [overflow-wrap:anywhere]">{atlas.pitfall}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
