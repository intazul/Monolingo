import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Brain,
  Check,
  ChevronDown,
  Compass,
  Flag,
  Grid,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {CEFR_LEVELS} from '../data/courses';
import type {DeepLesson} from '../data/deepLessons';
import type {CEFRLevel, LanguageCourse} from '../types/curriculum';
import type {MemoryVaultEntry} from '../utils/srsMemory';

interface RoadMapViewProps {
  course: LanguageCourse;
  lessons: DeepLesson[];
  completedLessonIds: string[];
  blendCompletedIds?: string[];
  lessonStars: Record<string, number>;
  completedSideQuests: string[];
  memoryVault: Record<string, MemoryVaultEntry>;
  justUnlockedLesson: number | null;
  freeExploreMode: boolean;
  onClearUnlockSweep: () => void;
  onCompleteSideQuest: (sideQuestId: string, xpGain: number) => void;
  onOpenMemoryReview: () => void;
  onOpenLesson: (lesson: DeepLesson) => void;
  onBackToDashboard: () => void;
}

const LEVEL_SCENERY: Record<
  CEFRLevel,
  {
    name: string;
    badgeBg: string;
    unitGradient: string;
    ringStroke: string;
    textAccent: string;
    sceneryWash: string;
  }
> = {
  A1: {
    name: 'Morning Café Dawn',
    badgeBg: 'bg-gradient-to-br from-amber-500 to-amber-600',
    unitGradient: 'bg-gradient-to-br from-amber-50/90 via-white to-emerald-50/70',
    ringStroke: '#D97706',
    textAccent: 'text-amber-700',
    sceneryWash: 'radial-gradient(circle at 20% 20%, rgba(251,191,36,0.12), transparent 60%)',
  },
  A2: {
    name: 'Sunlit Station Plaza',
    badgeBg: 'bg-gradient-to-br from-sky-500 to-blue-600',
    unitGradient: 'bg-gradient-to-br from-sky-50/90 via-white to-amber-50/65',
    ringStroke: '#0284C7',
    textAccent: 'text-sky-700',
    sceneryWash: 'radial-gradient(circle at 80% 30%, rgba(14,165,233,0.11), transparent 60%)',
  },
  B1: {
    name: 'Golden Harvest Market',
    badgeBg: 'bg-gradient-to-br from-teal-500 to-emerald-600',
    unitGradient: 'bg-gradient-to-br from-emerald-50/85 via-white to-amber-50/75',
    ringStroke: '#059669',
    textAccent: 'text-emerald-700',
    sceneryWash: 'radial-gradient(circle at 18% 40%, rgba(16,185,129,0.11), transparent 60%)',
  },
  B2: {
    name: 'Afternoon Design Studio',
    badgeBg: 'bg-gradient-to-br from-orange-500 to-amber-600',
    unitGradient: 'bg-gradient-to-br from-orange-50/80 via-white to-amber-50/70',
    ringStroke: '#EA580C',
    textAccent: 'text-orange-700',
    sceneryWash: 'radial-gradient(circle at 82% 45%, rgba(249,115,22,0.10), transparent 60%)',
  },
  C1: {
    name: 'Twilight Terrace Discourse',
    badgeBg: 'bg-gradient-to-br from-rose-500 to-pink-600',
    unitGradient: 'bg-gradient-to-br from-rose-50/85 via-white to-amber-50/70',
    ringStroke: '#E11D48',
    textAccent: 'text-rose-700',
    sceneryWash: 'radial-gradient(circle at 22% 55%, rgba(225,29,72,0.09), transparent 60%)',
  },
  C2: {
    name: 'Starlight Conservatory',
    badgeBg: 'bg-gradient-to-br from-indigo-500 to-violet-600',
    unitGradient: 'bg-gradient-to-br from-indigo-50/85 via-white to-amber-50/75',
    ringStroke: '#4F46E5',
    textAccent: 'text-indigo-700',
    sceneryWash: 'radial-gradient(circle at 75% 50%, rgba(79,70,229,0.10), transparent 60%)',
  },
};

export const RoadMapView: React.FC<RoadMapViewProps> = ({
  course,
  lessons,
  completedLessonIds,
  blendCompletedIds = [],
  lessonStars,
  completedSideQuests,
  memoryVault,
  justUnlockedLesson,
  freeExploreMode,
  onClearUnlockSweep,
  onCompleteSideQuest,
  onOpenMemoryReview,
  onOpenLesson,
  onBackToDashboard,
}) => {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'incomplete' | 'blend'>('all');
  const [showChapterGrid, setShowChapterGrid] = useState(false);
  const [collapsedUnits, setCollapsedUnits] = useState<Record<number, boolean>>({});

  const currentStopRef = useRef<HTMLDivElement | null>(null);
  const unitRefs = useRef<Record<number, HTMLElement | null>>({});

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const blendSet = useMemo(() => new Set(blendCompletedIds), [blendCompletedIds]);
  const sideQuestSet = useMemo(() => new Set(completedSideQuests), [completedSideQuests]);

  const unlockedLessonNumber = useMemo(() => {
    let highest = 0;
    for (const l of lessons) {
      if (completedSet.has(l.id) && l.lessonNumber > highest) {
        highest = l.lessonNumber;
      }
    }
    return Math.min(lessons.length, highest + 1);
  }, [lessons, completedSet]);

  const currentLesson = useMemo(
    () => lessons.find((l) => l.lessonNumber === unlockedLessonNumber) ?? lessons[0],
    [lessons, unlockedLessonNumber]
  );

  // Clear Path Unlock Celebration Sweep automatically after animation settles
  useEffect(() => {
    if (justUnlockedLesson === null) return;
    const timer = window.setTimeout(() => onClearUnlockSweep(), 2400);
    return () => window.clearTimeout(timer);
  }, [justUnlockedLesson, onClearUnlockSweep]);

  // Escape dismisses locked notice or returns smoothly to Dashboard
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        target.blur();
        return;
      }
      e.preventDefault();
      if (lockedNotice) {
        setLockedNotice(null);
      } else {
        onBackToDashboard();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [lockedNotice, onBackToDashboard]);

  // Memory Weak-Spot Pin index: lessonNumber -> count of weak/due items
  const memoryWeakSpotsByLesson = useMemo(() => {
    const now = Date.now();
    const counts: Record<number, number> = {};
    for (const entry of Object.values(memoryVault)) {
      if (entry.courseId !== course.id) continue;
      if (entry.nextReviewAt <= now || entry.strength <= 60) {
        counts[entry.lessonNumber] = (counts[entry.lessonNumber] ?? 0) + 1;
      }
    }
    return counts;
  }, [memoryVault, course.id]);

  // Group lessons by unit
  const units = useMemo(() => {
    const grouped: {
      unitNumber: number;
      unitTitle: string;
      level: CEFRLevel;
      scene: DeepLesson['animeScene'];
      items: DeepLesson[];
    }[] = [];

    for (const lesson of lessons) {
      const last = grouped[grouped.length - 1];
      if (!last || last.unitNumber !== lesson.unitNumber) {
        grouped.push({
          unitNumber: lesson.unitNumber,
          unitTitle: lesson.unitTitle,
          level: lesson.level,
          scene: lesson.animeScene,
          items: [lesson],
        });
      } else {
        last.items.push(lesson);
      }
    }
    return grouped;
  }, [lessons]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredUnits = useMemo(() => {
    return units
      .map((u) => {
        const unitMatches =
          !normalizedQuery ||
          u.unitTitle.toLowerCase().includes(normalizedQuery) ||
          u.level.toLowerCase().includes(normalizedQuery);
        let matchingItems = unitMatches
          ? u.items
          : u.items.filter(
              (l) =>
                l.title.toLowerCase().includes(normalizedQuery) ||
                l.focusSkill.toLowerCase().includes(normalizedQuery) ||
                l.summary.toLowerCase().includes(normalizedQuery) ||
                l.teachItems.some(
                  (it) =>
                    it.term.toLowerCase().includes(normalizedQuery) ||
                    it.translation.toLowerCase().includes(normalizedQuery)
                )
            );
        if (statusFilter === 'incomplete') {
          matchingItems = matchingItems.filter((l) => !completedSet.has(l.id));
        } else if (statusFilter === 'blend') {
          matchingItems = matchingItems.filter((l) => blendSet.has(l.id));
        }
        return {...u, items: matchingItems};
      })
      .filter((u) => u.items.length > 0);
  }, [units, normalizedQuery, statusFilter, completedSet, blendSet]);

  const blendCompletedCourseCount = useMemo(
    () => lessons.filter((l) => blendSet.has(l.id)).length,
    [lessons, blendSet]
  );

  // Summary metrics for Trophy Showcase
  const completedCount = useMemo(
    () => lessons.filter((l) => completedSet.has(l.id)).length,
    [lessons, completedSet]
  );

  const totalCheckpoints = useMemo(
    () =>
      lessons.filter(
        (l) => l.lessonKind === 'checkpoint' || l.lessonKind === 'capstone'
      ).length,
    [lessons]
  );

  const completedCheckpointsCount = useMemo(
    () =>
      lessons.filter(
        (l) =>
          (l.lessonKind === 'checkpoint' || l.lessonKind === 'capstone') &&
          completedSet.has(l.id)
      ).length,
    [lessons, completedSet]
  );

  const totalStarsEarned = useMemo(() => {
    let sum = 0;
    for (const l of lessons) {
      if (completedSet.has(l.id)) {
        sum += lessonStars[l.id] ?? 3;
      }
    }
    return sum;
  }, [lessons, completedSet, lessonStars]);

  const handleNodeClick = (lesson: DeepLesson, isLocked: boolean) => {
    if (isLocked) {
      const previewTerms = lesson.teachItems
        .map((it) => `${it.term} (${it.translation})`)
        .join(' · ');
      setLockedNotice(
        `Stop ${lesson.lessonNumber} ("${lesson.title}") teaches ${previewTerms}. Complete Stop ${unlockedLessonNumber} to extend your golden thread.`
      );
      return;
    }
    setLockedNotice(null);
    onOpenLesson(lesson);
  };


  const handleJumpToLevel = (level: CEFRLevel) => {
    setSearchQuery('');
    setStatusFilter('all');
    const firstUnit = units.find((u) => u.level === level);
    if (!firstUnit) return;
    setCollapsedUnits((prev) => ({...prev, [firstUnit.unitNumber]: false}));
    window.setTimeout(() => {
      unitRefs.current[firstUnit.unitNumber]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleJumpToChapter = (unitNumber: number) => {
    setSearchQuery('');
    setStatusFilter('all');
    setShowChapterGrid(false);
    setCollapsedUnits((prev) => ({...prev, [unitNumber]: false}));
    window.setTimeout(() => {
      unitRefs.current[unitNumber]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleCollapseCompletedUnits = () => {
    const next: Record<number, boolean> = {...collapsedUnits};
    for (const u of units) {
      const allDone = u.items.every((l) => completedSet.has(l.id));
      if (allDone) {
        next[u.unitNumber] = true;
      }
    }
    setCollapsedUnits(next);
  };


  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FAF8F3] text-slate-900">
      {/* Ambient Sunlit Golden-Hour Canvas Wash */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 6%, rgba(251,191,36,0.16), transparent 46%), radial-gradient(circle at 15% 45%, rgba(16,185,129,0.08), transparent 48%), radial-gradient(circle at 85% 75%, rgba(56,189,248,0.08), transparent 48%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5 pb-24">
        {/* Top Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToDashboard}
              title="Back to Dashboard (Esc)"
              className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 ring-1 ring-slate-900/[0.06] shadow-[0_6px_16px_rgba(120,86,20,0.06)] hover:bg-amber-50 text-xs font-semibold text-slate-700 min-h-[36px] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>Dashboard</span>
            </button>

            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-bold tracking-tight text-slate-900">
                Golden Thread Road
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {completedCount > 0 && (
              <button
                type="button"
                onClick={handleCollapseCompletedUnits}
                className="px-3 py-1.5 rounded-full bg-white/95 hover:bg-white ring-1 ring-slate-900/[0.06] shadow-[0_4px_12px_rgba(15,23,42,0.05)] text-[11px] font-semibold text-slate-700 min-h-[36px] cursor-pointer"
              >
                Fold Completed
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                currentStopRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'})
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-[0_6px_18px_rgba(217,119,6,0.25)] text-xs font-semibold transition-all min-h-[36px] shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Stop {unlockedLessonNumber}</span>
            </button>
          </div>
        </div>

        {/* Checkpoint & CEFR Trophy Showcase Strip */}
        <section
          aria-label="Checkpoint trophy showcase"
          className="p-3.5 sm:p-4 rounded-[28px] bg-white/92 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_14px_38px_-10px_rgba(120,86,20,0.09)] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Award className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Checkpoint & Level Trophy Showcase</span>
            </div>
            <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {totalStarsEarned} Stars
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {completedCheckpointsCount}/{totalCheckpoints} Gates
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CEFR_LEVELS.map((tier) => {
              const tierLessons = lessons.filter((l) => l.level === tier.level);
              const tierDone = tierLessons.filter((l) => completedSet.has(l.id)).length;
              const capstone = tierLessons[tierLessons.length - 1];
              const capstoneCleared = capstone ? completedSet.has(capstone.id) : false;
              const pct = Math.round((tierDone / Math.max(1, tierLessons.length)) * 100);
              const scenery = LEVEL_SCENERY[tier.level];

              return (
                <button
                  key={tier.level}
                  type="button"
                  onClick={() => handleJumpToLevel(tier.level)}
                  className={`px-2.5 py-2 rounded-2xl text-left transition-all cursor-pointer ${
                    capstoneCleared
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_6px_18px_rgba(217,119,6,0.25)]'
                      : `${scenery.unitGradient} hover:brightness-98 text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)]`
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono text-xs font-bold ${
                        capstoneCleared ? 'text-white' : scenery.textAccent
                      }`}
                    >
                      {tier.level}
                    </span>
                    {capstoneCleared ? (
                      <Award className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <span className="text-[10px] font-mono tabular-nums text-slate-500">
                        {pct}%
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] font-medium truncate mt-0.5 ${
                      capstoneCleared ? 'text-amber-50' : 'text-slate-600'
                    }`}
                  >
                    {tier.tier}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search / Topic Finder & CEFR Quick Jump Bar */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lessons or phrases..."
              aria-label="Search road map lessons or phrases"
              className="w-full pl-9 pr-9 py-2.5 rounded-full bg-white/95 ring-1 ring-slate-900/[0.06] shadow-[0_6px_20px_rgba(120,86,20,0.06)] text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 gap-1 shrink-0 bg-white/92 backdrop-blur-xl p-1 rounded-full ring-1 ring-slate-900/[0.06] shadow-[0_6px_18px_rgba(120,86,20,0.05)]">
            {CEFR_LEVELS.map((tier) => (
              <button
                key={tier.level}
                type="button"
                onClick={() => handleJumpToLevel(tier.level)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                  currentLesson.level === tier.level
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-amber-50 hover:text-amber-800'
                }`}
              >
                {tier.level}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter Chips & 72-Chapter Overview Grid Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                {id: 'all', label: 'All'},
                {id: 'incomplete', label: 'Not Done'},
                {id: 'blend', label: `Blend (${blendCompletedCourseCount})`},
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-white/90 text-slate-600 hover:text-slate-950 ring-1 ring-slate-900/[0.06]'
                  }`}
                >
                  {chip.id === 'blend' && <Layers className="w-3 h-3 shrink-0" />}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowChapterGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
              showChapterGrid
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white/90 text-slate-700 hover:bg-white ring-1 ring-slate-900/[0.06]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>{showChapterGrid ? 'Hide Chapter Grid' : `${units.length}-Chapter Grid`}</span>
          </button>
        </div>

        {/* Compact Chapter Mastery Overview Grid */}
        {showChapterGrid && (
          <section
            aria-label="Chapter mastery overview grid"
            className="p-4 rounded-[28px] bg-white/95 backdrop-blur-xl ring-1 ring-slate-900/[0.05] shadow-[0_14px_38px_-10px_rgba(120,86,20,0.09)] space-y-3 animate-panel-reveal"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-900">
                All {units.length} Chapters · Jump to any chapter
              </span>
              <div className="flex items-center gap-3 font-mono text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Done
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  In Progress
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-200" />
                  Open
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-12 gap-1.5">
              {units.map((u) => {
                const done = u.items.filter((l) => completedSet.has(l.id)).length;
                const allDone = done === u.items.length && u.items.length > 0;
                const inProg = done > 0 && !allDone;
                const anyBlend = u.items.some((l) => blendSet.has(l.id));
                const chStars = u.items.reduce(
                  (acc, l) => acc + (completedSet.has(l.id) ? lessonStars[l.id] ?? 3 : 0),
                  0
                );
                return (
                  <button
                    key={u.unitNumber}
                    type="button"
                    onClick={() => handleJumpToChapter(u.unitNumber)}
                    title={`Ch ${u.unitNumber}: ${u.unitTitle} (${done}/${u.items.length}${anyBlend ? ' · Blend' : ''})`}
                    className={`relative rounded-xl py-2 px-1 flex flex-col items-center justify-center transition-all cursor-pointer hover:scale-105 ring-1 ${
                      allDone
                        ? 'bg-emerald-500 text-white ring-emerald-600/30 shadow-xs'
                        : inProg
                        ? 'bg-amber-50 text-amber-900 ring-amber-300/70'
                        : 'bg-slate-50/90 text-slate-600 ring-slate-900/[0.05] hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-[11px] font-mono font-bold tabular-nums leading-none">
                      {u.unitNumber}
                    </span>
                    <span
                      className={`text-[9px] font-mono mt-1 leading-none tabular-nums ${
                        allDone ? 'text-emerald-50' : inProg ? 'text-amber-700' : 'text-slate-400'
                      }`}
                    >
                      {allDone ? `★${chStars}` : `${done}/${u.items.length}`}
                    </span>
                    {anyBlend && (
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full absolute top-1 right-1 ${
                          allDone ? 'bg-white' : 'bg-sky-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Locked Explanation Banner */}
        {lockedNotice && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-amber-50/95 shadow-[0_8px_24px_rgba(217,119,6,0.14)] text-xs sm:text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-panel-reveal"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{lockedNotice}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
              {currentLesson && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(currentLesson)}
                  className="px-3.5 py-1.5 rounded-full bg-amber-600 text-white text-xs font-semibold cursor-pointer hover:bg-amber-700"
                >
                  Open Stop {currentLesson.lessonNumber}
                </button>
              )}
              <button
                type="button"
                onClick={() => setLockedNotice(null)}
                className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {filteredUnits.length === 0 && (
          <div className="p-10 rounded-3xl bg-white/90 text-center space-y-3 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
            <p className="text-sm font-semibold text-slate-700">
              {statusFilter === 'blend'
                ? 'No stops completed in Blend Mode for this language yet.'
                : statusFilter === 'incomplete' && !searchQuery
                ? 'Every stop on this path is completed!'
                : `No lessons or phrases matched “${searchQuery}”.`}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-full bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Show All {lessons.length} Stops
            </button>
          </div>
        )}

        {/* Single Vertical Golden Thread Timeline */}
        <div className="space-y-6">
          {filteredUnits.map((unit) => {
            const scenery = LEVEL_SCENERY[unit.level];
            const unitDoneCount = unit.items.filter((l) => completedSet.has(l.id)).length;
            const unitPct = Math.round((unitDoneCount / Math.max(1, unit.items.length)) * 100);
            const isCollapsed = !normalizedQuery && Boolean(collapsedUnits[unit.unitNumber]);

            // Mini Unit Progress Ring Math
            const r = 18;
            const c = 2 * Math.PI * r;
            const dashOffset = c * (1 - unitDoneCount / Math.max(1, unit.items.length));

            const checkpointLesson = unit.items[unit.items.length - 1];
            const checkpointDone = checkpointLesson ? completedSet.has(checkpointLesson.id) : false;
            const sideQuestId = `${course.id}:SQ${unit.unitNumber}`;
            const sideQuestDone = sideQuestSet.has(sideQuestId);
            const sideQuestPhrase = checkpointLesson?.teachItems[0];

            return (
              <section
                key={unit.unitNumber}
                ref={(el) => {
                  unitRefs.current[unit.unitNumber] = el;
                }}
                style={{backgroundImage: scenery.sceneryWash}}
                className="rounded-[32px] p-2 sm:p-4 transition-colors"
              >
                {/* Collapsible Unit Chapter Banner with Mini Progress Ring */}
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedUnits((prev) => ({
                      ...prev,
                      [unit.unitNumber]: !prev[unit.unitNumber],
                    }))
                  }
                  className={`w-full text-left p-4 sm:p-5 rounded-[28px] ${scenery.unitGradient} ring-1 ring-slate-900/[0.05] shadow-[0_14px_34px_-10px_rgba(120,86,20,0.08)] flex items-center justify-between gap-4 cursor-pointer transition-transform hover:scale-[1.005]`}
                >
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    {/* Unit Mini Circular Progress Ring */}
                    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90" aria-hidden="true">
                        <circle
                          cx="22"
                          cy="22"
                          r={r}
                          fill="none"
                          stroke="#E2E8F0"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r={r}
                          fill="none"
                          stroke={scenery.ringStroke}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={c}
                          strokeDashoffset={dashOffset}
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute font-mono text-[11px] font-bold text-slate-900 tabular-nums">
                        {unitDoneCount}/{unit.items.length}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
                        <span className={`font-bold ${scenery.textAccent}`}>{unit.level}</span>
                        <span aria-hidden="true">·</span>
                        <span>{scenery.name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{unitPct}%</span>
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate mt-0.5">
                        {unit.unitTitle}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="w-9 h-9 rounded-full bg-white/90 shadow-xs flex items-center justify-center text-slate-600">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-250 ${
                          isCollapsed ? '' : 'rotate-180'
                        }`}
                      />
                    </span>
                  </div>
                </button>

                {/* Expanded Vertical Golden Thread Stops */}
                {!isCollapsed && (
                  <div className="mt-2 space-y-0 animate-panel-reveal">
                    {unit.items.map((lesson, idx) => {
                      const isCompleted = completedSet.has(lesson.id);
                      const isCurrent = lesson.lessonNumber === unlockedLessonNumber;
                      const isLocked = !freeExploreMode && lesson.lessonNumber > unlockedLessonNumber;
                      const isRevision = lesson.lessonKind === 'revision';
                      const isCheckpoint = lesson.lessonKind === 'checkpoint';
                      const isCapstone = lesson.lessonKind === 'capstone';
                      const isExam = isCheckpoint || isCapstone;
                      const hasNext = idx + 1 < unit.items.length;
                      const cardOnRight = idx % 2 === 0;

                      const stars = isCompleted ? lessonStars[lesson.id] ?? 3 : 0;
                      const weakCount = memoryWeakSpotsByLesson[lesson.lessonNumber] ?? 0;
                      const showUnlockSweep = justUnlockedLesson === lesson.lessonNumber;
                      const totalTests =
                        isExam || isRevision
                          ? lesson.exercises.length
                          : lesson.teachItems.length + lesson.exercises.length;
                      const previewList = isRevision
                        ? [
                            lesson.teachItems[0],
                            lesson.teachItems[4],
                            lesson.teachItems[8],
                            lesson.teachItems[12],
                          ].filter(Boolean)
                        : lesson.teachItems.slice(0, 4);

                      const renderStopCard = (onRightSide: boolean) => (
                        <div
                          onClick={() => handleNodeClick(lesson, isLocked)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleNodeClick(lesson, isLocked);
                            }
                          }}
                          className={`w-full max-w-md text-left p-4 sm:p-5 rounded-[28px] transition-all duration-200 relative cursor-pointer ring-1 ${
                            isCurrent
                              ? 'bg-white ring-amber-400/50 shadow-[0_20px_48px_-10px_rgba(245,158,11,0.22)] hover:scale-[1.01]'
                              : isLocked
                              ? isRevision
                                ? 'bg-sky-50/75 ring-sky-200/50 shadow-[0_6px_22px_rgba(14,165,233,0.06)] hover:bg-white/95'
                                : 'bg-white/80 ring-slate-900/[0.04] shadow-[0_6px_22px_rgba(120,86,20,0.04)] hover:bg-white/95'
                              : isExam
                              ? 'bg-gradient-to-br from-amber-50/95 to-white ring-amber-300/40 shadow-[0_12px_30px_rgba(217,119,6,0.12)] hover:shadow-md'
                              : isRevision
                              ? 'bg-gradient-to-br from-sky-50/95 via-white to-indigo-50/70 ring-sky-200/50 shadow-[0_12px_30px_rgba(14,165,233,0.11)] hover:shadow-md'
                              : 'bg-white ring-slate-900/[0.05] shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-md'
                          }`}
                        >
                          {/* Glowing Wash on Active Stop */}
                          {isCurrent && (
                            <div
                              className="pointer-events-none absolute inset-0 rounded-3xl"
                              style={{
                                background: isRevision
                                  ? 'linear-gradient(135deg, rgba(56,189,248,0.16) 0%, rgba(255,255,255,0) 65%)'
                                  : 'linear-gradient(135deg, rgba(251,191,36,0.16) 0%, rgba(255,255,255,0) 65%)',
                              }}
                              aria-hidden="true"
                            />
                          )}

                          <div className="relative z-10 space-y-2.5">
                            {/* Top Metadata & Mastery Stars */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                              <div className="flex items-center gap-1.5 text-slate-600">
                                {isCapstone ? (
                                  <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                ) : isCheckpoint ? (
                                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                ) : isRevision ? (
                                  <RotateCcw className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                ) : null}
                                <span className="font-bold text-slate-800">
                                  {isCapstone
                                    ? `${lesson.level} Graduation`
                                    : isCheckpoint
                                    ? `Checkpoint ${lesson.unitNumber}`
                                    : isRevision
                                    ? `Revision ${lesson.unitNumber}`
                                    : `Lesson ${lesson.lessonNumber}`}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    isCompleted
                                      ? 'text-emerald-700 font-bold'
                                      : isCurrent
                                      ? isRevision
                                        ? 'text-sky-700 font-bold inline-flex items-center gap-1'
                                        : 'text-amber-700 font-bold inline-flex items-center gap-1'
                                      : 'text-slate-400 inline-flex items-center gap-1'
                                  }
                                >
                                  {isCurrent && <Sparkles className="w-3 h-3" />}
                                  {isLocked && <Lock className="w-3 h-3" />}
                                  {isCompleted ? 'Done' : isCurrent ? 'Glowing Active' : 'Locked'}
                                </span>
                                {blendSet.has(lesson.id) && (
                                  <span
                                    title="Completed together in Blend Mode"
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 text-[9px] font-bold"
                                  >
                                    <Layers className="w-2.5 h-2.5" />
                                    Blend
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {isCompleted && stars > 0 && (
                                  <span
                                    className="inline-flex items-center gap-0.5"
                                    aria-label={`${stars} of 3 mastery stars`}
                                  >
                                    {[1, 2, 3].map((s) => (
                                      <Star
                                        key={s}
                                        className={`w-3 h-3 ${
                                          s <= stars
                                            ? 'text-amber-500 fill-amber-400'
                                            : 'text-slate-200 fill-slate-100'
                                        }`}
                                      />
                                    ))}
                                  </span>
                                )}
                                <span className="text-slate-500 font-semibold">
                                  {totalTests} Tests
                                </span>
                              </div>
                            </div>

                            {/* Title & Summary */}
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                {lesson.title}
                              </h3>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {lesson.focusSkill} · {lesson.summary}
                              </p>
                            </div>

                            {/* Exact Taught Concepts Preview (Visible Even When Locked) */}
                            <div
                              className={`rounded-2xl px-3 py-2.5 space-y-1 ${
                                isRevision
                                  ? 'bg-sky-50/85'
                                  : isLocked
                                  ? 'bg-[#F5F2EA]'
                                  : 'bg-slate-50/90'
                              }`}
                            >
                              <div
                                className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${
                                  isRevision ? 'text-sky-700' : 'text-slate-500'
                                }`}
                              >
                                {isExam
                                  ? 'Checkpoint Exam Covers'
                                  : isRevision
                                  ? '16 Words & Phrases Reviewed'
                                  : 'Taught at This Stop'}
                              </div>
                              {previewList.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-baseline justify-between gap-2 text-xs leading-snug"
                                >
                                  <span
                                    className={`font-semibold truncate ${
                                      isLocked ? 'text-slate-700' : 'text-slate-900'
                                    }`}
                                    dir={course.rtl ? 'rtl' : 'ltr'}
                                  >
                                    {item.term}
                                  </span>
                                  <span className="text-slate-500 truncate text-right shrink-0 max-w-[52%]">
                                    {item.translation}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Memory Weak-Spot Pin Marker */}
                            {isCompleted && weakCount > 0 && (
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenMemoryReview();
                                  }}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
                                >
                                  <Brain className="w-3.5 h-3.5" />
                                  <span>
                                    {weakCount} {weakCount === 1 ? 'phrase' : 'phrases'} due for
                                    Memory Review
                                  </span>
                                </button>
                              </div>
                            )}

                            {/* Glowing Active Prompt */}
                            {isCurrent && (
                              <div
                                className={`pt-0.5 flex items-center ${
                                  onRightSide ? 'justify-start' : 'justify-end md:justify-start'
                                }`}
                              >
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                                    isRevision ? 'text-sky-700' : 'text-amber-700'
                                  }`}
                                >
                                  <span>
                                    {isExam
                                      ? 'Start Checkpoint Exam'
                                      : isRevision
                                      ? 'Start Chapter Revision'
                                      : 'Start Glowing Lesson'}
                                  </span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );

                      return (
                        <div
                          key={lesson.id}
                          ref={isCurrent ? currentStopRef : undefined}
                          className="grid grid-cols-[56px_1fr] md:grid-cols-[1fr_76px_1fr] items-stretch gap-2.5 md:gap-4"
                        >
                          {/* Left Card Column (Desktop Alternating) */}
                          <div className="hidden md:flex items-center justify-end py-2.5 min-w-0 relative">
                            {!cardOnRight && (
                              <>
                                {renderStopCard(false)}
                                <span
                                  className={`w-4 h-[2px] shrink-0 ${
                                    isCompleted || isCurrent ? 'bg-amber-400' : 'bg-amber-200/60'
                                  }`}
                                  aria-hidden="true"
                                />
                              </>
                            )}
                          </div>

                          {/* Center Single Vertical Golden Thread Spine */}
                          <div className="relative flex flex-col items-center justify-center min-h-[118px]">
                            {/* Upper Thread Segment */}
                            <div className="relative flex-1 w-full flex justify-center overflow-hidden">
                              {idx > 0 && (
                                <>
                                  <div
                                    className={`w-[3px] h-full rounded-full ${
                                      isCompleted || isCurrent
                                        ? 'bg-gradient-to-b from-amber-300 via-amber-500 to-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.55)]'
                                        : 'bg-[#E5DEC9]'
                                    }`}
                                  />
                                  {showUnlockSweep && (
                                    <div className="absolute inset-x-0 top-0 h-14 flex justify-center pointer-events-none">
                                      <span className="w-2 h-12 rounded-full bg-gradient-to-b from-transparent via-amber-300 to-amber-500 blur-[2px] animate-golden-sweep" />
                                    </div>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Center Waypoint Jewel Directly on the Golden Thread */}
                            <div className="relative shrink-0 my-1 flex items-center justify-center">
                              {isCurrent && (
                                <span
                                  className="absolute w-20 h-20 rounded-full bg-amber-400/40 blur-md pointer-events-none animate-glow-beacon"
                                  aria-hidden="true"
                                />
                              )}

                              <button
                                type="button"
                                onClick={() => handleNodeClick(lesson, isLocked)}
                                aria-label={`${
                                  isExam
                                    ? 'Checkpoint'
                                    : isRevision
                                    ? `Revision ${lesson.unitNumber}`
                                    : `Lesson ${lesson.lessonNumber}`
                                }: ${lesson.title}${isLocked ? ' (Locked)' : ''}`}
                                className={`relative z-10 flex items-center justify-center transition-transform ${
                                  isCapstone
                                    ? 'w-14 h-14 rounded-2xl rotate-45'
                                    : isCheckpoint || isRevision
                                    ? 'w-13 h-13 rounded-2xl'
                                    : 'w-12 h-12 rounded-full'
                                } ${
                                  isCompleted
                                    ? isRevision
                                      ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-[0_6px_18px_rgba(14,165,233,0.32)] cursor-pointer hover:scale-105'
                                      : 'bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-[0_6px_18px_rgba(217,119,6,0.35)] cursor-pointer hover:scale-105'
                                    : isCurrent
                                    ? isRevision
                                      ? 'bg-gradient-to-br from-sky-400 via-sky-500 to-indigo-500 text-white animate-golden-pulse cursor-pointer hover:scale-110'
                                      : 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-white animate-golden-pulse cursor-pointer hover:scale-110'
                                    : isRevision
                                    ? 'bg-sky-100/90 text-sky-700 cursor-not-allowed shadow-xs'
                                    : isExam
                                    ? 'bg-amber-100/90 text-amber-700 cursor-not-allowed shadow-xs'
                                    : 'bg-[#EFECE3] text-slate-500 cursor-not-allowed shadow-xs'
                                }`}
                              >
                                <span
                                  className={`flex flex-col items-center justify-center ${
                                    isCapstone ? '-rotate-45' : ''
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-5 h-5 stroke-[2.6]" />
                                  ) : isRevision ? (
                                    <RotateCcw className="w-5 h-5" />
                                  ) : isCurrent ? (
                                    isExam ? (
                                      <Flag className="w-5 h-5 fill-current" />
                                    ) : (
                                      <Play className="w-5 h-5 fill-current ml-0.5" />
                                    )
                                  ) : isExam ? (
                                    <ShieldCheck className="w-5 h-5" />
                                  ) : (
                                    <span className="text-[11px] font-mono font-bold tabular-nums">
                                      {lesson.lessonNumber}
                                    </span>
                                  )}
                                </span>
                              </button>

                              {/* Subtle Memory Weak-Spot Indicator Dot */}
                              {isCompleted && weakCount > 0 && (
                                <span
                                  title={`${weakCount} phrases due for memory review`}
                                  className="absolute -right-1 -top-1 w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-sm z-20"
                                >
                                  <Brain className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {/* Lower Thread Segment */}
                            <div className="flex-1 w-full flex justify-center">
                              {hasNext && (
                                <div
                                  className={`w-[3px] h-full rounded-full ${
                                    isCompleted
                                      ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                                      : 'bg-[#E5DEC9]'
                                  }`}
                                />
                              )}
                            </div>
                          </div>

                          {/* Right Card Column (Always on Mobile, Alternating on Desktop) */}
                          <div
                            className={`${
                              cardOnRight ? 'flex' : 'flex md:hidden'
                            } items-center justify-start py-2.5 min-w-0`}
                          >
                            <span
                              className={`hidden md:inline-block w-4 h-[2px] shrink-0 ${
                                isCompleted || isCurrent ? 'bg-amber-400' : 'bg-amber-200/60'
                              }`}
                              aria-hidden="true"
                            />
                            {renderStopCard(true)}
                          </div>
                        </div>
                      );
                    })}

                    {/* Branching Bonus Cultural Side-Quest Off the Golden Thread */}
                    {sideQuestPhrase && (
                      <div className="pt-2 pb-1 grid grid-cols-[56px_1fr] md:grid-cols-[1fr_76px_1fr] items-center gap-2.5 md:gap-4">
                        <div className="hidden md:block" />
                        <div className="flex justify-center">
                          <div className="w-8 h-[2px] bg-gradient-to-r from-amber-400 to-sky-400 rounded-full" />
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`p-4 rounded-2xl max-w-md transition-all ${
                              sideQuestDone
                                ? 'bg-emerald-50/90 shadow-[0_6px_20px_rgba(16,185,129,0.12)]'
                                : 'bg-gradient-to-r from-amber-50/90 to-sky-50/85 shadow-[0_8px_24px_rgba(15,23,42,0.06)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="font-bold text-amber-800 inline-flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                Unit {unit.unitNumber} Cultural Side-Quest
                              </span>
                              <span
                                className={`font-semibold ${
                                  sideQuestDone ? 'text-emerald-700' : 'text-sky-700'
                                }`}
                              >
                                {sideQuestDone ? 'Cleared +15 XP' : checkpointDone ? 'Bonus +15 XP' : 'Bonus Practice'}
                              </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div
                                  className="text-sm font-bold text-slate-900 truncate"
                                  dir={course.rtl ? 'rtl' : 'ltr'}
                                >
                                  {sideQuestPhrase.term}
                                </div>
                                <div className="text-xs text-slate-600 truncate">
                                  {sideQuestPhrase.translation} · /{sideQuestPhrase.phonetic}/
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {!sideQuestDone && (
                                  <button
                                    type="button"
                                    onClick={() => onCompleteSideQuest(sideQuestId, 15)}
                                    className="px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Mark Practiced
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
