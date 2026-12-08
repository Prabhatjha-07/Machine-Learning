import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Clock } from 'lucide-react';
import { api } from '../api/client';

interface Props {
  activeSubtopicId?: string | null;
  activeSubtopicTitle?: string | null;
  onSessionSaved: (msg: string) => void;
}

export const StudyTimerWidget: React.FC<Props> = ({ activeSubtopicId, activeSubtopicTitle, onSessionSaved }) => {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const formatTime = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleFinish = async () => {
    setRunning(false);
    if (seconds < 5) { setSeconds(0); return; }
    try {
      await api.logStudySession({ subtopic_id: activeSubtopicId || null, subtopic_title: activeSubtopicTitle || 'Focused ML Study', duration_seconds: seconds, notes: 'Logged from Study Session Timer' });
      onSessionSaved(`Saved ${Math.max(1, Math.round(seconds / 60))} min study session!`);
      setSeconds(0);
    } catch {
      onSessionSaved('Failed to save study session');
    }
  };

  return (
    <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#161B26] border border-slate-200 dark:border-slate-800">
      <Clock className="w-4 h-4 text-indigo-500" />
      <span className="font-mono text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-100">{formatTime(seconds)}</span>
      <div className="flex items-center gap-1 ml-1">
        {!running ? (
          <button onClick={() => setRunning(true)} title="Start Study Session" className="p-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white transition"><Play className="w-3.5 h-3.5" /></button>
        ) : (
          <button onClick={() => setRunning(false)} title="Pause Session" className="p-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-white transition"><Pause className="w-3.5 h-3.5" /></button>
        )}
        {seconds > 0 && (
          <button onClick={handleFinish} title="Finish & Save Session" className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 transition"><Square className="w-3 h-3" /> Finish</button>
        )}
      </div>
    </div>
  );
};
