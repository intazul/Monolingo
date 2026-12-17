import type {LanguageCourse, UserProgressState} from '../types/curriculum';
import type {MemoryVaultEntry} from './srsMemory';

const DB_NAME = 'monolingua-offline-db';
const DB_VERSION = 1;
const STORE_NAME = 'language-packs';

export interface StoredPackRecord {
  courseId: string;
  name: string;
  nativeName: string;
  sizeKB: number;
  downloadedAt: number;
  payload: LanguageCourse;
}

export interface OfflineBackupBundle {
  app: 'Monolingua';
  exportedAt: number;
  progress: UserProgressState;
  memoryVault: Record<string, MemoryVaultEntry>;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'courseId'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllDownloadedPacks(): Promise<StoredPackRecord[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredPackRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem('monolingua_offline_packs');
      return raw ? (JSON.parse(raw) as StoredPackRecord[]) : [];
    } catch {
      return [];
    }
  }
}

export async function downloadCoursePack(
  course: LanguageCourse,
  onProgress?: (pct: number) => void
): Promise<StoredPackRecord> {
  onProgress?.(45);

  const record: StoredPackRecord = {
    courseId: course.id,
    name: course.name,
    nativeName: course.nativeName,
    sizeKB: course.packSizeKB,
    downloadedAt: Date.now(),
    payload: course,
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const existing = await getAllDownloadedPacks();
      const filtered = existing.filter((p) => p.courseId !== course.id);
      localStorage.setItem('monolingua_offline_packs', JSON.stringify([...filtered, record]));
    } catch {
      // ignore storage quota or iframe security restrictions
    }
  }

  onProgress?.(100);
  return record;
}

export async function saveAllCoursePacks(
  courses: LanguageCourse[],
  onProgress?: (pct: number) => void
): Promise<string[]> {
  const total = Math.max(1, courses.length);
  const savedIds: string[] = [];

  for (let i = 0; i < courses.length; i++) {
    const c = courses[i];
    await downloadCoursePack(c);
    savedIds.push(c.id);
    onProgress?.(Math.round(((i + 1) / total) * 100));
  }

  return savedIds;
}

export async function removeCoursePack(courseId: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(courseId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const existing = await getAllDownloadedPacks();
      const filtered = existing.filter((p) => p.courseId !== courseId);
      localStorage.setItem('monolingua_offline_packs', JSON.stringify(filtered));
    } catch {
      // ignore storage quota or iframe security restrictions
    }
  }
}

export function exportOfflineBackup(
  progress: UserProgressState,
  memoryVault: Record<string, MemoryVaultEntry>
): void {
  const bundle: OfflineBackupBundle = {
    app: 'Monolingua',
    exportedAt: Date.now(),
    progress,
    memoryVault,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `monolingua-offline-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseOfflineBackup(rawText: string): OfflineBackupBundle | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<OfflineBackupBundle>;
    if (
      parsed &&
      parsed.app === 'Monolingua' &&
      parsed.progress &&
      typeof parsed.progress.activeCourseId === 'string' &&
      parsed.memoryVault &&
      typeof parsed.memoryVault === 'object'
    ) {
      return parsed as OfflineBackupBundle;
    }
    return null;
  } catch {
    return null;
  }
}
