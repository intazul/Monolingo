import type {CEFRLevel, UserProgressState} from '../types/curriculum';

const STORAGE_KEY = 'monolingua_progress_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  const py = dt.getFullYear();
  const pm = String(dt.getMonth() + 1).padStart(2, '0');
  const pd = String(dt.getDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

export function getLast7Days(): {dateKey: string; label: string; dayNum: string}[] {
  const days: {dateKey: string; label: string; dayNum: string}[] = [];
  const today = new Date();
  const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    days.push({
      dateKey: `${y}-${m}-${day}`,
      label: shortDays[d.getDay()],
      dayNum: String(d.getDate()),
    });
  }
  return days;
}

export function createInitialProgress(): UserProgressState {
  const today = getTodayDateKey();
  return {
    activeCourseId: 'spanish',
    activeLevel: 'A1',
    streakDays: 0,
    lastPracticeDate: null,
    practiceDates: [],
    todayXP: 0,
    todayDate: today,
    totalXP: 0,
    minutesStudied: 0,
    completedDialogues: [],
    completedCheckpoints: [],
    completedPronunciations: [],
    lessonStars: {},
    completedSideQuests: [],
    blendCourseIds: [],
    blendEnabled: false,
    blendPresets: [],
    blendCompletedIds: [],
    dailyPace: 'steady',
    trickyItemIds: [],
    lastBackupDate: null,
    showPhonetics: true,
    lessonFontScale: 'md',
    flashcards: {},
    quizHistory: [],
    reminders: {
      enabled: false,
      time: '09:00',
      dailyGoalXP: 50,
      lastNotifiedDate: null,
    },
    theme: 'light',
  };
}

export function loadProgress(): UserProgressState {
  const today = getTodayDateKey();
  const fallback = createInitialProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    const merged: UserProgressState = {
      ...fallback,
      ...parsed,
      lessonStars: parsed.lessonStars ?? {},
      completedSideQuests: parsed.completedSideQuests ?? [],
      blendCourseIds: Array.isArray(parsed.blendCourseIds) ? parsed.blendCourseIds : [],
      blendEnabled: Boolean(parsed.blendEnabled),
      blendPresets: Array.isArray(parsed.blendPresets) ? parsed.blendPresets : [],
      blendCompletedIds: Array.isArray(parsed.blendCompletedIds) ? parsed.blendCompletedIds : [],
      dailyPace:
        parsed.dailyPace === 'baby' || parsed.dailyPace === 'deep'
          ? parsed.dailyPace
          : 'steady',
      trickyItemIds: Array.isArray(parsed.trickyItemIds) ? parsed.trickyItemIds : [],
      lastBackupDate: typeof parsed.lastBackupDate === 'string' ? parsed.lastBackupDate : null,
      showPhonetics: parsed.showPhonetics !== false,
      lessonFontScale:
        parsed.lessonFontScale === 'sm' || parsed.lessonFontScale === 'lg'
          ? parsed.lessonFontScale
          : 'md',
      reminders: {
        ...fallback.reminders,
        ...(parsed.reminders || {}),
      },
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };

    // Reset daily XP if it's a new calendar day
    if (merged.todayDate !== today) {
      merged.todayDate = today;
      merged.todayXP = 0;
    }

    // Validate streak continuity
    const yesterday = getPreviousDateKey(today);
    if (
      merged.lastPracticeDate &&
      merged.lastPracticeDate !== today &&
      merged.lastPracticeDate !== yesterday
    ) {
      merged.streakDays = 0;
    }

    return merged;
  } catch {
    return fallback;
  }
}

export function saveProgress(state: UserProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function awardPracticeXP(
  prev: UserProgressState,
  xpGain: number,
  minutesGain = 1
): UserProgressState {
  const today = getTodayDateKey();
  const yesterday = getPreviousDateKey(today);

  let nextStreak = prev.streakDays;
  if (prev.lastPracticeDate !== today) {
    if (prev.lastPracticeDate === yesterday) {
      nextStreak = prev.streakDays + 1;
    } else {
      nextStreak = 1;
    }
  }

  const practiceDates = prev.practiceDates.includes(today)
    ? prev.practiceDates
    : [...prev.practiceDates.slice(-60), today];

  const todayXP = (prev.todayDate === today ? prev.todayXP : 0) + xpGain;

  return {
    ...prev,
    streakDays: nextStreak,
    lastPracticeDate: today,
    practiceDates,
    todayDate: today,
    todayXP,
    totalXP: prev.totalXP + xpGain,
    minutesStudied: prev.minutesStudied + minutesGain,
  };
}

export function getCourseMasteryStats(
  progress: UserProgressState,
  courseId: string,
  level?: CEFRLevel
): {masteredCards: number; completedDialogues: number; avgQuizScore: number} {
  const prefix = level ? `${courseId}:${level}:` : `${courseId}:`;
  const masteredCards = Object.entries(progress.flashcards).filter(
    ([key, val]) => key.startsWith(prefix) && val.status === 'mastered'
  ).length;

  const dlgPrefix = level ? `${courseId}:${level}` : `${courseId}:`;
  const completedDialogues = progress.completedDialogues.filter((d) =>
    level ? d === dlgPrefix : d.startsWith(dlgPrefix)
  ).length;

  const quizzes = progress.quizHistory.filter(
    (q) => q.courseId === courseId && (!level || q.level === level)
  );
  const avgQuizScore =
    quizzes.length > 0
      ? Math.round(
          (quizzes.reduce((acc, q) => acc + (q.total > 0 ? q.score / q.total : 0), 0) /
            quizzes.length) *
            100
        )
      : 0;

  return {masteredCards, completedDialogues, avgQuizScore};
}

export async function sendLocalPushNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'monolingua-daily-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}
