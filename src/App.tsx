import {useCallback, useEffect, useMemo, useState} from 'react';
import {BookOpen, Brain, Map as MapIcon, Settings} from 'lucide-react';
import {BlendLessonView, type BlendLessonEntry} from './components/BlendLessonView';
import {DashboardView} from './components/DashboardView';
import {DictionaryModal} from './components/DictionaryModal';
import {LessonTabView} from './components/LessonTabView';
import {MemoryReviewView} from './components/MemoryReviewView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {RoadMapView} from './components/RoadMapView';
import {SettingsDrawer} from './components/SettingsDrawer';
import {COURSES, getCourseById} from './data/courses';
import {getCourseVisualTheme, getTimeOfDayAtmosphere} from './data/courseThemes';
import {buildDeepLessons, type DeepLesson} from './data/deepLessons';
import {TOTAL_STOPS} from './data/vocabTypes';
import type {BlendPreset, LanguageCourse, UserProgressState} from './types/curriculum';
import {
  claimDailyQuest,
  loadDailyQuests,
  recordDailyQuestEvent,
  saveDailyQuests,
  type DailyQuestState,
} from './utils/dailyQuests';
import {
  downloadCoursePack,
  exportOfflineBackup,
  getAllDownloadedPacks,
  parseOfflineBackup,
  removeCoursePack,
  saveAllCoursePacks,
} from './utils/offlinePacks';
import {
  getCourseRetentionStats,
  getDueCourseMemoryItems,
  loadMemoryVault,
  reviewMemoryEntry,
  saveMemoryVault,
  seedStarterMemoryDeck,
  toggleBookmarkEntry,
  updatePersonalNote,
  upsertLearnedItems,
  type MemoryItemSeed,
  type MemoryRating,
  type MemoryVaultEntry,
} from './utils/srsMemory';
import {
  awardPracticeXP,
  createInitialProgress,
  getTodayDateKey,
  loadProgress,
  saveProgress,
  sendLocalPushNotification,
} from './utils/storage';

type ActiveView = 'dashboard' | 'map' | 'lesson' | 'blend' | 'memory';

export default function App() {
  const [progress, setProgress] = useState<UserProgressState>(() => loadProgress());
  const [memoryVault, setMemoryVault] = useState<Record<string, MemoryVaultEntry>>(() =>
    loadMemoryVault()
  );
  const [dailyQuests, setDailyQuests] = useState<DailyQuestState>(() => loadDailyQuests());
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [activeLessonNumber, setActiveLessonNumber] = useState<number | null>(null);
  const [activeBlendStop, setActiveBlendStop] = useState<number>(1);
  const [freeExploreMode, setFreeExploreMode] = useState(false);
  const [justUnlockedLesson, setJustUnlockedLesson] = useState<number | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);

  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [savingAllPacks, setSavingAllPacks] = useState(false);

  const activeCourse = useMemo(
    () => getCourseById(progress.activeCourseId),
    [progress.activeCourseId]
  );

  const dashboardTheme = useMemo(
    () => getCourseVisualTheme(activeCourse.id),
    [activeCourse.id]
  );
  const dashboardAtmosphere = useMemo(() => getTimeOfDayAtmosphere(), []);

  // Full curriculum stops for the active course (CEFR A1 -> C2, 72 Chapters × 24 words)
  const lessons = useMemo(() => buildDeepLessons(activeCourse), [activeCourse]);

  const blendCourseIds = useMemo(
    () => (progress.blendCourseIds ?? []).filter((id) => COURSES.some((c) => c.id === id)),
    [progress.blendCourseIds]
  );

  const blendCourses = useMemo(
    () => blendCourseIds.map((id) => getCourseById(id)),
    [blendCourseIds]
  );

  const blendEnabled = Boolean(progress.blendEnabled && blendCourses.length >= 2);

  const blendLessonsMap = useMemo(() => {
    const map: Record<string, DeepLesson[]> = {};
    if (blendCourses.length >= 2) {
      blendCourses.forEach((c) => {
        map[c.id] = c.id === activeCourse.id ? lessons : buildDeepLessons(c);
      });
    }
    return map;
  }, [activeCourse.id, blendCourses, lessons]);

  const blendSyncStop = useMemo(() => {
    if (blendCourses.length < 2) return 1;
    const doneSet = new Set(progress.completedCheckpoints ?? []);
    for (let s = 1; s <= TOTAL_STOPS; s++) {
      const allDone = blendCourses.every((c) => doneSet.has(`${c.id}:L${s}`));
      if (!allDone) return s;
    }
    return TOTAL_STOPS;
  }, [blendCourses, progress.completedCheckpoints]);

  const activeBlendEntries = useMemo<BlendLessonEntry[]>(() => {
    if (blendCourses.length < 2) return [];
    const targetStop = Math.max(1, Math.min(TOTAL_STOPS, activeBlendStop));
    return blendCourses
      .map((c) => {
        const list = blendLessonsMap[c.id] ?? [];
        const lesson = list.find((l) => l.lessonNumber === targetStop) ?? list[0];
        return lesson ? {course: c, lesson} : null;
      })
      .filter((x): x is BlendLessonEntry => x !== null);
  }, [activeBlendStop, blendCourses, blendLessonsMap]);

  const activeLesson = useMemo(() => {
    if (activeLessonNumber === null) return null;
    return lessons.find((l) => l.lessonNumber === activeLessonNumber) ?? lessons[0];
  }, [lessons, activeLessonNumber]);

  const dueMemoryItems = useMemo(
    () => getDueCourseMemoryItems(memoryVault, activeCourse.id, 2),
    [memoryVault, activeCourse.id]
  );

  const retentionStats = useMemo(
    () => getCourseRetentionStats(memoryVault, activeCourse.id),
    [memoryVault, activeCourse.id]
  );

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', '#0F172A');
    }
    // Pre-warm local OS speech voices for instant offline pronunciation
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // ignore speech synthesis restrictions
    }
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveMemoryVault(memoryVault);
  }, [memoryVault]);

  useEffect(() => {
    saveDailyQuests(dailyQuests);
  }, [dailyQuests]);

  // Global "/" shortcut to open the Offline 768-Word Lexicon when outside lessons & inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeView === 'lesson' || settingsOpen || dictionaryOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setDictionaryOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, settingsOpen, dictionaryOpen]);

  // Ensure active course pack is automatically cached in IndexedDB for instant offline access
  useEffect(() => {
    let cancelled = false;
    getAllDownloadedPacks()
      .then(async (packs) => {
        if (cancelled) return;
        const ids = packs.map((p) => p.courseId);
        if (!ids.includes(activeCourse.id)) {
          await downloadCoursePack(activeCourse);
          if (!cancelled) {
            setDownloadedIds([...ids, activeCourse.id]);
          }
        } else {
          setDownloadedIds(ids);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeCourse]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      const match = hash.match(/^#\/lesson\/([^/]+)\/(\d+)$/);
      if (match) {
        const [, courseId, numStr] = match;
        const lessonNum = Number(numStr);
        if (!Number.isNaN(lessonNum) && lessonNum >= 1 && lessonNum <= TOTAL_STOPS) {
          setProgress((prev) =>
            prev.activeCourseId === courseId ? prev : {...prev, activeCourseId: courseId}
          );
          setActiveLessonNumber(lessonNum);
          setActiveView('lesson');
          return;
        }
      }
      if (hash === '#/map') {
        setActiveView('map');
      } else if (hash === '#/memory') {
        setActiveView('memory');
      } else {
        setActiveView('dashboard');
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const navigateTo = useCallback(
    (view: ActiveView, lessonNum?: number) => {
      setActiveView(view);
      if (view === 'lesson' && typeof lessonNum === 'number') {
        setActiveLessonNumber(lessonNum);
        window.location.hash = `#/lesson/${progress.activeCourseId}/${lessonNum}`;
      } else if (view === 'map') {
        window.location.hash = '#/map';
      } else if (view === 'memory') {
        window.location.hash = '#/memory';
      } else {
        window.location.hash = '#/';
      }
      if (view !== 'lesson') {
        try {
          window.scrollTo({top: 0, behavior: 'smooth'});
        } catch {
          window.scrollTo(0, 0);
        }
      } else {
        window.scrollTo(0, 0);
      }
    },
    [progress.activeCourseId]
  );

  useEffect(() => {
    if (!progress.reminders.enabled) return;

    const checkReminder = async () => {
      const today = getTodayDateKey();
      if (progress.reminders.lastNotifiedDate === today) return;
      if (
        progress.lastPracticeDate === today &&
        progress.todayXP >= progress.reminders.dailyGoalXP
      ) {
        return;
      }

      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      if (hhmm >= progress.reminders.time) {
        const sent = await sendLocalPushNotification(
          'Monolingua Daily Reminder',
          `Practice ${activeCourse.name} to keep your ${progress.streakDays}-day streak alive.`
        );
        if (sent) {
          setProgress((prev) => ({
            ...prev,
            reminders: {...prev.reminders, lastNotifiedDate: today},
          }));
        }
      }
    };

    checkReminder();
    const timer = window.setInterval(checkReminder, 30000);
    return () => window.clearInterval(timer);
  }, [
    progress.reminders.enabled,
    progress.reminders.time,
    progress.reminders.lastNotifiedDate,
    progress.reminders.dailyGoalXP,
    progress.lastPracticeDate,
    progress.todayXP,
    progress.streakDays,
    activeCourse.name,
  ]);

  const handleSelectCourse = useCallback((courseId: string) => {
    setProgress((prev) => ({
      ...prev,
      activeCourseId: courseId,
      blendEnabled: false,
    }));
    setActiveLessonNumber(null);
    setActiveView('dashboard');
    window.location.hash = '#/';
  }, []);

  const handleSaveBlend = useCallback((courseIds: string[], startNow = false) => {
    const unique = Array.from(new Set(courseIds)).filter((id) =>
      COURSES.some((c) => c.id === id)
    );
    if (unique.length < 2) return;
    setProgress((prev) => ({
      ...prev,
      blendCourseIds: unique,
      blendEnabled: true,
      activeCourseId: unique[0],
    }));
    if (startNow) {
      setProgress((prev) => {
        const doneSet = new Set(prev.completedCheckpoints ?? []);
        let syncStop = 1;
        for (let s = 1; s <= TOTAL_STOPS; s++) {
          if (!unique.every((id) => doneSet.has(`${id}:L${s}`))) {
            syncStop = s;
            break;
          }
        }
        setActiveBlendStop(syncStop);
        return prev;
      });
      setActiveView('blend');
      window.scrollTo(0, 0);
    }
  }, []);

  const handleSaveBlendPreset = useCallback((name: string, courseIds: string[]) => {
    const cleanIds = Array.from(new Set(courseIds)).filter((id) =>
      COURSES.some((c) => c.id === id)
    );
    if (cleanIds.length < 2) return;
    const preset: BlendPreset = {
      id: `preset-${Date.now().toString(36)}`,
      name: name.trim().slice(0, 24) || 'Saved Blend',
      courseIds: cleanIds,
    };
    setProgress((prev) => ({
      ...prev,
      blendPresets: [preset, ...(prev.blendPresets ?? [])].slice(0, 12),
    }));
  }, []);

  const handleDeleteBlendPreset = useCallback((presetId: string) => {
    setProgress((prev) => ({
      ...prev,
      blendPresets: (prev.blendPresets ?? []).filter((p) => p.id !== presetId),
    }));
  }, []);

  const handleDisableBlend = useCallback(() => {
    setProgress((prev) => ({...prev, blendEnabled: false}));
  }, []);

  const handleOpenBlendStop = useCallback(
    (stopNum?: number) => {
      const target = stopNum ?? blendSyncStop;
      setActiveBlendStop(Math.max(1, Math.min(TOTAL_STOPS, target)));
      setActiveView('blend');
      window.scrollTo(0, 0);
    },
    [blendSyncStop]
  );

  const handleCompleteBlendStop = useCallback(
    (stopNumber: number, stars: number, entries: BlendLessonEntry[]) => {
      if (entries.length === 0) return;
      const earnedXP = 25 + entries.length * 10;
      setProgress((prev) => {
        const cpList = [...(prev.completedCheckpoints ?? [])];
        const blendList = [...(prev.blendCompletedIds ?? [])];
        const nextStars = {...(prev.lessonStars ?? {})};
        entries.forEach(({course, lesson}) => {
          const id = `${course.id}:L${stopNumber}`;
          if (!cpList.includes(id)) {
            cpList.push(id);
          }
          if (!blendList.includes(id)) {
            blendList.push(id);
          }
          const prevStar = nextStars[lesson.id] ?? 0;
          nextStars[lesson.id] = Math.max(prevStar, stars);
        });
        const awarded = awardPracticeXP(prev, earnedXP, 4);
        return {
          ...awarded,
          completedCheckpoints: cpList,
          blendCompletedIds: blendList,
          lessonStars: nextStars,
        };
      });

      setDailyQuests((prev) =>
        recordDailyQuestEvent(prev, {
          stopsCompleted: 1,
          xpEarned: earnedXP,
        })
      );

      setMemoryVault((prev) => {
        let next = prev;
        entries.forEach(({course, lesson}) => {
          next = upsertLearnedItems(next, course.id, lesson.lessonNumber, lesson.teachItems);
        });
        return next;
      });
    },
    []
  );

  const handleAwardXP = useCallback((xp: number) => {
    setProgress((prev) => awardPracticeXP(prev, xp, 1));
    if (xp > 0) {
      setDailyQuests((prev) => recordDailyQuestEvent(prev, {xpEarned: xp}));
    }
  }, []);

  const handleClaimQuest = useCallback((questId: string, rewardXP: number) => {
    setDailyQuests((prev) => {
      if (prev.claimedIds.includes(questId)) return prev;
      return claimDailyQuest(prev, questId);
    });
    setProgress((prev) => awardPracticeXP(prev, rewardXP, 1));
  }, []);

  const handleReviewMemory = useCallback(
    (entryId: string, rating: MemoryRating | boolean) => {
      setMemoryVault((prev) => reviewMemoryEntry(prev, entryId, rating));
      setDailyQuests((prev) => recordDailyQuestEvent(prev, {memoryReviewed: 1}));
    },
    []
  );

  const handleToggleBookmark = useCallback(
    (item: MemoryItemSeed) => {
      setMemoryVault((prev) => toggleBookmarkEntry(prev, activeCourse.id, item));
    },
    [activeCourse.id]
  );

  const handleToggleBookmarkForCourse = useCallback(
    (courseId: string, item: MemoryItemSeed) => {
      setMemoryVault((prev) => toggleBookmarkEntry(prev, courseId, item));
    },
    []
  );

  const handleRecordTrickyWord = useCallback((courseId: string, term: string) => {
    const key = `${courseId}::${term}`;
    setProgress((prev) => {
      const existing = prev.trickyItemIds ?? [];
      if (existing.includes(key)) return prev;
      return {...prev, trickyItemIds: [...existing, key]};
    });
  }, []);

  const handleClearTrickyWord = useCallback((courseId: string, term: string) => {
    const key = `${courseId}::${term}`;
    setProgress((prev) => ({
      ...prev,
      trickyItemIds: (prev.trickyItemIds ?? []).filter((id) => id !== key),
    }));
  }, []);

  const handleClearAllTrickyForCourse = useCallback((courseId: string) => {
    const prefix = `${courseId}::`;
    setProgress((prev) => ({
      ...prev,
      trickyItemIds: (prev.trickyItemIds ?? []).filter((id) => !id.startsWith(prefix)),
    }));
  }, []);

  const handleSaveNote = useCallback(
    (item: MemoryItemSeed, note: string) => {
      setMemoryVault((prev) => updatePersonalNote(prev, activeCourse.id, item, note));
    },
    [activeCourse.id]
  );

  const handleSeedStarterDeck = useCallback(
    (items: MemoryItemSeed[]) => {
      setMemoryVault((prev) => seedStarterMemoryDeck(prev, activeCourse.id, items));
    },
    [activeCourse.id]
  );

  const handleCompleteLesson = useCallback(
    (lesson: DeepLesson, stars: number, timedBonusXP = 0) => {
      let newlyUnlocked = false;
      let earnedTotalXP = 0;
      setProgress((prev) => {
        const cpList = prev.completedCheckpoints ?? [];
        const already = cpList.includes(lesson.id);
        if (!already) newlyUnlocked = true;
        const baseXP =
          lesson.lessonKind === 'capstone'
            ? 50
            : lesson.lessonKind === 'checkpoint'
            ? 35
            : lesson.lessonKind === 'revision'
            ? 25
            : 20;
        earnedTotalXP = (already ? 5 : baseXP) + timedBonusXP;
        const awarded = awardPracticeXP(prev, earnedTotalXP, 3);
        const nextCheckpoints = already ? cpList : [...cpList, lesson.id];
        const prevStars = prev.lessonStars?.[lesson.id] ?? 0;
        return {
          ...awarded,
          completedCheckpoints: nextCheckpoints,
          lessonStars: {
            ...(prev.lessonStars ?? {}),
            [lesson.id]: Math.max(prevStars, stars),
          },
        };
      });

      setDailyQuests((prev) =>
        recordDailyQuestEvent(prev, {
          stopsCompleted: 1,
          xpEarned: earnedTotalXP || 20,
        })
      );

      if (newlyUnlocked) {
        setJustUnlockedLesson(lesson.lessonNumber + 1);
      }

      setMemoryVault((prev) =>
        upsertLearnedItems(prev, activeCourse.id, lesson.lessonNumber, lesson.teachItems)
      );
    },
    [activeCourse.id]
  );

  const handleCompleteSideQuest = useCallback((sideQuestId: string, xpGain: number) => {
    setProgress((prev) => {
      const doneList = prev.completedSideQuests ?? [];
      if (doneList.includes(sideQuestId)) return prev;
      const awarded = awardPracticeXP(prev, xpGain, 1);
      return {
        ...awarded,
        completedSideQuests: [...doneList, sideQuestId],
      };
    });
    if (xpGain > 0) {
      setDailyQuests((prev) => recordDailyQuestEvent(prev, {xpEarned: xpGain}));
    }
  }, []);

  const handleDownloadPack = useCallback(async (course: LanguageCourse) => {
    setDownloadingId(course.id);
    setDownloadProgress(0);
    try {
      await downloadCoursePack(course, (pct) => setDownloadProgress(pct));
      setDownloadedIds((prev) => (prev.includes(course.id) ? prev : [...prev, course.id]));
    } finally {
      setDownloadingId(null);
      setDownloadProgress(0);
    }
  }, []);

  const handleDownloadAllPacks = useCallback(async () => {
    setSavingAllPacks(true);
    setDownloadProgress(0);
    try {
      const ids = await saveAllCoursePacks(COURSES, (pct) => setDownloadProgress(pct));
      setDownloadedIds(ids);
    } finally {
      setSavingAllPacks(false);
      setDownloadProgress(0);
    }
  }, []);

  const handleRemovePack = useCallback(async (courseId: string) => {
    await removeCoursePack(courseId);
    setDownloadedIds((prev) => prev.filter((id) => id !== courseId));
  }, []);

  const handleExportBackup = useCallback(() => {
    const today = getTodayDateKey();
    const updated = {...progress, lastBackupDate: today};
    setProgress(updated);
    exportOfflineBackup(updated, memoryVault);
  }, [progress, memoryVault]);

  const handleImportBackup = useCallback((rawText: string): boolean => {
    const bundle = parseOfflineBackup(rawText);
    if (!bundle) return false;
    setProgress(bundle.progress);
    setMemoryVault(bundle.memoryVault);
    return true;
  }, []);

  const handleUpdateReminders = useCallback(
    (patch: Partial<UserProgressState['reminders']>) => {
      setProgress((prev) => ({
        ...prev,
        reminders: {...prev.reminders, ...patch},
      }));
    },
    []
  );

  const handleResetProgress = useCallback(() => {
    setProgress(createInitialProgress());
    setMemoryVault({});
    setActiveLessonNumber(null);
    setActiveView('dashboard');
    window.location.hash = '#/';
  }, []);

  const completedLessonIds = progress.completedCheckpoints ?? [];
  const activeCourseTrickyTerms = useMemo(() => {
    const prefix = `${activeCourse.id}::`;
    return (progress.trickyItemIds ?? [])
      .filter((id) => id.startsWith(prefix))
      .map((id) => id.slice(prefix.length));
  }, [activeCourse.id, progress.trickyItemIds]);
  const completedCourseStopsCount = useMemo(() => {
    const doneSet = new Set(completedLessonIds);
    return lessons.filter((l) => doneSet.has(l.id)).length;
  }, [lessons, completedLessonIds]);

  const isLessonView = activeView === 'lesson';
  const isBlendView = activeView === 'blend';

  return (
    <div
      className={
        isLessonView
          ? 'relative h-[100dvh] w-full overflow-hidden bg-[#F4F6FA] text-slate-900 flex flex-col'
          : 'relative min-h-screen w-full overflow-x-hidden bg-[#F4F6FA] text-slate-900 flex flex-col'
      }
    >
      {/* Unified Course-Reactive Atmospheric Canvas behind Header & Main */}
      {activeView === 'dashboard' && (
        <div
          className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
          style={{
            backgroundImage: `${dashboardTheme.meshStyle}, ${dashboardAtmosphere.tintMesh}`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Clean Single-Row Editorial Header with Icon Controls — Visible on Dashboard */}
      {activeView === 'dashboard' && (
        <header className="relative z-30 pt-3 sm:pt-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto h-11 flex items-center justify-between gap-4">
            {/* Editorial Wordmark */}
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
            >
              Monolingua
            </button>

            {/* Compact Single-Row Icon Actions: Lexicon, Road Map, Memory Review, Settings */}
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1 p-1 rounded-full bg-white/92 backdrop-blur-2xl ring-1 ring-slate-900/[0.06] shadow-[0_10px_28px_rgba(15,23,42,0.07)] shrink-0"
            >
              <button
                type="button"
                onClick={() => setDictionaryOpen(true)}
                aria-label="Offline Lexicon"
                title="Offline Lexicon (/)"
                className="group w-9 h-9 rounded-full flex items-center justify-center text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer shrink-0"
              >
                <BookOpen className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" />
              </button>

              <button
                type="button"
                onClick={() => navigateTo('map')}
                aria-label="Road Map"
                title="Road Map"
                className="group w-9 h-9 rounded-full flex items-center justify-center text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer shrink-0"
              >
                <MapIcon className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" />
              </button>

              <button
                type="button"
                onClick={() => navigateTo('memory')}
                aria-label={`Memory Review (${retentionStats.dueCount} due)`}
                title={`Memory Review (${retentionStats.dueCount} due)`}
                className="group relative w-9 h-9 rounded-full flex items-center justify-center text-slate-700 hover:bg-sky-50 hover:text-sky-700 cursor-pointer shrink-0"
              >
                <Brain className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" />
                {retentionStats.dueCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-sky-600 text-white text-[9px] font-mono font-bold flex items-center justify-center tabular-nums shadow-xs">
                    {retentionStats.dueCount}
                  </span>
                )}
              </button>

              <span aria-hidden="true" className="w-px h-4 bg-slate-200/80 mx-0.5" />

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
                title="Settings"
                className="group w-9 h-9 rounded-full bg-slate-950 text-white hover:bg-emerald-600 flex items-center justify-center cursor-pointer shrink-0 shadow-xs"
              >
                <Settings className="w-[17px] h-[17px] transition-transform duration-300 group-hover:rotate-45" />
              </button>
            </nav>
          </div>
        </header>
      )}

      {/* Active Workspace View */}
      <main
        className={
          isLessonView
            ? 'relative z-10 flex-1 min-h-0 min-w-0 overflow-hidden'
            : 'relative z-10 flex-1 min-w-0'
        }
      >
        <div
          key={activeView}
          className={isLessonView ? 'h-full w-full animate-view-enter' : 'w-full animate-view-enter'}
        >
          {activeView === 'dashboard' && (
            <DashboardView
              course={activeCourse}
              lessons={lessons}
              completedLessonIds={completedLessonIds}
              progress={progress}
              memoryVault={memoryVault}
              downloadedIds={downloadedIds}
              dailyQuests={dailyQuests}
              blendEnabled={blendEnabled}
              blendCourses={blendCourses}
              blendSyncStop={blendSyncStop}
              blendPresets={progress.blendPresets ?? []}
              onSaveBlend={handleSaveBlend}
              onSaveBlendPreset={handleSaveBlendPreset}
              onDeleteBlendPreset={handleDeleteBlendPreset}
              onDisableBlend={handleDisableBlend}
              onStartBlendStop={() => handleOpenBlendStop(blendSyncStop)}
              onStartRoadMap={() => navigateTo('map')}
              onStartLessonDirect={(lesson) => navigateTo('lesson', lesson.lessonNumber)}
              onOpenMemoryReview={() => navigateTo('memory')}
              onOpenDictionary={() => setDictionaryOpen(true)}
              onOpenSettings={() => setSettingsOpen(true)}
              onSelectCourse={handleSelectCourse}
              onAwardXP={handleAwardXP}
              onClaimQuest={handleClaimQuest}
            />
          )}

          {activeView === 'map' && (
            <RoadMapView
              course={activeCourse}
              lessons={lessons}
              completedLessonIds={completedLessonIds}
              blendCompletedIds={progress.blendCompletedIds ?? []}
              lessonStars={progress.lessonStars ?? {}}
              completedSideQuests={progress.completedSideQuests ?? []}
              memoryVault={memoryVault}
              justUnlockedLesson={justUnlockedLesson}
              freeExploreMode={freeExploreMode}
              onClearUnlockSweep={() => setJustUnlockedLesson(null)}
              onCompleteSideQuest={handleCompleteSideQuest}
              onOpenMemoryReview={() => navigateTo('memory')}
              onOpenLesson={(lesson) => navigateTo('lesson', lesson.lessonNumber)}
              onBackToDashboard={() => navigateTo('dashboard')}
            />
          )}

          {activeView === 'lesson' && activeLesson && (
            <LessonTabView
              course={activeCourse}
              lesson={activeLesson}
              totalCourseStops={lessons.length}
              completedCourseStopsCount={completedCourseStopsCount}
              hasPrevLesson={activeLesson.lessonNumber > 1}
              hasNextLesson={activeLesson.lessonNumber < lessons.length}
              alreadyCompleted={completedLessonIds.includes(activeLesson.id)}
              dueMemoryItems={dueMemoryItems}
              memoryVault={memoryVault}
              backLabel="Dashboard"
              onBack={() => navigateTo('dashboard')}
              onBackToRoad={() => navigateTo('map')}
              onAwardXP={handleAwardXP}
              onReviewMemory={handleReviewMemory}
              onToggleBookmark={handleToggleBookmark}
              onSaveNote={handleSaveNote}
              onRecordTrickyWord={(term) => handleRecordTrickyWord(activeCourse.id, term)}
              onCompleteLesson={handleCompleteLesson}
              onOpenPrevLesson={() =>
                navigateTo('lesson', Math.max(1, activeLesson.lessonNumber - 1))
              }
              onOpenNextLesson={() => navigateTo('lesson', activeLesson.lessonNumber + 1)}
            />
          )}

          {activeView === 'blend' && activeBlendEntries.length >= 2 && (
            <BlendLessonView
              entries={activeBlendEntries}
              stopNumber={activeBlendStop}
              totalStops={TOTAL_STOPS}
              completedLessonIds={completedLessonIds}
              fontScale={progress.lessonFontScale ?? 'md'}
              showPhonetics={progress.showPhonetics !== false}
              dailyPace={progress.dailyPace ?? 'steady'}
              memoryVault={memoryVault}
              onToggleBookmarkForCourse={handleToggleBookmarkForCourse}
              onRecordTrickyWord={handleRecordTrickyWord}
              onBack={() => navigateTo('dashboard')}
              onAwardXP={handleAwardXP}
              onCompleteBlendStop={handleCompleteBlendStop}
              onOpenPrevStop={() => handleOpenBlendStop(Math.max(1, activeBlendStop - 1))}
              onOpenNextStop={() =>
                handleOpenBlendStop(Math.min(TOTAL_STOPS, activeBlendStop + 1))
              }
            />
          )}

          {activeView === 'memory' && (
            <MemoryReviewView
              course={activeCourse}
              lessons={lessons}
              memoryVault={memoryVault}
              trickyTerms={activeCourseTrickyTerms}
              onClearTrickyWord={(term) => handleClearTrickyWord(activeCourse.id, term)}
              onClearAllTricky={() => handleClearAllTrickyForCourse(activeCourse.id)}
              onReviewEntry={handleReviewMemory}
              onToggleBookmark={handleToggleBookmark}
              onSaveNote={handleSaveNote}
              onSeedStarterDeck={handleSeedStarterDeck}
              onAwardXP={handleAwardXP}
              onBackToDashboard={() => navigateTo('dashboard')}
              onStartRoadMap={() => navigateTo('map')}
            />
          )}
        </div>
      </main>

      <DictionaryModal
        open={dictionaryOpen}
        course={activeCourse}
        lessons={lessons}
        memoryVault={memoryVault}
        onToggleBookmark={handleToggleBookmark}
        onJumpToLesson={(lessonNum) => navigateTo('lesson', lessonNum)}
        onClose={() => setDictionaryOpen(false)}
      />

      <SettingsDrawer
        open={settingsOpen}
        progress={progress}
        freeExploreMode={freeExploreMode}
        downloadedIds={downloadedIds}
        downloadingId={downloadingId}
        downloadProgress={downloadProgress}
        savingAllPacks={savingAllPacks}
        onClose={() => setSettingsOpen(false)}
        onSelectCourse={handleSelectCourse}
        onToggleFreeExplore={() => setFreeExploreMode((v) => !v)}
        onDownloadPack={handleDownloadPack}
        onDownloadAllPacks={handleDownloadAllPacks}
        onRemovePack={handleRemovePack}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onUpdateReminders={handleUpdateReminders}
        onTogglePhonetics={() =>
          setProgress((prev) => ({
            ...prev,
            showPhonetics: prev.showPhonetics === false,
          }))
        }
        onChangeFontScale={(scale) => {
          try {
            localStorage.setItem('lesson_font_scale', scale);
          } catch {
            // ignore
          }
          setProgress((prev) => ({
            ...prev,
            lessonFontScale: scale,
          }));
        }}
        onChangeDailyPace={(pace) =>
          setProgress((prev) => ({
            ...prev,
            dailyPace: pace,
          }))
        }
        onResetProgress={handleResetProgress}
      />

      {!isLessonView && !isBlendView && <OfflineIndicator />}
    </div>
  );
}

