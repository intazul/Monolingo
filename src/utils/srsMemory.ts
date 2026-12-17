export type MemoryRating = 'again' | 'hard' | 'good' | 'easy';
export type LeitnerBucket = 'new' | 'learning' | 'familiar' | 'mastered';

export interface MemoryVaultEntry {
  id: string; // `${courseId}:${term}`
  courseId: string;
  term: string;
  phonetic: string;
  translation: string;
  partOfSpeech?: string;
  memoryTip?: string;
  wordBreakdown?: {w: string; m: string}[];
  exampleNative: string;
  exampleEnglish: string;
  exampleBreakdown?: {w: string; m: string}[];
  lessonNumber: number;
  strength: number; // 0..100
  repetitions: number;
  intervalHours: number;
  easeFactor?: number; // SM-2 ease factor (1.3 .. 3.0, default 2.5)
  lapses?: number;
  bookmarked?: boolean;
  personalNote?: string;
  nextReviewAt: number;
  lastReviewedAt: number;
}

export interface MemoryItemSeed {
  term: string;
  phonetic: string;
  translation: string;
  partOfSpeech?: string;
  memoryTip?: string;
  wordBreakdown?: {w: string; m: string}[];
  exampleNative: string;
  exampleEnglish: string;
  exampleBreakdown?: {w: string; m: string}[];
  lessonNumber?: number;
}

const MEMORY_STORAGE_KEY = 'monolingua_srs_memory_v1';

export function makeMemoryEntryId(courseId: string, term: string): string {
  return `${courseId}:${term}`;
}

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
    id?: string;
    term: string;
    phonetic: string;
    translation: string;
    partOfSpeech?: string;
    memoryTip?: string;
    wordBreakdown?: {w: string; m: string}[];
    exampleNative: string;
    exampleEnglish: string;
    exampleBreakdown?: {w: string; m: string}[];
  }[]
): Record<string, MemoryVaultEntry> {
  const next = {...vault};
  const now = Date.now();

  for (const item of items) {
    const key = makeMemoryEntryId(courseId, item.term);
    const existing = next[key];
    if (!existing) {
      next[key] = {
        id: key,
        courseId,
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
        strength: 45,
        repetitions: 1,
        intervalHours: 12,
        easeFactor: 2.5,
        lapses: 0,
        bookmarked: false,
        personalNote: '',
        nextReviewAt: now + 12 * 3600 * 1000,
        lastReviewedAt: now,
      };
    } else {
      const nextReps = existing.repetitions + 1;
      const ef = existing.easeFactor ?? 2.5;
      const nextInterval = Math.min(2160, Math.round(existing.intervalHours * Math.max(1.5, ef * 0.72)));
      next[key] = {
        ...existing,
        partOfSpeech: item.partOfSpeech ?? existing.partOfSpeech,
        memoryTip: item.memoryTip ?? existing.memoryTip,
        wordBreakdown: item.wordBreakdown ?? existing.wordBreakdown,
        exampleBreakdown: item.exampleBreakdown ?? existing.exampleBreakdown,
        strength: Math.min(100, existing.strength + 14),
        repetitions: nextReps,
        intervalHours: nextInterval,
        nextReviewAt: now + nextInterval * 3600 * 1000,
        lastReviewedAt: now,
      };
    }
  }

  return next;
}

/**
 * Pure SM-2 scheduler for 4-tier active recall ratings.
 */
export function computeNextSchedule(
  entry: Pick<MemoryVaultEntry, 'intervalHours' | 'repetitions' | 'strength' | 'easeFactor' | 'lapses'>,
  rating: MemoryRating
): {
  intervalHours: number;
  easeFactor: number;
  strength: number;
  repetitions: number;
  lapses: number;
} {
  const ef = entry.easeFactor ?? 2.5;
  const lapses = entry.lapses ?? 0;

  if (rating === 'again') {
    return {
      intervalHours: 0.17, // ~10 minutes
      easeFactor: Math.max(1.3, Number((ef - 0.25).toFixed(2))),
      strength: Math.max(15, entry.strength - 26),
      repetitions: 0,
      lapses: lapses + 1,
    };
  }

  if (rating === 'hard') {
    const nextHours =
      entry.repetitions <= 1
        ? 8
        : Math.min(1440, Math.max(12, Math.round(entry.intervalHours * 1.25)));
    return {
      intervalHours: nextHours,
      easeFactor: Math.max(1.3, Number((ef - 0.12).toFixed(2))),
      strength: Math.min(95, entry.strength + 8),
      repetitions: entry.repetitions + 1,
      lapses,
    };
  }

  if (rating === 'easy') {
    const nextHours =
      entry.repetitions === 0
        ? 48
        : entry.repetitions === 1
        ? 96
        : Math.min(2880, Math.round(entry.intervalHours * (ef + 0.35)));
    return {
      intervalHours: nextHours,
      easeFactor: Math.min(3.0, Number((ef + 0.15).toFixed(2))),
      strength: Math.min(100, entry.strength + 24),
      repetitions: entry.repetitions + 1,
      lapses,
    };
  }

  // 'good'
  const nextHours =
    entry.repetitions === 0
      ? 24
      : entry.repetitions === 1
      ? 48
      : Math.min(2160, Math.round(entry.intervalHours * ef));
  return {
    intervalHours: nextHours,
    easeFactor: ef,
    strength: Math.min(100, entry.strength + 16),
    repetitions: entry.repetitions + 1,
    lapses,
  };
}

export function formatIntervalLabel(hours: number): string {
  if (hours < 1) {
    return `${Math.max(1, Math.round(hours * 60))}m`;
  }
  if (hours < 24) {
    return `${Math.round(hours)}h`;
  }
  const days = Math.round(hours / 24);
  if (days < 14) {
    return `${days}d`;
  }
  if (days < 60) {
    return `${Math.round(days / 7)}w`;
  }
  return `${Math.round(days / 30)}mo`;
}

export function previewNextInterval(entry: MemoryVaultEntry, rating: MemoryRating): string {
  return formatIntervalLabel(computeNextSchedule(entry, rating).intervalHours);
}

export function reviewMemoryEntry(
  vault: Record<string, MemoryVaultEntry>,
  entryId: string,
  ratingOrBool: MemoryRating | boolean
): Record<string, MemoryVaultEntry> {
  const existing = vault[entryId];
  if (!existing) return vault;
  const rating: MemoryRating =
    typeof ratingOrBool === 'boolean' ? (ratingOrBool ? 'good' : 'again') : ratingOrBool;

  const now = Date.now();
  const next = computeNextSchedule(existing, rating);

  return {
    ...vault,
    [entryId]: {
      ...existing,
      strength: next.strength,
      repetitions: next.repetitions,
      intervalHours: next.intervalHours,
      easeFactor: next.easeFactor,
      lapses: next.lapses,
      nextReviewAt: now + next.intervalHours * 3600 * 1000,
      lastReviewedAt: now,
    },
  };
}

export function toggleBookmarkEntry(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string,
  item: MemoryItemSeed
): Record<string, MemoryVaultEntry> {
  const key = makeMemoryEntryId(courseId, item.term);
  const existing = vault[key];
  const now = Date.now();

  if (existing) {
    return {
      ...vault,
      [key]: {
        ...existing,
        bookmarked: !existing.bookmarked,
      },
    };
  }

  return {
    ...vault,
    [key]: {
      id: key,
      courseId,
      term: item.term,
      phonetic: item.phonetic,
      translation: item.translation,
      partOfSpeech: item.partOfSpeech,
      memoryTip: item.memoryTip,
      wordBreakdown: item.wordBreakdown,
      exampleNative: item.exampleNative,
      exampleEnglish: item.exampleEnglish,
      exampleBreakdown: item.exampleBreakdown,
      lessonNumber: item.lessonNumber ?? 1,
      strength: 35,
      repetitions: 0,
      intervalHours: 4,
      easeFactor: 2.5,
      lapses: 0,
      bookmarked: true,
      personalNote: '',
      nextReviewAt: now,
      lastReviewedAt: now,
    },
  };
}

export function updatePersonalNote(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string,
  item: MemoryItemSeed,
  note: string
): Record<string, MemoryVaultEntry> {
  const key = makeMemoryEntryId(courseId, item.term);
  const existing = vault[key];
  const now = Date.now();

  if (existing) {
    return {
      ...vault,
      [key]: {
        ...existing,
        personalNote: note.trim(),
      },
    };
  }

  if (!note.trim()) return vault;

  return {
    ...vault,
    [key]: {
      id: key,
      courseId,
      term: item.term,
      phonetic: item.phonetic,
      translation: item.translation,
      partOfSpeech: item.partOfSpeech,
      memoryTip: item.memoryTip,
      wordBreakdown: item.wordBreakdown,
      exampleNative: item.exampleNative,
      exampleEnglish: item.exampleEnglish,
      exampleBreakdown: item.exampleBreakdown,
      lessonNumber: item.lessonNumber ?? 1,
      strength: 35,
      repetitions: 0,
      intervalHours: 4,
      easeFactor: 2.5,
      lapses: 0,
      bookmarked: false,
      personalNote: note.trim(),
      nextReviewAt: now,
      lastReviewedAt: now,
    },
  };
}

export function seedStarterMemoryDeck(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string,
  items: MemoryItemSeed[]
): Record<string, MemoryVaultEntry> {
  const next = {...vault};
  const now = Date.now();
  for (const item of items) {
    const key = makeMemoryEntryId(courseId, item.term);
    if (!next[key]) {
      next[key] = {
        id: key,
        courseId,
        term: item.term,
        phonetic: item.phonetic,
        translation: item.translation,
        partOfSpeech: item.partOfSpeech,
        memoryTip: item.memoryTip,
        wordBreakdown: item.wordBreakdown,
        exampleNative: item.exampleNative,
        exampleEnglish: item.exampleEnglish,
        exampleBreakdown: item.exampleBreakdown,
        lessonNumber: item.lessonNumber ?? 1,
        strength: 30,
        repetitions: 0,
        intervalHours: 0,
        easeFactor: 2.5,
        lapses: 0,
        bookmarked: false,
        personalNote: '',
        nextReviewAt: now,
        lastReviewedAt: now,
      };
    }
  }
  return next;
}

export function getLeitnerBucket(entry: MemoryVaultEntry): LeitnerBucket {
  if (entry.repetitions === 0 || entry.strength < 40) return 'new';
  if (entry.strength < 68) return 'learning';
  if (entry.strength < 88) return 'familiar';
  return 'mastered';
}

export function getLeitnerBucketCounts(
  items: MemoryVaultEntry[]
): Record<LeitnerBucket, number> {
  const counts: Record<LeitnerBucket, number> = {
    new: 0,
    learning: 0,
    familiar: 0,
    mastered: 0,
  };
  for (const item of items) {
    counts[getLeitnerBucket(item)] += 1;
  }
  return counts;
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
  return [...items].sort((a, b) => a.strength - b.strength).slice(0, limit);
}

export function getCourseRetentionStats(
  vault: Record<string, MemoryVaultEntry>,
  courseId: string
): {learnedCount: number; dueCount: number; retentionPct: number; bookmarkedCount: number; masteredCount: number} {
  const items = getCourseMemoryItems(vault, courseId);
  if (items.length === 0) {
    return {learnedCount: 0, dueCount: 0, retentionPct: 0, bookmarkedCount: 0, masteredCount: 0};
  }
  const now = Date.now();
  const dueCount = items.filter((i) => i.nextReviewAt <= now).length;
  const bookmarkedCount = items.filter((i) => i.bookmarked).length;
  const masteredCount = items.filter((i) => getLeitnerBucket(i) === 'mastered').length;
  const retentionPct = Math.round(
    items.reduce((acc, i) => acc + i.strength, 0) / items.length
  );
  return {learnedCount: items.length, dueCount, retentionPct, bookmarkedCount, masteredCount};
}
