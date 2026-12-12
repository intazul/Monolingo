export interface MemoryVaultEntry {
  id: string; // `${courseId}:${termKey}`
  courseId: string;
  term: string;
  phonetic: string;
  translation: string;
  wordBreakdown?: {w: string; m: string}[];
  exampleNative: string;
  exampleEnglish: string;
  exampleBreakdown?: {w: string; m: string}[];
  lessonNumber: number;
  strength: number; // 0..100
  repetitions: number;
  intervalHours: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

const MEMORY_STORAGE_KEY = 'monolingua_srs_memory_v1';

export function loadMemoryVault(): Record<string, MemoryVaultEntry> {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, MemoryVaultEntry>) : {};
  } catch {
    return {};
  }
}

export function saveMemoryVault(vault: Record<string, MemoryVaultEntry>): void {
  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertLearnedItems(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string,
  lessonNumber: number,
  items: {
    id: string;
    term: string;
    phonetic: string;
    translation: string;
    wordBreakdown?: {w: string; m: string}[];
    exampleNative: string;
    exampleEnglish: string;
    exampleBreakdown?: {w: string; m: string}[];
  }[]
): Record<string, MemoryVaultEntry> {
  const next = {...vault};
  const now = Date.now();

  for (const item of items) {
    const key = `${courseId}:${item.term}`;
    const existing = next[key];
    if (!existing) {
      next[key] = {
        id: key,
        courseId,
        term: item.term,
        phonetic: item.phonetic,
        translation: item.translation,
        wordBreakdown: item.wordBreakdown,
        exampleNative: item.exampleNative,
        exampleEnglish: item.exampleEnglish,
        exampleBreakdown: item.exampleBreakdown,
        lessonNumber,
        strength: 55,
        repetitions: 1,
        intervalHours: 12,
        nextReviewAt: now + 12 * 3600 * 1000,
        lastReviewedAt: now,
      };
    } else {
      const nextReps = existing.repetitions + 1;
      const nextInterval = Math.min(720, Math.round(existing.intervalHours * 1.8));
      next[key] = {
        ...existing,
        wordBreakdown: item.wordBreakdown ?? existing.wordBreakdown,
        exampleBreakdown: item.exampleBreakdown ?? existing.exampleBreakdown,
        strength: Math.min(100, existing.strength + 15),
        repetitions: nextReps,
        intervalHours: nextInterval,
        nextReviewAt: now + nextInterval * 3600 * 1000,
        lastReviewedAt: now,
      };
    }
  }

  return next;
}

export function reviewMemoryEntry(
  vault: Record<string, MemoryVaultEntry>,
  entryId: string,
  remembered: boolean
): Record<string, MemoryVaultEntry> {
  const existing = vault[entryId];
  if (!existing) return vault;
  const now = Date.now();

  const nextInterval = remembered
    ? Math.min(720, Math.max(24, existing.intervalHours * 2))
    : 4;
  const nextStrength = remembered
    ? Math.min(100, existing.strength + 18)
    : Math.max(20, existing.strength - 25);

  return {
    ...vault,
    [entryId]: {
      ...existing,
      strength: nextStrength,
      repetitions: remembered ? existing.repetitions + 1 : 1,
      intervalHours: nextInterval,
      nextReviewAt: now + nextInterval * 3600 * 1000,
      lastReviewedAt: now,
    },
  };
}

export function getCourseMemoryItems(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string
): MemoryVaultEntry[] {
  return Object.values(vault)
    .filter((entry) => entry.courseId === courseId)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export function getDueCourseMemoryItems(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string,
  limit = 2
): MemoryVaultEntry[] {
  const now = Date.now();
  const items = getCourseMemoryItems(vault, courseId);
  const due = items.filter((item) => item.nextReviewAt <= now);
  if (due.length >= limit) return due.slice(0, limit);
  // Also include lowest-strength items for continuous reinforcement
  return [...items].sort((a, b) => a.strength - b.strength).slice(0, limit);
}

export function getCourseRetentionStats(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string
): {learnedCount: number; dueCount: number; retentionPct: number} {
  const items = getCourseMemoryItems(vault, courseId);
  if (items.length === 0) {
    return {learnedCount: 0, dueCount: 0, retentionPct: 0};
  }
  const now = Date.now();
  const dueCount = items.filter((i) => i.nextReviewAt <= now).length;
  const retentionPct = Math.round(
    items.reduce((acc, i) => acc + i.strength, 0) / items.length
  );
  return {learnedCount: items.length, dueCount, retentionPct};
}
