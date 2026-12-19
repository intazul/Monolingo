import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bell,
  Check,
  Download,
  Globe,
  HardDrive,
  Lock,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  Unlock,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {COURSES, getCourseById} from '../data/courses';
import {buildDeepLessons} from '../data/deepLessons';
import {TOTAL_CHAPTERS, TOTAL_STOPS} from '../data/vocabTypes';
import type {LanguageCourse, UserProgressState} from '../types/curriculum';
import {
  getAudioEngineStatus,
  getAudioPrefs,
  precacheCourseAudioClips,
  setAudioPrefs,
  type AudioMode,
} from '../utils/audioSpeech';
import {clearAudioCache, getAudioCacheStats} from '../utils/offlineAudioSynth';
import {sendLocalPushNotification} from '../utils/storage';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsDrawerProps {
  open: boolean;
  progress: UserProgressState;
  freeExploreMode: boolean;
  downloadedIds: string[];
  downloadingId: string | null;
  downloadProgress: number;
  savingAllPacks: boolean;
  onClose: () => void;
  onSelectCourse: (courseId: string) => void;
  onToggleFreeExplore: () => void;
  onDownloadPack: (course: LanguageCourse) => void;
  onDownloadAllPacks: () => void;
  onRemovePack: (courseId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawText: string) => boolean;
  onUpdateReminders: (patch: Partial<UserProgressState['reminders']>) => void;
  onResetProgress: () => void;
}

type SettingsCategory = 'languages' | 'offline' | 'study' | 'backup';
type FamilyFilter = 'all' | 'european' | 'asian' | 'south-asian' | 'global';

const FAMILY_GROUPS: Record<Exclude<FamilyFilter, 'all'>, string[]> = {
  european: [
    'spanish', 'french', 'german', 'italian', 'portuguese', 'russian',
    'dutch', 'greek', 'swedish', 'polish', 'norwegian',
    'ukrainian', 'czech', 'finnish', 'romanian',
  ],
  asian: ['japanese', 'mandarin', 'korean', 'vietnamese', 'indonesian', 'thai'],
  'south-asian': ['bangla', 'hindi', 'urdu'],
  global: ['english', 'arabic', 'turkish', 'swahili', 'persian', 'hebrew'],
};

const FAMILY_FILTERS: {id: FamilyFilter; label: string}[] = [
  {id: 'all', label: 'All'},
  {id: 'european', label: 'European'},
  {id: 'asian', label: 'East & SE Asia'},
  {id: 'south-asian', label: 'South Asia'},
  {id: 'global', label: 'Global & Pro'},
];

const COURSE_SWATCHES = [
  'bg-emerald-50/80 hover:bg-emerald-100/80 ring-emerald-200/50',
  'bg-sky-50/80 hover:bg-sky-100/80 ring-sky-200/50',
  'bg-amber-50/80 hover:bg-amber-100/80 ring-amber-200/50',
  'bg-rose-50/80 hover:bg-rose-100/80 ring-rose-200/50',
  'bg-teal-50/80 hover:bg-teal-100/80 ring-teal-200/50',
  'bg-indigo-50/80 hover:bg-indigo-100/80 ring-indigo-200/50',
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  progress,
  freeExploreMode,
  downloadedIds,
  downloadingId,
  downloadProgress,
  savingAllPacks,
  onClose,
  onSelectCourse,
  onToggleFreeExplore,
  onDownloadPack,
  onDownloadAllPacks,
  onRemovePack,
  onExportBackup,
  onImportBackup,
  onUpdateReminders,
  onResetProgress,
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('languages');
  const [familyFilter, setFamilyFilter] = useState<FamilyFilter>('all');
  const [courseQuery, setCourseQuery] = useState('');
  const [vaultQuery, setVaultQuery] = useState('');
  const [notifMessage, setNotifMessage] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioMode>(() => getAudioPrefs().mode);
  const [audioCacheStats, setAudioCacheStats] = useState<{count: number; totalKB: number}>({
    count: 0,
    totalKB: 0,
  });
  const [cachingAudio, setCachingAudio] = useState(false);
  const [audioCachePct, setAudioCachePct] = useState(0);
  const [audioCacheMsg, setAudioCacheMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeCourse = useMemo(
    () => getCourseById(progress.activeCourseId),
    [progress.activeCourseId]
  );

  const audioEngineInfo = useMemo(
    () => getAudioEngineStatus(activeCourse.speechLang),
    [activeCourse.speechLang]
  );

  useEffect(() => {
    if (open && activeCategory === 'offline') {
      void getAudioCacheStats().then(setAudioCacheStats);
    }
  }, [open, activeCategory]);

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
      }, 210);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return COURSES.filter((c) => {
      if (familyFilter !== 'all' && !FAMILY_GROUPS[familyFilter].includes(c.id)) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [courseQuery, familyFilter]);

  const filteredVaultCourses = useMemo(() => {
    const q = vaultQuery.trim().toLowerCase();
    if (!q) return COURSES;
    return COURSES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [vaultQuery]);

  if (!rendered) return null;

  const handleToggleReminders = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage('Browser notifications are unavailable on this device.');
      return;
    }

    try {
      if (Notification.permission === 'granted') {
        const next = !progress.reminders.enabled;
        onUpdateReminders({enabled: next});
        setNotifMessage(
          next ? `Daily reminder active for ${progress.reminders.time}.` : 'Reminders paused.'
        );
        return;
      }

      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateReminders({enabled: true});
        await sendLocalPushNotification(
          'Monolingua Reminders Ready',
          `Daily practice reminder set for ${progress.reminders.time}.`
        );
        setNotifMessage(`Daily reminder enabled at ${progress.reminders.time}.`);
      } else {
        setNotifMessage('Notification permission was declined.');
      }
    } catch {
      setNotifMessage('Notifications are blocked in this preview frame.');
    }
  };

  const handleTestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage('Notifications unavailable.');
      return;
    }
    try {
      if (Notification.permission !== 'granted') {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          setNotifMessage('Please allow notifications first.');
          return;
        }
      }
      const sent = await sendLocalPushNotification(
        'Monolingua Daily Reminder',
        `Keep your ${progress.streakDays}-day streak alive on your ${TOTAL_STOPS}-stop path.`
      );
      setNotifMessage(sent ? 'Test notification sent.' : 'Preview frame blocked OS popup.');
    } catch {
      setNotifMessage('Preview frame blocked notifications.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportBackup(text);
      setBackupMessage(
        ok
          ? 'Offline backup restored successfully.'
          : 'Could not read that file—choose a Monolingua backup JSON.'
      );
    };
    reader.onerror = () => {
      setBackupMessage('Could not read that backup file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const categories: {id: SettingsCategory; label: string; icon: React.ReactNode}[] = [
    {id: 'languages', label: 'Languages', icon: <Globe className="w-3.5 h-3.5 shrink-0" />},
    {id: 'offline', label: 'Offline', icon: <HardDrive className="w-3.5 h-3.5 shrink-0" />},
    {id: 'study', label: 'Study', icon: <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />},
    {id: 'backup', label: 'Backup', icon: <Shield className="w-3.5 h-3.5 shrink-0" />},
  ];

  const allSavedOffline = downloadedIds.length === COURSES.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs ${
        closing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md bg-[#F7F9FC] h-full flex flex-col shadow-[0_24px_80px_rgba(15,23,42,0.28)] ${
          closing ? 'animate-drawer-out' : 'animate-drawer-in'
        }`}
      >
        {/* Top Drawer Header */}
        <div className="shrink-0 bg-white/95 backdrop-blur-xl px-5 pt-5 pb-4 shadow-[0_1px_0_rgba(15,23,42,0.06)] space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold tracking-tight text-slate-950">
                Studio Settings
              </h2>
              <p className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5 truncate">
                {activeCourse.name} · {COURSES.length} Languages · {TOTAL_STOPS} Stops
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="group w-9 h-9 rounded-full bg-slate-100 text-slate-600 hover:text-slate-950 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
            </button>
          </div>

          {/* Dedicated Offline Languages Quick Button inside Settings */}
          <button
            type="button"
            onClick={() => setActiveCategory('offline')}
            className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer ring-1 ${
              activeCategory === 'offline'
                ? 'bg-slate-950 text-white ring-slate-950 shadow-sm'
                : 'bg-emerald-50/85 hover:bg-emerald-100/80 text-slate-900 ring-emerald-200/70'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  activeCategory === 'offline'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                <HardDrive className="w-4 h-4" />
              </span>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold truncate">Offline Languages Vault</div>
                <div
                  className={`text-[10px] font-mono tabular-nums truncate ${
                    activeCategory === 'offline' ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  {downloadedIds.length}/{COURSES.length} saved on device
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                activeCategory === 'offline'
                  ? 'bg-white/15 text-white'
                  : 'bg-white text-emerald-800 shadow-2xs'
              }`}
            >
              {allSavedOffline ? 'All Ready' : 'Manage'}
            </span>
          </button>

          {/* Segmented Sub-Category Tabs */}
          <div
            role="tablist"
            aria-label="Settings categories"
            className="grid grid-cols-4 gap-1 p-1 rounded-full bg-slate-100 ring-1 ring-slate-900/[0.04]"
          >
            {categories.map((cat) => {
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                    selected
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {cat.icon}
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Sub-Category Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* SUB-CATEGORY 1: LANGUAGES */}
          {activeCategory === 'languages' && (
            <div key="cat-languages" className="space-y-5 animate-panel-reveal">
              {/* Sub-section 1A: Active Language Overview */}
              <section className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>Active Study Track</span>
                  <span>CEFR A1–C2</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-950 text-white shadow-[0_12px_30px_rgba(15,23,42,0.16)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold truncate">
                      {activeCourse.name}
                    </div>
                    <div className="text-xs text-slate-300 truncate">
                      {activeCourse.nativeName} · {TOTAL_CHAPTERS} Chapters · {TOTAL_STOPS} Stops
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                    {downloadedIds.includes(activeCourse.id) ? 'Offline Ready' : 'Active'}
                  </span>
                </div>
              </section>

              {/* Sub-section 1B: Browse & Switch Languages */}
              <section className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>Course Directory ({COURSES.length})</span>
                  <span>{filteredCourses.length} shown</span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={courseQuery}
                    onChange={(e) => setCourseQuery(e.target.value)}
                    placeholder={`Search ${COURSES.length} languages…`}
                    aria-label="Search language courses"
                    className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-white ring-1 ring-slate-900/[0.06] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                  {courseQuery && (
                    <button
                      type="button"
                      onClick={() => setCourseQuery('')}
                      aria-label="Clear language search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {FAMILY_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFamilyFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        familyFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 hover:text-slate-950 ring-1 ring-slate-900/[0.05]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {filteredCourses.map((course, idx) => {
                    const selected = course.id === progress.activeCourseId;
                    const saved = downloadedIds.includes(course.id);
                    const swatch = COURSE_SWATCHES[idx % COURSE_SWATCHES.length];

                    return (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => {
                          onSelectCourse(course.id);
                          onClose();
                        }}
                        className={`p-3 rounded-2xl text-left transition-all cursor-pointer ring-1 ${
                          selected
                            ? 'bg-slate-900 text-white ring-slate-900 shadow-sm'
                            : `${swatch} text-slate-900`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{course.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div
                          className={`text-[11px] truncate mt-0.5 ${
                            selected ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {course.nativeName}
                        </div>
                        <div
                          className={`text-[10px] font-mono mt-1 tabular-nums ${
                            selected ? 'text-emerald-300' : 'text-slate-500'
                          }`}
                        >
                          {saved ? 'Saved offline' : `${(course.packSizeKB / 1024).toFixed(1)} MB`}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {filteredCourses.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-3">
                    No languages matched “{courseQuery}”.
                  </p>
                )}
              </section>
            </div>
          )}

          {/* SUB-CATEGORY 2: OFFLINE LANGUAGES & APP INSTALL */}
          {activeCategory === 'offline' && (
            <div key="cat-offline" className="space-y-5 animate-panel-reveal">
              {/* Sub-section 2A: Bulk Offline Download & PWA Install */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>Device Vault & App Install</span>
                  <span className="tabular-nums">
                    {downloadedIds.length}/{COURSES.length} saved
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.05)] space-y-3">
                  <button
                    type="button"
                    disabled={savingAllPacks || allSavedOffline}
                    onClick={onDownloadAllPacks}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-50 disabled:text-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    {allSavedOffline ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>All {COURSES.length} Offline Languages Saved</span>
                      </>
                    ) : savingAllPacks ? (
                      <span>Saving Offline Languages ({downloadProgress}%)…</span>
                    ) : (
                      <>
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Save All {COURSES.length} Offline Languages</span>
                      </>
                    )}
                  </button>

                  {savingAllPacks && (
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{width: `${downloadProgress}%`}}
                      />
                    </div>
                  )}

                  <div className="pt-1 border-t border-slate-100">
                    <PWAInstallButton />
                  </div>
                </div>
              </section>

              {/* Sub-section 2A-2: 100% Offline Audio Engine & Clip Cache */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>Offline Audio Engine</span>
                  <span className="tabular-nums">
                    {audioCacheStats.count} clips · {audioCacheStats.totalKB} KB
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.05)] space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-sky-50 text-sky-800 flex items-center justify-center shrink-0">
                      <Volume2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-950">
                        {audioEngineInfo.label}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                        {audioEngineInfo.detail}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100">
                    {(
                      [
                        {id: 'auto', label: 'Auto'},
                        {id: 'offline', label: 'Offline Synth'},
                        {id: 'native', label: 'Device Voice'},
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setAudioMode(m.id);
                          setAudioPrefs({mode: m.id});
                        }}
                        className={`py-1.5 px-2 rounded-full text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          audioMode === m.id
                            ? 'bg-slate-950 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cachingAudio}
                      onClick={async () => {
                        setCachingAudio(true);
                        setAudioCachePct(0);
                        setAudioCacheMsg(null);
                        try {
                          const lessons = buildDeepLessons(activeCourse);
                          const clips = lessons.slice(0, 30).flatMap((l) =>
                            l.teachItems.map((it) => ({text: it.term, phonetic: it.phonetic}))
                          );
                          const added = await precacheCourseAudioClips(
                            activeCourse.speechLang,
                            clips,
                            setAudioCachePct
                          );
                          const stats = await getAudioCacheStats();
                          setAudioCacheStats(stats);
                          setAudioCacheMsg(
                            added > 0
                              ? `Cached ${added} new offline audio clips for ${activeCourse.name}.`
                              : `${activeCourse.name} core audio clips are already cached offline.`
                          );
                        } finally {
                          setCachingAudio(false);
                        }
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-slate-950 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {cachingAudio
                          ? `Caching Audio (${audioCachePct}%)…`
                          : `Cache ${activeCourse.name.split(' ')[0]} Audio`}
                      </span>
                    </button>
                    {audioCacheStats.count > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await clearAudioCache();
                          setAudioCacheStats({count: 0, totalKB: 0});
                          setAudioCacheMsg('Cleared cached offline audio clips.');
                        }}
                        title="Clear cached audio clips"
                        className="p-2.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {audioCacheMsg && (
                    <p className="text-[11px] text-emerald-800 font-medium">{audioCacheMsg}</p>
                  )}
                </div>
              </section>

              {/* Sub-section 2B: Individual Language Pack Storage */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>Per-Language Offline Packs</span>
                  <span>IndexedDB Local</span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={vaultQuery}
                    onChange={(e) => setVaultQuery(e.target.value)}
                    placeholder="Filter offline language packs…"
                    aria-label="Filter offline packs"
                    className="w-full pl-9 pr-8 py-2 rounded-2xl bg-white ring-1 ring-slate-900/[0.06] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                  {vaultQuery && (
                    <button
                      type="button"
                      onClick={() => setVaultQuery('')}
                      aria-label="Clear vault search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="rounded-2xl bg-white ring-1 ring-slate-900/[0.05] p-2 space-y-1.5 max-h-[340px] overflow-y-auto">
                  {filteredVaultCourses.map((course) => {
                    const saved = downloadedIds.includes(course.id);
                    const isBusy = downloadingId === course.id;
                    return (
                      <div
                        key={course.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100/80 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {course.name} · <span className="font-normal text-slate-500">{course.nativeName}</span>
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500">
                            {(course.packSizeKB / 1024).toFixed(1)} MB · {TOTAL_STOPS} stops
                          </div>
                        </div>

                        {isBusy ? (
                          <span className="text-xs font-mono tabular-nums text-sky-600 font-semibold shrink-0">
                            {downloadProgress}%
                          </span>
                        ) : saved ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Saved
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemovePack(course.id)}
                              aria-label={`Remove ${course.name} pack`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadPack(course)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white ring-1 ring-slate-900/[0.08] hover:bg-slate-900 hover:text-white text-[11px] font-semibold text-slate-800 transition-colors cursor-pointer shrink-0"
                          >
                            <Download className="w-3 h-3" />
                            <span>Save</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* SUB-CATEGORY 3: STUDY & REMINDERS */}
          {activeCategory === 'study' && (
            <div key="cat-study" className="space-y-5 animate-panel-reveal">
              {/* Sub-section 3A: Road Map Progression */}
              <section className="space-y-2.5">
                <div className="text-[11px] font-mono text-slate-500 px-1">
                  Path & Lesson Access
                </div>
                <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      Sequential Lesson Lock
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                      {freeExploreMode
                        ? `Free explore active—all ${TOTAL_STOPS} stops and checkpoints stay unlocked.`
                        : 'Guided mode—future stops unlock as you master each lesson.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleFreeExplore}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 cursor-pointer min-h-[36px] whitespace-nowrap ${
                      freeExploreMode
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-800 hover:bg-emerald-50 hover:text-emerald-800'
                    }`}
                  >
                    {freeExploreMode ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>All Open</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Guided</span>
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Sub-section 3B: Daily Practice Reminders & XP Goal */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 px-1">
                  <Bell className="w-3.5 h-3.5 text-amber-600" />
                  <span>Daily Goal & Notifications</span>
                </div>

                <div className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="settings-time" className="text-xs font-semibold text-slate-700">
                      Reminder Time
                    </label>
                    <input
                      id="settings-time"
                      type="time"
                      value={progress.reminders.time}
                      onChange={(e) => onUpdateReminders({time: e.target.value})}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700">Daily XP Goal</span>
                    <div className="flex gap-1.5">
                      {[30, 50, 100].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => onUpdateReminders({dailyGoalXP: g})}
                          className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold cursor-pointer ${
                            progress.reminders.dailyGoalXP === g
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {g} XP
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleToggleReminders}
                      className="flex-1 px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer min-h-[36px] whitespace-nowrap"
                    >
                      {progress.reminders.enabled ? 'Pause Reminders' : 'Enable Reminders'}
                    </button>
                    <button
                      type="button"
                      onClick={handleTestNotification}
                      className="px-3.5 py-2 rounded-full bg-slate-100 text-xs font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer min-h-[36px] whitespace-nowrap"
                    >
                      Test Alert
                    </button>
                  </div>

                  {notifMessage && <p className="text-xs text-slate-600">{notifMessage}</p>}
                </div>
              </section>
            </div>
          )}

          {/* SUB-CATEGORY 4: BACKUP & RESET */}
          {activeCategory === 'backup' && (
            <div key="cat-backup" className="space-y-5 animate-panel-reveal">
              {/* Sub-section 4A: Export & Restore JSON */}
              <section className="space-y-2.5">
                <div className="text-[11px] font-mono text-slate-500 px-1">
                  Portable Local Backups
                </div>
                <div className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.04)] space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Save your XP, streaks, Memory Vault cards, and personal notes into a portable JSON file that works completely offline.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onExportBackup();
                        setBackupMessage('Offline backup JSON downloaded to your device.');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Export Backup</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>Restore Backup</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                  {backupMessage && <p className="text-xs text-emerald-700 font-medium">{backupMessage}</p>}
                </div>
              </section>

              {/* Sub-section 4B: Reset Local Data */}
              <section className="space-y-2.5">
                <div className="text-[11px] font-mono text-slate-500 px-1">
                  Reset Local Data
                </div>
                <div className="p-4 rounded-2xl bg-white ring-1 ring-slate-900/[0.05] shadow-[0_8px_24px_rgba(15,23,42,0.04)] space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Clear all XP, streaks, lesson checkpoints, and Memory Vault cards stored in this browser.
                  </p>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      Reset XP, Memory Vault & Progress
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">Confirm full reset?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetProgress();
                          setConfirmReset(false);
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes, Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
