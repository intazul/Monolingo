export interface DailyQuestDef {
  id: 'q_stop' | 'q_memory' | 'q_xp';
  title: string;
  subtitle: string;
  target: number;
  rewardXP: number;
  metric: 'stopsCompleted' | 'memoryReviewed' | 'xpEarned';
}

export interface DailyQuestState {
  dateKey: string;
  stopsCompleted: number;
  memoryReviewed: number;
  xpEarned: number;
  claimedIds: string[];
}

export const DAILY_QUEST_DEFS: DailyQuestDef[] = [
  {
    id: 'q_stop',
    title: 'Complete a Lesson Stop',
    subtitle: 'Finish 1 lesson, review, or test stop today',
    target: 1,
    rewardXP: 25,
    metric: 'stopsCompleted',
  },
  {
    id: 'q_memory',
    title: 'Active Recall Sprint',
    subtitle: 'Grade 5 flashcards in Memory Studio or Recall',
    target: 5,
    rewardXP: 25,
    metric: 'memoryReviewed',
  },
  {
    id: 'q_xp',
    title: 'Daily Fluency Momentum',
    subtitle: 'Earn 40 XP across lessons, drills, or focus timer',
    target: 40,
    rewardXP: 30,
    metric: 'xpEarned',
  },
];

const STORAGE_KEY = 'monolingua_daily_quests_v1';

export function getTodayQuestDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyQuests(dateKey = getTodayQuestDateKey()): DailyQuestState {
  return {
    dateKey,
    stopsCompleted: 0,
    memoryReviewed: 0,
    xpEarned: 0,
    claimedIds: [],
  };
}

export function loadDailyQuests(): DailyQuestState {
  const today = getTodayQuestDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyDailyQuests(today);
    const parsed = JSON.parse(raw) as Partial<DailyQuestState>;
    if (!parsed || parsed.dateKey !== today) {
      return createEmptyDailyQuests(today);
    }
    return {
      dateKey: today,
      stopsCompleted: typeof parsed.stopsCompleted === 'number' ? Math.max(0, parsed.stopsCompleted) : 0,
      memoryReviewed: typeof parsed.memoryReviewed === 'number' ? Math.max(0, parsed.memoryReviewed) : 0,
      xpEarned: typeof parsed.xpEarned === 'number' ? Math.max(0, parsed.xpEarned) : 0,
      claimedIds: Array.isArray(parsed.claimedIds) ? parsed.claimedIds.filter((x) => typeof x === 'string') : [],
    };
  } catch {
    return createEmptyDailyQuests(today);
  }
}

export function saveDailyQuests(state: DailyQuestState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

export function recordDailyQuestEvent(
  state: DailyQuestState,
  delta: Partial<Pick<DailyQuestState, 'stopsCompleted' | 'memoryReviewed' | 'xpEarned'>>
): DailyQuestState {
  const today = getTodayQuestDateKey();
  const base = state.dateKey === today ? state : createEmptyDailyQuests(today);
  return {
    ...base,
    stopsCompleted: base.stopsCompleted + (delta.stopsCompleted || 0),
    memoryReviewed: base.memoryReviewed + (delta.memoryReviewed || 0),
    xpEarned: base.xpEarned + (delta.xpEarned || 0),
  };
}

export function claimDailyQuest(state: DailyQuestState, questId: string): DailyQuestState {
  const today = getTodayQuestDateKey();
  const base = state.dateKey === today ? state : createEmptyDailyQuests(today);
  if (base.claimedIds.includes(questId)) return base;
  return {
    ...base,
    claimedIds: [...base.claimedIds, questId],
  };
}
