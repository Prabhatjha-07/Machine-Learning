import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, RotateCcw, ExternalLink, Youtube, BookOpen, Code2, AlertTriangle, HelpCircle, Save, ChevronRight, Layers, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { SubtopicDetail, SubtopicStatus } from '../types/roadmap';

interface Props {
  subtopicId: string;
  onSelectSubtopic: (id: string) => void;
  onBackToRoadmap: () => void;
  onNotify: (msg: string) => void;
  onProgressChanged: () => void;
}

export const SubtopicDetailPage: React.FC<Props> = ({ subtopicId, onSelectSubtopic, onBackToRoadmap, onNotify, onProgressChanged }) => {
  const [data, setData] = useState<SubtopicDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getSubtopic(subtopicId).then((res) => {
      setData(res);
      setNotes(res.progress.notes || '');
      setLoading(false);
    }).catch(() => { onNotify('Error loading subtopic'); setLoading(false); });
  }, [subtopicId]);

  const handleStatusChange = async (newStatus: SubtopicStatus) => {
    if (!data) return;
    await api.updateSubtopicProgress(data.id, { status: newStatus });
    setData({ ...data, progress: { ...data.progress, status: newStatus } });
    onNotify(`Marked "${data.title}" as ${newStatus}`);
    onProgressChanged();
  };

  const handleToggleBookmark = async () => {
    if (!data) return;
    const nextVal = !data.progress.bookmarked;
    await api.updateSubtopicProgress(data.id, { bookmarked: nextVal });
    setData({ ...data, progress: { ...data.progress, bookmarked: nextVal } });
    onNotify(nextVal ? 'Added to Bookmarks' : 'Removed from Bookmarks');
    onProgressChanged();
  };

  const handleSaveNotes = async () => {
    if (!data) return;
    setSavingNotes(true);
    try {
      await api.updateSubtopicProgress(data.id, { notes });
      onNotify('Personal notes saved to SQLite database');
      onProgressChanged();
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading || !data) return <div className="h-64 animate-pulse bg-slate-200 dark:bg-slate-800 rounded-xl" />;

  const statusColors: Record<SubtopicStatus, string> = {
    'Not Started': 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    'In Progress': 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30',
    Completed: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30',
    'Needs Revision': 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30',
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <button onClick={onBackToRoadmap} className="hover:text-indigo-500 font-medium flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> Roadmap</button>
          <ChevronRight className="w-3.5 h-3.5" /><span>Phase {data.phase_number}: {data.phase_title}</span>
          <ChevronRight className="w-3.5 h-3.5" /><span>{data.stage_title}</span>
          <ChevronRight className="w-3.5 h-3.5" /><span className="text-slate-700 dark:text-slate-200 font-medium">{data.topic_title}</span>
        </div>
        <span className="text-xs font-mono text-slate-500">Subtopic {data.global_index} / {data.total_count}</span>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[data.progress.status]}`}>{data.progress.status}</span>
              <span className="text-xs text-slate-500 font-mono">{data.id}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{data.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <select value={data.progress.status} onChange={(e) => handleStatusChange(e.target.value as SubtopicStatus)} className="px-3 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Needs Revision">Needs Revision</option>
            </select>
            <button onClick={handleToggleBookmark} className={`p-2 rounded-lg border transition ${data.progress.bookmarked ? 'bg-indigo-600/15 border-indigo-500 text-indigo-500' : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'}`}><Bookmark className="w-5 h-5 fill-current" /></button>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Prerequisites:</span>
          {data.prerequisites.map((p, i) => (<span key={i} className="px-2.5 py-0.5 text-xs rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300">{p}</span>))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a href={data.video_resources.primary_url} target="_blank" rel="noopener noreferrer" className="p-4 rounded-xl bg-gradient-to-br from-rose-500/10 to-orange-500/5 border border-rose-500/30 hover:border-rose-500 transition group">
          <div className="flex items-center justify-between mb-2"><span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-500"><Youtube className="w-4 h-4" /> CampusX Primary Lesson</span><ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-rose-500" /></div>
          <p className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2">{data.video_resources.primary_title}</p>
          <p className="text-xs text-slate-500 mt-1">Channel: {data.video_resources.primary_channel}</p>
        </a>
        <a href={data.video_resources.alternative_url} target="_blank" rel="noopener noreferrer" className="p-4 rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 hover:border-indigo-500 transition group">
          <div className="flex items-center justify-between mb-2"><span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-500"><Youtube className="w-4 h-4" /> Alternative Educator</span><ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" /></div>
          <p className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2">{data.video_resources.alternative_title}</p>
          <p className="text-xs text-slate-500 mt-1">Channel: {data.video_resources.alternative_channel}</p>
        </a>
        <a href={data.documentation_url} target="_blank" rel="noopener noreferrer" className="p-4 rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition group">
          <div className="flex items-center justify-between mb-2"><span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-500"><BookOpen className="w-4 h-4" /> Official Documentation</span><ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-500" /></div>
          <p className="font-semibold text-sm text-slate-900 dark:text-white">Reference Specification & API Docs</p>
          <p className="text-xs text-slate-500 mt-1 truncate">{data.documentation_url}</p>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2"><Layers className="w-4 h-4 text-indigo-500" /> Detailed Technical Explanation</h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{data.explanation}</p>
          <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5 pt-2">{data.conceptual_examples.map((ex, i) => (<li key={i}>{ex}</li>))}</ul>
        </div>
        <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2 text-indigo-600 dark:text-indigo-400"><Sparkles className="w-4 h-4" /> Why This Matters for ML Engineering</h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{data.why_it_matters_ml}</p>
          <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5 pt-2">{data.practical_applications.map((appItem, i) => (<li key={i}>{appItem}</li>))}</ul>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2"><Code2 className="w-4 h-4 text-emerald-500" /> Python Implementation Example</h2>
          <button onClick={() => { navigator.clipboard.writeText(data.code_examples || ""); onNotify('Code copied'); }} className="text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800">Copy Code</button>
        </div>
        <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed"><code>{data.code_examples}</code></pre>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2 text-amber-500"><AlertTriangle className="w-4 h-4" /> Common Engineering Mistakes</h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">{data.common_mistakes.map((m, i) => (<li key={i}>{m}</li>))}</ul>
        </div>
        <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2 text-indigo-500"><Code2 className="w-4 h-4" /> Practical Coding Exercises</h2>
          <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">{data.coding_exercises.map((ex, i) => (<li key={i}>{ex}</li>))}</ol>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2 text-purple-500"><HelpCircle className="w-4 h-4" /> ML Engineer Interview Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{data.interview_questions.map((q, i) => (<div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-sm"><span className="text-xs font-mono font-bold text-purple-500 block mb-1">Q{i + 1}</span>{q}</div>))}</div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Personal Engineering Notes</h2>
          <button onClick={handleSaveNotes} disabled={savingNotes} className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"><Save className="w-3.5 h-3.5" /> {savingNotes ? 'Saving...' : 'Save Notes'}</button>
        </div>
        <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Write your key takeaways, edge cases, formulas, or code snippets here..." className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm" />
      </div>

      <div className="sticky bottom-4 z-20 p-4 rounded-2xl bg-white/95 dark:bg-[#121620]/95 backdrop-blur border border-slate-200 dark:border-slate-700 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => handleStatusChange('Completed')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Mark as Completed</button>
          <button onClick={() => handleStatusChange('Needs Revision')} className="px-4 py-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-sm font-semibold flex items-center gap-1.5"><RotateCcw className="w-4 h-4" /> Save for Revision</button>
          <button onClick={handleToggleBookmark} className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium flex items-center gap-1.5"><Bookmark className="w-4 h-4" /> {data.progress.bookmarked ? 'Bookmarked' : 'Bookmark'}</button>
        </div>
        <div className="flex items-center gap-2">
          {data.prev_subtopic_id && (<button onClick={() => onSelectSubtopic(data.prev_subtopic_id!)} className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Previous</button>)}
          {data.next_subtopic_id && (<button onClick={() => onSelectSubtopic(data.next_subtopic_id!)} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-1.5">Next Topic <ArrowRight className="w-4 h-4" /></button>)}
        </div>
      </div>
    </div>
  );
};

