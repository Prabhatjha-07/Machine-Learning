import React, { useState } from 'react';
import { FolderGit2, ExternalLink, Save, CheckCircle2, Layers } from 'lucide-react';
import { ProjectItem } from '../types/roadmap';
import { api } from '../api/client';

interface Props {
  projects: ProjectItem[];
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

export const ProjectsHubPage: React.FC<Props> = ({ projects, onRefresh, onNotify }) => {
  const [selectedId, setSelectedId] = useState(projects[0]?.id || '');
  const active = projects.find((p) => p.id === selectedId) || projects[0];

  const [status, setStatus] = useState(active?.record.status || 'Not Started');
  const [repoUrl, setRepoUrl] = useState(active?.record.repo_url || '');
  const [deploymentUrl, setDeploymentUrl] = useState(active?.record.deployment_url || '');
  const [notes, setNotes] = useState(active?.record.notes || '');

  const handleSelect = (proj: ProjectItem) => {
    setSelectedId(proj.id);
    setStatus(proj.record.status);
    setRepoUrl(proj.record.repo_url);
    setDeploymentUrl(proj.record.deployment_url);
    setNotes(proj.record.notes);
  };

  const handleSave = async () => {
    if (!active) return;
    await api.updateProject(active.id, {
      status,
      repo_url: repoUrl,
      deployment_url: deploymentUrl,
      notes,
    });
    onNotify(`Saved progress for "${active.title}"`);
    onRefresh();
  };

  if (!active) return null;

  return (
    <div className="space-y-6 pb-14">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <FolderGit2 className="w-5 h-5 text-emerald-400" /> Production ML & AI Portfolio Projects
        </h1>
        <p className="text-xs text-slate-400 mt-1">Track repository links, live deployments, architecture steps, and interview talking points.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSelect(p)}
              className={`w-full p-4 rounded-2xl border text-left transition ${
                p.id === active.id
                  ? 'bg-indigo-600/20 border-indigo-500 text-white'
                  : 'bg-white dark:bg-[#131722] border-slate-200 dark:border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-indigo-400">{p.difficulty}</span>
                <span className={p.record.status === 'Completed' ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {p.record.status}
                </span>
              </div>
              <div className="font-bold text-sm mt-1">{p.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{p.linked_phase_title}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-mono text-indigo-400">{active.linked_phase_title}</span>
              <h2 className="text-xl font-extrabold text-white mt-0.5">{active.title}</h2>
            </div>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Record
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed bg-slate-900 p-4 rounded-xl border border-slate-800">
            {active.problem_statement}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">GitHub Repo URL</label>
              <input
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Deployment URL</label>
              <input
                type="text"
                value={deploymentUrl}
                onChange={(e) => setDeploymentUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {active.tools_libraries.map((tool, i) => (
              <span key={i} className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-mono">
                {tool}
              </span>
            ))}
            {active.dataset_url && (
              <a
                href={active.dataset_url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1"
              >
                Dataset: {active.dataset_name} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase text-indigo-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Implementation Steps
              </h3>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-300">
                {active.steps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Folder Structure
              </h3>
              <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap">{active.folder_structure}</pre>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1.5">Architecture & Experiment Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document hyperparameters, validation metrics, and deployment findings..."
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
};