import React, { useState, useEffect } from 'react';
import { FolderGit2, ExternalLink, Save, Database, Wrench } from 'lucide-react';
import { api } from '../api/client';
import { ProjectItem } from '../types/roadmap';

interface Props { onNotify: (msg: string) => void; onRefreshDashboard: () => void; }

export const ProjectsPage: React.FC<Props> = ({ onNotify, onRefreshDashboard }) => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('proj-01');
  const [formState, setFormState] = useState({ status: 'Not Started', repo_url: '', deployment_url: '', readme_quality: 0, code_quality: 0, documentation_score: 0, notes: '' });

  const loadProjects = async () => {
    const list = await api.getProjects();
    setProjects(list);
    const active = list.find((p) => p.id === selectedId) || list[0];
    if (active) { setSelectedId(active.id); setFormState(active.record); }
  };

  useEffect(() => { loadProjects(); }, []);

  const activeProject = projects.find((p) => p.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">End-to-End Machine Learning Portfolio</h1>
        <p className="text-sm text-slate-500">9 industry-grade production ML engineering projects with repository tracking, deployment links, and interview defense prep.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5">
          {projects.map((p, idx) => (
            <button key={p.id} onClick={() => { setSelectedId(p.id); setFormState(p.record); }} className={`w-full p-4 rounded-xl border text-left transition ${p.id === selectedId ? 'bg-indigo-600/10 border-indigo-500' : 'bg-white dark:bg-[#121620] border-slate-200 dark:border-slate-800'}`}>
              <div className="flex items-center justify-between text-xs mb-1"><span className="font-mono font-bold text-indigo-500">PROJECT 0{idx + 1}</span><span className="px-2 py-0.5 rounded-full font-semibold bg-slate-200 dark:bg-slate-800">{p.record.status}</span></div>
              <p className="font-bold text-sm">{p.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{p.linked_phase_title}</p>
            </button>
          ))}
        </div>
        {activeProject && (
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div><span className="text-xs font-mono text-indigo-500 font-semibold">{activeProject.linked_phase_title}</span><h2 className="text-xl font-bold mt-1">{activeProject.title}</h2></div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/15 text-purple-500">{activeProject.difficulty}</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">{activeProject.problem_statement}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-emerald-500" /> Dataset Source</span>
                <a href={activeProject.dataset_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-500 hover:underline mt-1 inline-flex items-center gap-1">{activeProject.dataset_name} <ExternalLink className="w-3.5 h-3.5" /></a>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5"><Wrench className="w-3.5 h-3.5 text-indigo-500" /> Tech Stack</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">{activeProject.tools_libraries.map((t) => (<span key={t} className="px-2 py-0.5 text-xs rounded bg-slate-200/70 dark:bg-slate-800">{t}</span>))}</div>
              </div>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto">{activeProject.folder_structure}</pre>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">{activeProject.steps.map((s, i) => (<li key={i}>{s}</li>))}</ol>
            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20"><h3 className="text-xs font-bold uppercase text-emerald-500">Interview Blueprint</h3><p className="text-sm mt-1">{activeProject.interview_explanation}</p></div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-2"><FolderGit2 className="w-4 h-4 text-indigo-500" /> Implementation Tracker</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select value={formState.status} onChange={(e) => setFormState({ ...formState, status: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm"><option value="Not Started">Not Started</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select>
                <input type="url" value={formState.repo_url} onChange={(e) => setFormState({ ...formState, repo_url: e.target.value })} placeholder="GitHub Repo URL" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
                <input type="url" value={formState.deployment_url} onChange={(e) => setFormState({ ...formState, deployment_url: e.target.value })} placeholder="Deployment URL" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm" />
              </div>
              <button onClick={async () => { await api.updateProject(selectedId, formState); onNotify('Project portfolio saved'); await loadProjects(); onRefreshDashboard(); }} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-1.5"><Save className="w-4 h-4" /> Save Portfolio Progress</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
