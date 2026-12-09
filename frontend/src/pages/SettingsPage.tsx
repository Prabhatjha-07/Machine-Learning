import React, { useState, useEffect } from 'react';
import { Download, Upload, Database, Save, ShieldCheck } from 'lucide-react';
import { api } from '../api/client';

interface Props { onNotify: (msg: string) => void; onRestored: () => void; }

export const SettingsPage: React.FC<Props> = ({ onNotify, onRestored }) => {
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [dailyTarget, setDailyTarget] = useState(120);
  const [graduationDate, setGraduationDate] = useState('2027-08-27');
  const [weekdayHours, setWeekdayHours] = useState<string>('');
  const [weekendHours, setWeekendHours] = useState<string>('');
  const [backups, setBackups] = useState<string[]>([]);

  const loadSettings = async () => {
    const res = await api.getSettings();
    setGithubUrl(String(res.github_profile_url || ''));
    setLinkedinUrl(String(res.linkedin_url || ''));
    setDailyTarget(Number(res.target_daily_minutes || 120));
    setGraduationDate(String(res.graduation_date || '2027-08-27'));
    setWeekdayHours(res.weekday_study_hours != null ? String(res.weekday_study_hours) : '');
    setWeekendHours(res.weekend_study_hours != null ? String(res.weekend_study_hours) : '');
    setBackups((res.backups as string[]) || []);
  };

  useEffect(() => { loadSettings(); }, []);

  return (
    <div className="max-w-4xl space-y-6">
      <div><h1 className="text-2xl font-bold">Settings, Local Database & Backup Management</h1><p className="text-sm text-slate-500">Zero-login architecture: all progress is stored in local SQLite with automated rotating snapshots.</p></div>
      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-base font-bold">Personal Engineering Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="GitHub Profile URL" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="LinkedIn Profile URL" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="number" min={15} max={720} value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} placeholder="Daily Target Minutes" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="text" value={graduationDate} onChange={(e) => setGraduationDate(e.target.value)} placeholder="Graduation Date (YYYY-MM-DD, default 2027-08-27)" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="number" step="0.5" min={0} max={24} value={weekdayHours} onChange={(e) => setWeekdayHours(e.target.value)} placeholder="Weekday Study Hours (optional)" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
          <input type="number" step="0.5" min={0} max={24} value={weekendHours} onChange={(e) => setWeekendHours(e.target.value)} placeholder="Weekend Study Hours (optional)" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
        </div>
        <button onClick={async () => { await api.updateSettings({ github_profile_url: githubUrl, linkedin_url: linkedinUrl, target_daily_minutes: dailyTarget, graduation_date: graduationDate || '2027-08-27', weekday_study_hours: weekdayHours === '' ? null : Number(weekdayHours), weekend_study_hours: weekendHours === '' ? null : Number(weekendHours) }); onNotify('Settings saved'); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center gap-1.5"><Save className="w-4 h-4" /> Save Settings</button>
      </div>
      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-500" /> JSON Export, Restore & SQLite Snapshots</h2>
          <button onClick={async () => { const res = await api.triggerBackup(); onNotify(`Snapshot: ${res.filename}`); await loadSettings(); }} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-indigo-500" /> Snapshot DB Now</button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={async () => { const payload = await api.exportData(); const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `my_ml_journey_backup_${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(url); onNotify('Exported JSON'); }} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center gap-2"><Download className="w-4 h-4" /> Export Full Progress (JSON)</button>
          <label className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold flex items-center gap-2 cursor-pointer"><Upload className="w-4 h-4" /> Restore from JSON Backup<input type="file" accept=".json" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; await api.restoreData(JSON.parse(await file.text())); onNotify('Restored'); await loadSettings(); onRestored(); }} className="hidden" /></label>
        </div>
        <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl px-3">{backups.map((b) => (<div key={b} className="py-2 text-xs font-mono text-slate-500">{b}</div>))}</div>
      </div>
    </div>
  );
};
