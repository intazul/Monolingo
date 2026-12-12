import React, {useMemo, useState} from 'react';
import {ArrowLeft, Brain, Check, RotateCcw, Volume2} from 'lucide-react';
import type {LanguageCourse} from '../types/curriculum';
import {playFeedbackTone, speakPhrase} from '../utils/audioSpeech';
import {
  getCourseMemoryItems,
  getCourseRetentionStats,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

interface MemoryReviewViewProps {
  course: LanguageCourse;
  memoryVault: Record<string, MemoryVaultEntry>;
  onReviewEntry: (entryId: string, remembered: boolean) => void;
  onAwardXP: (xp: number) => void;
  onBackToDashboard: () => void;
  onStartRoadMap: () => void;
}

export const MemoryReviewView: React.FC<MemoryReviewViewProps> = ({
  course,
  memoryVault,
  onReviewEntry,
  onAwardXP,
  onBackToDashboard,
  onStartRoadMap,
}) => {
  const items = useMemo(
    () => getCourseMemoryItems(memoryVault, course.id),
    [memoryVault, course.id]
  );
  const stats = useMemo(
    () => getCourseRetentionStats(memoryVault, course.id),
    [memoryVault, course.id]
  );

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const now = Date.now();

  const handleDecision = (entry: MemoryVaultEntry, remembered: boolean) => {
    onReviewEntry(entry.id, remembered);
    if (remembered) {
      onAwardXP(5);
      playFeedbackTone('success');
    } else {
      playFeedbackTone('retry');
    }
    setRevealedIds((prev) => ({...prev, [entry.id]: false}));
  };

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-slate-900"
      style={{
        backgroundImage:
          'radial-gradient(circle at 15% 15%, rgba(56,189,248,0.14), transparent 45%), radial-gradient(circle at 85% 25%, rgba(16,185,129,0.12), transparent 45%), linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
      }}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:bg-sky-50 text-xs font-semibold text-slate-700 transition-colors min-h-[36px] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <div>
              <div className="text-[11px] font-mono text-sky-700 font-semibold">
                {course.name} · Spaced Repetition Vault
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Memory Review
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-600">
            <span>{stats.learnedCount} saved</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 font-semibold">{stats.dueCount} due</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-emerald-700">{stats.retentionPct}% avg</span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-sky-50/90 via-white to-emerald-50/80 shadow-[0_14px_38px_rgba(15,23,42,0.06)] text-center space-y-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center mx-auto shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              Your Memory Vault is Ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Complete Stop 1 on the {course.name} road map and every taught phrase is scheduled here for spaced-repetition recall.
            </p>
            <button
              type="button"
              onClick={onStartRoadMap}
              className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer shadow-sm"
            >
              Open Road Map
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((entry) => {
              const isDue = entry.nextReviewAt <= now;
              const isRevealed = Boolean(revealedIds[entry.id]);

              return (
                <div
                  key={entry.id}
                  className={`p-4 sm:p-5 rounded-3xl transition-colors ${
                    isDue
                      ? 'bg-gradient-to-br from-white via-white to-amber-50/60 shadow-[0_10px_28px_rgba(245,158,11,0.12)]'
                      : 'bg-white/95 shadow-[0_6px_20px_rgba(15,23,42,0.05)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
                        <span>Stop {entry.lessonNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isDue ? 'font-bold text-amber-700' : 'text-emerald-700'}>
                          {isDue ? 'Due now' : 'Scheduled'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Strength {entry.strength}%</span>
                      </div>

                      <div
                        className="font-display text-lg sm:text-xl font-bold text-slate-900 pt-0.5"
                        dir={course.rtl ? 'rtl' : 'ltr'}
                      >
                        {entry.term}
                      </div>
                      <div className="text-[11px] font-mono text-sky-700">/{entry.phonetic}/</div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          speakPhrase(entry.term, {
                            lang: course.speechLang,
                            onStart: () => setSpeakingId(entry.id),
                            onEnd: () => setSpeakingId(null),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold cursor-pointer min-h-[34px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{speakingId === entry.id ? 'Speaking…' : 'Listen'}</span>
                      </button>

                      {!isRevealed && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({...prev, [entry.id]: true}))
                          }
                          className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold cursor-pointer min-h-[34px] shadow-xs"
                        >
                          Reveal
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Strength Bar */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
                      style={{width: `${entry.strength}%`}}
                    />
                  </div>

                  {isRevealed && (
                    <div className="mt-3 bg-gradient-to-br from-slate-50/90 to-emerald-50/50 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-bold text-emerald-700">
                          {entry.translation}
                        </div>
                        <div className="text-xs text-slate-700 mt-0.5">{entry.exampleNative}</div>
                        <div className="text-[11px] text-slate-500">{entry.exampleEnglish}</div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDecision(entry, false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer min-h-[34px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Practice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(entry, true)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold cursor-pointer min-h-[34px] shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Remembered (+5 XP)</span>
                        </button>
                      </div>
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
