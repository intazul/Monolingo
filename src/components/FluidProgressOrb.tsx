import React, {useMemo, useState} from 'react';
import {Brain, CheckCircle2, Flame, Trophy} from 'lucide-react';
import type {CourseVisualTheme} from '../data/courseThemes';

interface StreakDayDot {
  dateKey: string;
  label: string;
  active: boolean;
}

interface FluidProgressOrbProps {
  completedCount: number;
  totalCount: number;
  todayXP: number;
  dailyGoalXP: number;
  retentionPct: number;
  streakDays: number;
  courseName: string;
  theme: CourseVisualTheme;
  streakDays7: StreakDayDot[];
}

type OrbFocusMode = 'daily' | 'memory' | 'course';

export const FluidProgressOrb: React.FC<FluidProgressOrbProps> = ({
  completedCount,
  totalCount,
  todayXP,
  dailyGoalXP,
  retentionPct,
  streakDays,
  courseName,
  theme,
  streakDays7,
}) => {
  const [focusMode, setFocusMode] = useState<OrbFocusMode>('daily');

  const courseRatio = totalCount > 0 ? Math.min(1, completedCount / totalCount) : 0;
  const coursePct = Math.round(courseRatio * 100);

  const safeGoal = Math.max(1, dailyGoalXP);
  const dailyRatio = Math.min(1, todayXP / safeGoal);
  const dailyPct = Math.round(dailyRatio * 100);
  const goalReached = todayXP >= safeGoal;

  const memoryRatio = Math.min(1, Math.max(0, retentionPct / 100));

  const cycleFocusMode = () => {
    setFocusMode((prev) =>
      prev === 'daily' ? 'memory' : prev === 'memory' ? 'course' : 'daily'
    );
  };

  // Precision Chronometer Concentric Rings Geometry
  const svgSize = 336;
  const center = svgSize / 2;

  const dialTicks = useMemo(
    () =>
      Array.from({length: 60}, (_, i) => {
        const angle = (i * 6 - 90) * (Math.PI / 180);
        const isMajor = i % 5 === 0;
        const innerR = isMajor ? 152 : 155;
        const outerR = 160;
        return {
          x1: center + innerR * Math.cos(angle),
          y1: center + innerR * Math.sin(angle),
          x2: center + outerR * Math.cos(angle),
          y2: center + outerR * Math.sin(angle),
          isMajor,
        };
      }),
    [center]
  );

  // Ring 1 (Outer): Daily XP Goal
  const r1 = 136;
  const sw1 = focusMode === 'daily' ? 14 : 11;
  const c1 = 2 * Math.PI * r1;
  const d1 = c1 * (1 - dailyRatio);
  const a1 = (-90 + dailyRatio * 360) * (Math.PI / 180);
  const tip1X = center + r1 * Math.cos(a1);
  const tip1Y = center + r1 * Math.sin(a1);

  // Ring 2 (Middle): Memory Retention
  const r2 = 115;
  const sw2 = focusMode === 'memory' ? 13 : 10;
  const c2 = 2 * Math.PI * r2;
  const d2 = c2 * (1 - memoryRatio);
  const a2 = (-90 + memoryRatio * 360) * (Math.PI / 180);
  const tip2X = center + r2 * Math.cos(a2);
  const tip2Y = center + r2 * Math.sin(a2);

  // Ring 3 (Inner): Course Mastery
  const r3 = 96;
  const sw3 = focusMode === 'course' ? 12 : 9;
  const c3 = 2 * Math.PI * r3;
  const d3 = c3 * (1 - courseRatio);
  const a3 = (-90 + courseRatio * 360) * (Math.PI / 180);
  const tip3X = center + r3 * Math.cos(a3);
  const tip3Y = center + r3 * Math.sin(a3);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-full">
      <button
        type="button"
        onClick={cycleFocusMode}
        className="relative w-[224px] h-[224px] sm:w-[252px] sm:h-[252px] flex items-center justify-center select-none cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 rounded-full"
        role="progressbar"
        aria-valuenow={dailyPct}
        aria-valuemin={0}
        aria-valuemax={100}
        title="Tap dial to switch between Daily Goal, Memory Retention, and Course Mastery"
        aria-label={`${courseName} daily achievement ${todayXP} of ${safeGoal} XP (${dailyPct}%), memory retention ${retentionPct}%, course completion ${coursePct}%. Tap to cycle focus.`}
      >
        {/* Subtle Luminous Halo Behind Dial */}
        <div
          className={`pointer-events-none absolute inset-6 rounded-full blur-2xl transition-opacity duration-500 ${
            goalReached ? 'animate-milestone-halo opacity-85' : 'opacity-45 group-hover:opacity-70'
          }`}
          style={{background: theme.orbOuterGlow}}
          aria-hidden="true"
        />

        <svg
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="absolute inset-0 w-full h-full transition-transform duration-300 group-hover:scale-[1.012]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dailyRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.dailyGradStart} />
              <stop offset="100%" stopColor={theme.dailyGradEnd} />
            </linearGradient>
            <linearGradient id="memoryRingGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor={theme.memoryStroke} />
            </linearGradient>
            <linearGradient id="masteryRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor={theme.masteryStroke} />
            </linearGradient>
            <radialGradient id="dialInnerMist" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#F8FAFC" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <filter id="ringSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx={center} cy={center} r={90} fill="url(#dialInnerMist)" />
          <circle
            cx={center}
            cy={center}
            r={163}
            fill="none"
            stroke="#0F172A"
            strokeOpacity={0.055}
            strokeWidth={1}
          />

          {/* Precision Chronometer Dial Ticks */}
          {dialTicks.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="#475569"
              strokeOpacity={t.isMajor ? 0.38 : 0.16}
              strokeWidth={t.isMajor ? 1.5 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Ring 1: Daily XP Goal */}
          <circle
            cx={center}
            cy={center}
            r={r1}
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity={0.85}
            strokeWidth={sw1}
          />
          <circle
            cx={center}
            cy={center}
            r={r1}
            fill="none"
            stroke="url(#dailyRingGrad)"
            strokeWidth={sw1}
            strokeOpacity={focusMode === 'daily' ? 1 : 0.65}
            strokeLinecap="round"
            strokeDasharray={c1}
            strokeDashoffset={d1}
            transform={`rotate(-90 ${center} ${center})`}
            filter={focusMode === 'daily' ? 'url(#ringSoftGlow)' : undefined}
            className="transition-all duration-700 ease-out"
          />
          {dailyRatio > 0.01 && (
            <circle
              cx={tip1X}
              cy={tip1Y}
              r={5}
              fill="#FFFFFF"
              stroke={theme.dailyGradEnd}
              strokeWidth={3}
              className="transition-all duration-700 ease-out"
            />
          )}

          {/* Ring 2: Memory Retention */}
          <circle
            cx={center}
            cy={center}
            r={r2}
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity={0.65}
            strokeWidth={sw2}
          />
          <circle
            cx={center}
            cy={center}
            r={r2}
            fill="none"
            stroke="url(#memoryRingGrad)"
            strokeWidth={sw2}
            strokeOpacity={focusMode === 'memory' ? 1 : 0.65}
            strokeLinecap="round"
            strokeDasharray={c2}
            strokeDashoffset={d2}
            transform={`rotate(-90 ${center} ${center})`}
            filter={focusMode === 'memory' ? 'url(#ringSoftGlow)' : undefined}
            className="transition-all duration-700 ease-out"
          />
          {memoryRatio > 0.01 && (
            <circle
              cx={tip2X}
              cy={tip2Y}
              r={4.2}
              fill="#FFFFFF"
              stroke={theme.memoryStroke}
              strokeWidth={2.5}
              className="transition-all duration-700 ease-out"
            />
          )}

          {/* Ring 3: Course Mastery */}
          <circle
            cx={center}
            cy={center}
            r={r3}
            fill="none"
            stroke="#E2E8F0"
            strokeOpacity={0.55}
            strokeWidth={sw3}
          />
          <circle
            cx={center}
            cy={center}
            r={r3}
            fill="none"
            stroke="url(#masteryRingGrad)"
            strokeWidth={sw3}
            strokeOpacity={focusMode === 'course' ? 1 : 0.65}
            strokeLinecap="round"
            strokeDasharray={c3}
            strokeDashoffset={d3}
            transform={`rotate(-90 ${center} ${center})`}
            filter={focusMode === 'course' ? 'url(#ringSoftGlow)' : undefined}
            className="transition-all duration-700 ease-out"
          />
          {courseRatio > 0.01 && (
            <circle
              cx={tip3X}
              cy={tip3Y}
              r={3.8}
              fill="#FFFFFF"
              stroke={theme.masteryStroke}
              strokeWidth={2.4}
              className="transition-all duration-700 ease-out"
            />
          )}
        </svg>

        {/* Central Editorial Metric Readout */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-4">
          {focusMode === 'daily' && (
            <>
              <div className={`inline-flex items-center gap-1 text-[11px] font-semibold ${theme.accentTextClass}`}>
                {goalReached && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Daily Goal</span>
              </div>
              <div className="mt-0.5 font-display text-3xl sm:text-[38px] font-bold tabular-nums tracking-tight leading-none text-slate-950">
                {dailyPct}%
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums font-medium text-slate-500">
                {todayXP} / {safeGoal} XP
              </div>
            </>
          )}

          {focusMode === 'memory' && (
            <>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                <Brain className="w-3.5 h-3.5" />
                <span>Retention</span>
              </div>
              <div className="mt-0.5 font-display text-3xl sm:text-[38px] font-bold tabular-nums tracking-tight leading-none text-slate-950">
                {retentionPct}%
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums font-medium text-slate-500">
                Memory Strength
              </div>
            </>
          )}

          {focusMode === 'course' && (
            <>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <Trophy className="w-3.5 h-3.5" />
                <span>Mastery</span>
              </div>
              <div className="mt-0.5 font-display text-3xl sm:text-[38px] font-bold tabular-nums tracking-tight leading-none text-slate-950">
                {coursePct}%
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums font-medium text-slate-500">
                {completedCount} / {totalCount} Stops
              </div>
            </>
          )}
        </div>
      </button>

      {/* Interactive Ring Mode Links */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums text-slate-500">
        <button
          type="button"
          onClick={() => setFocusMode('daily')}
          className={`cursor-pointer transition-opacity whitespace-nowrap ${
            focusMode === 'daily'
              ? 'font-bold underline underline-offset-4'
              : 'opacity-70 hover:opacity-100'
          }`}
          style={{color: theme.dailyGradStart}}
        >
          Daily {dailyPct}%
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setFocusMode('memory')}
          className={`cursor-pointer transition-opacity whitespace-nowrap ${
            focusMode === 'memory'
              ? 'font-bold underline underline-offset-4'
              : 'opacity-70 hover:opacity-100'
          }`}
          style={{color: theme.memoryStroke}}
        >
          Memory {retentionPct}%
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setFocusMode('course')}
          className={`cursor-pointer transition-opacity whitespace-nowrap ${
            focusMode === 'course'
              ? 'font-bold underline underline-offset-4'
              : 'opacity-70 hover:opacity-100'
          }`}
          style={{color: theme.masteryStroke}}
        >
          Stops {completedCount}/{totalCount}
        </button>
      </div>

      {/* 7-Day Consistency Rhythm Strip + Streak Readout */}
      <div className="mt-3 flex items-center justify-center gap-3.5 w-full">
        <div className="flex items-center gap-2" aria-label="7-day practice rhythm">
          {streakDays7.map((d) => (
            <div key={d.dateKey} className="flex flex-col items-center gap-1" title={d.dateKey}>
              <span
                className="w-2.5 h-2.5 rounded-full transition-transform"
                style={{
                  backgroundColor: d.active ? theme.dailyGradStart : '#CBD5E1',
                }}
              />
              <span className="text-[10px] font-mono text-slate-500">{d.label.slice(0, 1)}</span>
            </div>
          ))}
        </div>

        <span aria-hidden="true" className="text-slate-300">
          |
        </span>

        <div
          className="inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-amber-700 whitespace-nowrap"
          title="Current daily practice streak"
        >
          <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
          <span>{streakDays}d streak</span>
        </div>
      </div>
    </div>
  );
};
