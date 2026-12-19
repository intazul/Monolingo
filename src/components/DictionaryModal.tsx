import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type {DeepLesson, DeepTeachItem} from '../data/deepLessons';
import {TOTAL_CHAPTERS} from '../data/vocabTypes';
import type {CEFRLevel, LanguageCourse} from '../types/curriculum';
import {speakPhrase, stopSpeaking} from '../utils/audioSpeech';
import {
  makeMemoryEntryId,
  type MemoryItemSeed,
  type MemoryVaultEntry,
} from '../utils/srsMemory';

interface DictionaryEntry {
  id: string;
  item: DeepTeachItem;
  cefr: CEFRLevel;
  unitNumber: number;
  unitTitle: string;
  lessonNumber: number;
}

interface DictionaryModalProps {
  open: boolean;
  course: LanguageCourse;
  lessons: DeepLesson[];
  memoryVault: Record<string, MemoryVaultEntry>;
  onToggleBookmark: (item: MemoryItemSeed) => void;
  onJumpToLesson: (lessonNumber: number) => void;
  onClose: () => void;
}

const LEVELS: readonly ('ALL' | CEFRLevel)[] = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const DictionaryModal: React.FC<DictionaryModalProps> = ({
  open,
  course,
  lessons,
  memoryVault,
  onToggleBookmark,
  onJumpToLesson,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CEFRLevel>('ALL');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const timer = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 200);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    setVisibleLimit(60);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const entries = useMemo<DictionaryEntry[]>(() => {
    const map = new Map<string, DictionaryEntry>();
    for (const lesson of lessons) {
      if (lesson.lessonKind !== 'lesson') continue;
      for (const teachItem of lesson.teachItems) {
        const entryId = makeMemoryEntryId(course.id, teachItem.term);
        if (map.has(entryId)) continue;
        map.set(entryId, {
          id: entryId,
          item: teachItem,
          cefr: lesson.level,
          unitNumber: lesson.unitNumber,
          unitTitle: lesson.unitTitle,
          lessonNumber: lesson.lessonNumber,
        });
      }
    }
    return Array.from(map.values());
  }, [course.id, lessons]);

  const bookmarkedCount = useMemo(() => {
    let count = 0;
    for (const e of entries) {
      if (memoryVault[e.id]?.bookmarked) count += 1;
    }
    return count;
  }, [entries, memoryVault]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (levelFilter !== 'ALL' && entry.cefr !== levelFilter) return false;
      if (pinnedOnly && !memoryVault[entry.id]?.bookmarked) return false;
      if (!q) return true;
      const t = entry.item;
      return (
        t.term.toLowerCase().includes(q) ||
        t.phonetic.toLowerCase().includes(q) ||
        t.translation.toLowerCase().includes(q) ||
        entry.unitTitle.toLowerCase().includes(q) ||
        t.exampleNative.toLowerCase().includes(q) ||
        t.exampleEnglish.toLowerCase().includes(q) ||
        t.memoryTip.toLowerCase().includes(q)
      );
    });
  }, [entries, levelFilter, pinnedOnly, memoryVault, query]);

  if (!rendered) return null;

  const shown = filtered.slice(0, visibleLimit);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-3 sm:p-5 ${
        closing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${course.name} Offline Dictionary`}
    >
      <div
        className={`w-full max-w-4xl h-[86dvh] bg-[#F8FAFC] rounded-[28px] ring-1 ring-white/40 shadow-[0_32px_90px_-18px_rgba(15,23,42,0.45)] flex flex-col overflow-hidden ${
          closing ? 'animate-modal-out' : 'animate-modal-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 bg-white px-5 sm:px-6 pt-5 pb-4 shadow-[0_1px_0_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                  {course.name} Offline Lexicon
                </h2>
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  {entries.length} unique phrases · {TOTAL_CHAPTERS} chapters · {bookmarkedCount} pinned
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              className="group w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Close dictionary"
            >
              <X className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
            </button>
          </div>

          {/* Search input */}
          <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(60);
                }}
                placeholder={`Search ${course.name}, pronunciation, English, or chapter...`}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-100/90 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-900/15 transition-all"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPinnedOnly((v) => !v)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                pinnedOnly
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${pinnedOnly ? 'fill-current' : ''}`} />
              <span>Pinned ({bookmarkedCount})</span>
            </button>
          </div>

          {/* Level selector */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {LEVELS.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setLevelFilter(lvl);
                    setVisibleLimit(60);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Levels' : lvl}
                </button>
              );
            })}
            <span className="ml-auto text-xs font-semibold text-slate-400 whitespace-nowrap shrink-0 tabular-nums pl-2">
              {filtered.length} matches
            </span>
          </div>
        </div>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-2.5">
          {shown.length === 0 ? (
            <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center mb-3">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-800">No matching phrases found</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Try another keyword, clear the CEFR filter, or switch off Pinned Only.
              </p>
            </div>
          ) : (
            <>
              {shown.map((entry) => {
                const {item} = entry;
                const mem = memoryVault[entry.id];
                const isPinned = Boolean(mem?.bookmarked);
                const personalNote = mem?.personalNote?.trim();

                return (
                  <div
                    key={entry.id}
                    className="bg-white rounded-2xl p-3.5 sm:p-4 ring-1 ring-slate-900/[0.05] shadow-[0_4px_14px_-4px_rgba(15,23,42,0.05)] hover:shadow-[0_10px_28px_-10px_rgba(15,23,42,0.14)] transition-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <span
                          className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight"
                          dir={course.rtl ? 'rtl' : 'ltr'}
                        >
                          {item.term}
                        </span>
                        {item.phonetic && item.phonetic !== item.term && (
                          <span className="text-xs font-mono text-slate-400">
                            /{item.phonetic}/
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-emerald-700 mt-0.5">
                        {item.translation}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-400 flex-wrap">
                        <span className="text-slate-700 font-mono">{entry.cefr}</span>
                        <span>·</span>
                        <span>
                          Ch {entry.unitNumber}: {entry.unitTitle}
                        </span>
                        {item.memoryTip && (
                          <>
                            <span>·</span>
                            <span className="text-slate-500 truncate max-w-md">
                              {item.memoryTip}
                            </span>
                          </>
                        )}
                      </div>
                      {personalNote && (
                        <p className="mt-1.5 text-xs font-medium text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 shrink-0 text-amber-600" />
                          <span>{personalNote}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakPhrase(item.term, {lang: course.speechLang, phonetic: item.phonetic})}
                        className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                        title="Listen"
                        aria-label={`Listen to ${item.term}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          speakPhrase(item.term, {lang: course.speechLang, phonetic: item.phonetic, slow: true})
                        }
                        className="px-2.5 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold tabular-nums whitespace-nowrap transition-colors cursor-pointer"
                        title="Listen slowly"
                      >
                        0.7x
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleBookmark({
                            term: item.term,
                            phonetic: item.phonetic,
                            translation: item.translation,
                            partOfSpeech: item.partOfSpeech,
                            memoryTip: item.memoryTip,
                            wordBreakdown: item.wordBreakdown,
                            exampleNative: item.exampleNative,
                            exampleEnglish: item.exampleEnglish,
                            exampleBreakdown: item.exampleBreakdown,
                            lessonNumber: entry.lessonNumber,
                          })
                        }
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          isPinned
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-700'
                        }`}
                        title={isPinned ? 'Unpin from Memory Vault' : 'Pin to Memory Vault'}
                        aria-label={isPinned ? 'Unpin phrase' : 'Pin phrase'}
                      >
                        <Bookmark className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          stopSpeaking();
                          onClose();
                          onJumpToLesson(entry.lessonNumber);
                        }}
                        className="px-3 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap flex items-center gap-1 transition-colors cursor-pointer"
                        title={`Open Stop ${entry.lessonNumber}`}
                      >
                        <span>Stop {entry.lessonNumber}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filtered.length > visibleLimit && (
                <div className="pt-2 pb-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 80)}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-900 hover:text-white text-slate-800 text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    Load more ({filtered.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
