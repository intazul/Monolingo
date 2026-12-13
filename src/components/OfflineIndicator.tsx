import React from 'react';
import {WifiOff} from 'lucide-react';
import {COURSES} from '../data/courses';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full bg-slate-900/95 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-[0_12px_32px_rgba(15,23,42,0.28)]"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode — All {COURSES.length} languages and local storage active.</span>
    </div>
  );
};
