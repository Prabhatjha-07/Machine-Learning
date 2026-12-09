import React, { useState } from 'react';
import { ChevronDown, ChevronRight, CheckCircle2, Circle, Clock, RotateCcw, Bookmark, Search, FileText, ArrowUpRight } from 'lucide-react';
import { RoadmapHierarchy, SubtopicStatus } from '../types/roadmap';

interface Props {
  roadmap: RoadmapHierarchy;
  onSelectSubtopic: (id: string) => void;
}

export const RoadmapExplorer: React.FC<Props> = ({ roadmap, onSelectSubtopic }) => {
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({ 'phase-01': true });
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({ 'p01-s01': true });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({ 'p01-s01-t01': true });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<string>('ALL');

  const toggle = (setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>, id: string) => {
    setter((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderStatusIcon = (status: SubtopicStatus) => {
    switch (status) {
      case 'Completed': return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'In Progress': return <Clock className="w-4 h-4 text-blue-500 shrink-0" />;
      case 'Needs Revision': return <RotateCcw className="w-4 h-4 text-amber-500 shrink-0" />;
      default: return <Circle className="w-4 h-4 text-slate-400 shrink-0" />;
    }
  };

  const q = searchQuery.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Fixed Personal ML Engineer Curriculum</h1>
          <p className="text-sm text-slate-500">4-Level Deep Hierarchy: Phase → Stage → Topic → Individual Subtopic ({roadmap.overall.completed_subtopics}/{roadmap.overall.total_subtopics} completed)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search all 256 subtopics..." className="pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 text-sm w-64" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 text-sm">
            <option value="ALL">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Needs Revision">Needs Revision</option>
          </select>
          <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 text-sm">
            <option value="ALL">All Tiers</option>
            <option value="1">Tier 1: Essentials</option>
            <option value="2">Tier 2: Advanced</option>
            <option value="3">Tier 3: Post-Grad (Aug 27, 2027+)</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {roadmap.phases.map((phase) => {
          const isPhaseOpen = q.length > 0 || statusFilter !== 'ALL' || !!expandedPhases[phase.id];
          const matchingStages = phase.stages.map((stage) => {
            const matchingTopics = stage.topics.map((topic) => {
              const matchingSubs = topic.subtopics.filter((sub) => {
                const matchesText = !q || sub.title.toLowerCase().includes(q) || topic.title.toLowerCase().includes(q) || phase.title.toLowerCase().includes(q);
                const matchesStatus = statusFilter === 'ALL' || sub.status === statusFilter;
                const subTier = sub.priority_tier ?? 1;
                const matchesTier = tierFilter === 'ALL' || String(subTier) === tierFilter;
                return matchesText && matchesStatus && matchesTier;
              });
              return { ...topic, subtopics: matchingSubs };
            }).filter((t) => t.subtopics.length > 0);
            return { ...stage, topics: matchingTopics };
          }).filter((s) => s.topics.length > 0);

          if ((q || statusFilter !== 'ALL' || tierFilter !== 'ALL') && matchingStages.length === 0) return null;

          return (
            <div key={phase.id} className="rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <button onClick={() => toggle(setExpandedPhases, phase.id)} className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                <div className="flex items-start gap-3.5">
                  <div className="mt-1">{isPhaseOpen ? <ChevronDown className="w-5 h-5 text-indigo-500" /> : <ChevronRight className="w-5 h-5 text-slate-400" />}</div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-indigo-500/15 text-indigo-500">PHASE {String(phase.number).padStart(2, '0')}</span>
                      <h2 className="text-lg font-bold">{phase.title}</h2>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{phase.status}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">{phase.description}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right min-w-[110px]">
                  <div className="text-sm font-bold">{phase.completed_count}/{phase.total_count}</div>
                  <div className="w-28 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-1.5"><div className="h-full bg-indigo-500" style={{ width: `${phase.completion_pct}%` }} /></div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">{phase.completion_pct}%</div>
                </div>
              </button>

              {isPhaseOpen && (
                <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0E121B] p-4 space-y-3">
                  {matchingStages.map((stage) => {
                    const isStageOpen = q.length > 0 || statusFilter !== 'ALL' || !!expandedStages[stage.id];
                    return (
                      <div key={stage.id} className="rounded-xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800/90">
                        <button onClick={() => toggle(setExpandedStages, stage.id)} className="w-full px-4 py-3 flex items-center justify-between text-left">
                          <div className="flex items-center gap-2.5">{isStageOpen ? <ChevronDown className="w-4 h-4 text-indigo-500" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}<span className="font-semibold text-sm">{stage.title}</span></div>
                          <span className="text-xs font-mono text-slate-500">{stage.completed_count}/{stage.total_count} ({stage.completion_pct}%)</span>
                        </button>
                        {isStageOpen && (
                          <div className="px-4 pb-3 pt-1 space-y-2.5 border-t border-slate-100 dark:border-slate-800/70">
                            {stage.topics.map((topic) => {
                              const isTopicOpen = q.length > 0 || statusFilter !== 'ALL' || !!expandedTopics[topic.id];
                              return (
                                <div key={topic.id} className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0D12]">
                                  <button onClick={() => toggle(setExpandedTopics, topic.id)} className="w-full px-3.5 py-2.5 flex items-center justify-between text-left">
                                    <div className="flex items-center gap-2">{isTopicOpen ? <ChevronDown className="w-4 h-4 text-emerald-500" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}<span className="text-sm font-medium">{topic.title}</span></div>
                                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">{topic.completed_count}/{topic.total_count} subtopics</span>
                                  </button>
                                  {isTopicOpen && (
                                    <div className="px-3 pb-3 pt-1 grid grid-cols-1 md:grid-cols-2 gap-1.5">
                                      {topic.subtopics.map((sub) => (
                                        <button key={sub.id} onClick={() => onSelectSubtopic(sub.id)} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#121620] hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border border-slate-200/80 dark:border-slate-800 text-left transition group">
                                          <div className="flex items-center gap-2.5 min-w-0">{renderStatusIcon(sub.status)}<span className="text-xs sm:text-sm font-medium truncate group-hover:text-indigo-500">{sub.title}</span></div>
                                          <div className="flex items-center gap-1.5 shrink-0">{sub.bookmarked && <Bookmark className="w-3.5 h-3.5 text-indigo-500 fill-current" />}{sub.has_notes && <FileText className="w-3.5 h-3.5 text-slate-400" />}<ArrowUpRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100" /></div>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
