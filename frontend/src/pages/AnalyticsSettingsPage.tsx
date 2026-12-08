import React, { useState } from 'react';
import { BarChart3, Download, Upload, Database, Save, Clock } from 'lucide-react';
import { StudyAnalyticsData } from '../types/roadmap';
import { api } from '../api/client';

interface Props {
  analytics: StudyAnalyticsData;
  settings: Record<string, unknown>;
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

export const AnalyticsSettingsPage: React.FC<Props> = ({ analytics, settings, onRefresh, onNotify }) => {
  const [githubUrl, setGithubUrl] = useState(String(settings.github_profile_url || ''));
  const [linkedinUrl, setLinkedinUrl] = useState(String(settings.linkedin_url || ''));
  const [dailyTarget, setDailyTarget] = useState(Number(settings.target_daily_minutes || 120));

  const handleSaveSettings = async () => {
    await api.updateSettings({
      github_profile_url: githubUrl,
      linkedin_url: linkedinUrl,
      target_daily_minutes: dailyTarget,
    });
    onNotify('Settings saved');
    onRefresh();
  };

  const handleManualBackup = async () => {
    const res = await api.triggerBackup();
    onNotify(`SQLite backup created: ${res.filename}`);
    onRefresh();
  };

  const handleExportJson = async () => {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my_ml_journey_export_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported full JSON backup');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await api.restoreData(parsed);
      onNotify('Restored learning progress from JSON!');
      onRefresh();
    } catch {
      onNotify('Invalid JSON backup file');
    }
  };

  const levelColors = ['bg-slate-900', 'bg-emerald-950', 'bg-emerald-800', 'bg-emerald-600', 'bg-emerald-400'];

  return (
    <div className="space-y-6 pb-14">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-4">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-400" /> Study Consistency Heatmap (Last 180 Days)
        </h1>
        <div className="flex flex-wrap gap-1.5">
          {analytics.heatmap.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${cell.minutes} mins`}
              className={`w-3.5 h-3.5 rounded-sm border border-slate-800 ${levelColors[cell.level] || levelColors[0]}`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" /> Recent Study Sessions
          </h2>
          {analytics.recent_sessions.length === 0 ? (
            <p className="text-xs text-slate-400">No logged study sessions yet. Use the timer inside any subtopic lesson.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {analytics.recent_sessions.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-200">{s.subtopic_title}</div>
                    <div className="text-[11px] text-slate-500">{s.study_date}</div>
                  </div>
                  <span className="font-mono font-bold text-emerald-400">{s.duration_minutes} min</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-400" /> Learner Settings & SQLite Backups
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">GitHub Profile URL</label>
              <input
                type="text"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">LinkedIn URL</label>
              <input
                type="text"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Daily Study Goal (Minutes)</label>
              <input
                type="number"
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button onClick={handleSaveSettings} className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Settings
            </button>
            <button onClick={handleManualBackup} className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> Backup SQLite Now
            </button>
            <button onClick={handleExportJson} className="px-3.5 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Restore JSON
              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};