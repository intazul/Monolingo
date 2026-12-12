import React, {useRef, useState} from 'react';
import {
  Bell,
  Check,
  Download,
  Globe,
  HardDrive,
  Lock,
  Search,
  Trash2,
  Unlock,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {COURSES} from '../data/courses';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import type {LanguageCourse, UserProgressState} from '../types/curriculum';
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

const COURSE_SWATCHES = [
  'bg-emerald-50/75 hover:bg-emerald-100/75',
  'bg-sky-50/75 hover:bg-sky-100/75',
  'bg-amber-50/75 hover:bg-amber-100/75',
  'bg-rose-50/75 hover:bg-rose-100/75',
  'bg-teal-50/75 hover:bg-teal-100/75',
  'bg-indigo-50/75 hover:bg-indigo-100/75',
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
  const isOnline = useOnlineStatus();
  const [notifMessage, setNotifMessage] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [courseQuery, setCourseQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const filteredCourses = COURSES.filter((c) => {
    const q = courseQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.nativeName.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q)
    );
  });

  const handleToggleReminders = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage('Browser notifications are unavailable on this device.');
      return;
    }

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
  };

  const handleTestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage('Notifications unavailable.');
      return;
    }
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setNotifMessage('Please allow notifications first.');
        return;
      }
    }
    const sent = await sendLocalPushNotification(
      'Monolingua Daily Reminder',
      `Keep your ${progress.streakDays}-day streak alive on your 216-stop path.`
    );
    setNotifMessage(sent ? 'Test notification sent.' : 'Preview frame blocked OS popup.');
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
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-[#FAFBFD] h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 flex items-center justify-between bg-slate-900 text-white">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">Offline Studio Settings</h2>
            <p className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span>
                {isOnline
                  ? '100% Offline-Ready · Local cache & fonts bundled.'
                  : 'Offline Mode Active · Running fully on device.'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-full text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Settings Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* 1. Offline Install & Full Device Vault */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <HardDrive className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Offline Device Storage</span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {downloadedIds.length}/{COURSES.length} saved
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)] space-y-3">
              <PWAInstallButton />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingAllPacks || downloadedIds.length === COURSES.length}
                  onClick={onDownloadAllPacks}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-50 disabled:text-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {downloadedIds.length === COURSES.length ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>All 16 Languages Saved</span>
                    </>
                  ) : savingAllPacks ? (
                    <span>Saving ({downloadProgress}%)…</span>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Save All 16 Offline</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setBackupMessage('Offline backup JSON downloaded to your device.');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export Backup</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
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

              {backupMessage && <p className="text-[11px] text-slate-600">{backupMessage}</p>}
            </div>
          </section>

          {/* 2. Select Language Course */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Globe className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Courses ({COURSES.length} · 216 Stops)</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500">A1–C2</span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={courseQuery}
                onChange={(e) => setCourseQuery(e.target.value)}
                placeholder="Search 16 offline languages…"
                aria-label="Search language courses"
                className="w-full pl-8 pr-8 py-2 rounded-full bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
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

            <div className="grid grid-cols-2 gap-2">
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
                    className={`p-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white shadow-sm'
                        : `${swatch} text-slate-900`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate">{course.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        selected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {course.nativeName}
                    </div>
                    <div
                      className={`text-[10px] font-mono mt-0.5 tabular-nums ${
                        selected ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {saved ? 'Saved on device' : `${(course.packSizeKB / 1024).toFixed(1)} MB`}
                    </div>
                  </button>
                );
              })}
            </div>
            {filteredCourses.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-2">
                No languages matched “{courseQuery}”.
              </p>
            )}
          </section>

          {/* 3. Road Map Locking Mode */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">Sequential Lesson Lock</h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {freeExploreMode
                    ? 'Free explore active—all 216 stops and checkpoints stay unlocked.'
                    : 'Guided mode—future stops unlock as you master each lesson.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleFreeExplore}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer min-h-[34px] whitespace-nowrap ${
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

          {/* 4. Individual Language Packs */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Language Pack Vault</h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                IndexedDB local
              </span>
            </div>

            <div className="rounded-2xl bg-slate-100/80 p-1.5 space-y-1 max-h-56 overflow-y-auto">
              {COURSES.map((course) => {
                const saved = downloadedIds.includes(course.id);
                const isBusy = downloadingId === course.id;
                return (
                  <div
                    key={course.id}
                    className="px-3 py-2 flex items-center justify-between gap-3 rounded-xl bg-white"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {course.name}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500">
                        {(course.packSizeKB / 1024).toFixed(1)} MB · 216 stops
                      </div>
                    </div>

                    {isBusy ? (
                      <span className="text-xs font-mono tabular-nums text-sky-600 font-semibold">
                        {downloadProgress}%
                      </span>
                    ) : saved ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] font-semibold text-emerald-700">Saved</span>
                        <button
                          type="button"
                          onClick={() => onRemovePack(course.id)}
                          aria-label={`Remove ${course.name} pack`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDownloadPack(course)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-[11px] font-semibold text-slate-800 transition-colors cursor-pointer shrink-0"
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

          {/* 5. Daily Practice Reminders */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="w-4 h-4 text-amber-600" />
              <span>Daily Practice Reminders</span>
            </div>

            <div className="p-4 rounded-2xl bg-white shadow-[0_6px_20px_rgba(15,23,42,0.04)] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="settings-time" className="text-xs font-medium text-slate-700">
                  Reminder Time
                </label>
                <input
                  id="settings-time"
                  type="time"
                  value={progress.reminders.time}
                  onChange={(e) => onUpdateReminders({time: e.target.value})}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-xs font-mono text-slate-900"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-700">Daily XP Goal</span>
                <div className="flex gap-1">
                  {[30, 50, 100].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onUpdateReminders({dailyGoalXP: g})}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                        progress.reminders.dailyGoalXP === g
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleToggleReminders}
                  className="px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer min-h-[34px]"
                >
                  {progress.reminders.enabled ? 'Pause Reminders' : 'Enable Reminders'}
                </button>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer min-h-[34px]"
                >
                  Test Notification
                </button>
              </div>

              {notifMessage && <p className="text-xs text-slate-600">{notifMessage}</p>}
            </div>
          </section>

          {/* 6. Reset Progress */}
          <section className="pt-1 pb-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-slate-500 hover:text-rose-600 underline underline-offset-4 cursor-pointer"
              >
                Reset XP, Memory Vault & Local Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-700">Reset all progress?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Yes, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
