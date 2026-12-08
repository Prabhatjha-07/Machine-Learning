import React, { useState, useEffect } from 'react';
import { Clock, PlusCircle, Calendar } from 'lucide-react';
import { api } from '../api/client';
import { StudyAnalyticsData } from '../types/roadmap';

interface Props { onNotify: (msg: string) => void; onRefreshDashboard: () => void; }

export const AnalyticsPage: React.FC<Props> = ({ onNotify, onRefreshDashboard }) => {
  const [data, setData] = useState<StudyAnalyticsData | null>(null);
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualTopic, setManualTopic] = useState('');
  const [manualNotes, setManualNotes] = useState('');

  const loadAnalytics = async () => { setData(await api.getStudyAnalytics()); };
  useEffect(() => { loadAnalytics(); }, []);

  const levelColor = (lvl: number) => lvl === 1 ? 'bg-emerald-900/60' : lvl === 2 ? 'bg-emerald-700' : lvl === 3 ? 'bg-emerald-500' : lvl === 4 ? 'bg-emerald-300' : 'bg-slate-200 dark:bg-slate-800/80';

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Study Consistency & Time Analytics</h1><p className="text-sm text-slate-500">180-day consistency heatmap and focused session logs stored locally in SQLite.</p></div>
      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-base font-bold flex items-center gap-2"><Calendar className="w-4 h-4 text-emerald-500" /> 180-Day Consistency Heatmap</h2><span className="text-xs text-slate-500">Less → More Minutes</span></div>
        <div className="flex flex-wrap gap-1.5">{data.heatmap.map((day) => (<div key={day.date} title={`${day.date}: ${day.minutes} mins`} className={`w-3.5 h-3.5 rounded-sm ${levelColor(day.level)}`} />))}</div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={async (e) => { e.preventDefault(); if (manualMinutes <= 0) return; await api.logStudySession({ subtopic_title: manualTopic || 'Self-Study ML Session', duration_seconds: manualMinutes * 60, notes: manualNotes }); setManualTopic(''); setManualNotes(''); onNotify(`Logged ${manualMinutes} mins`); await loadAnalytics(); onRefreshDashboard(); }} className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2"><PlusCircle className="w-4 h-4 text-indigo-500" /> Log Manual Study Session</h2>
          <input type="text" value={manualTopic} onChange={(e) => setManualTopic(e.target.value)} placeholder="Topic / Focus Area" className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="number" min={1} max={600} value={manualMinutes} onChange={(e) => setManualMinutes(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="text" value={manualNotes} onChange={(e) => setManualNotes(e.target.value)} placeholder="Session Takeaways" className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold">Save Study Session</button>
        </form>
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2"><Clock className="w-4 h-4 text-indigo-500" /> Recent Study Logs</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">{data.recent_sessions.map((s) => (<div key={s.id} className="py-3 flex items-center justify-between gap-4"><div><p className="text-sm font-semibold">{s.subtopic_title}</p>{s.notes && <p className="text-xs text-slate-500">{s.notes}</p>}</div><div className="text-right shrink-0"><span className="text-xs font-mono font-bold text-indigo-500">{s.duration_minutes} min</span><p className="text-[11px] text-slate-500">{s.study_date}</p></div></div>))}</div>
        </div>
      </div>
    </div>
  );
};
