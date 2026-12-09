import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  RotateCcw,
  Bookmark,
  Search,
  Code2,
  Eye,
  Clock,
  Lock,
} from 'lucide-react';
import { RoadmapHierarchy, SubtopicSummary } from '../types/roadmap';

interface Props {
  roadmap: RoadmapHierarchy;
  activeSubtopicId: string | null;
  onSelectSubtopic: (id: string) => void;
}

export const RoadmapExplorerPage: React.FC<Props> = ({ roadmap, activeSubtopicId, onSelectSubtopic }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({ 'phase-01': true });
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});

  const toggle = (setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>, id: string) => {
    setter((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const matchesFilter = (sub: SubtopicSummary) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesText = !q || sub.title.toLowerCase().includes(q) || sub.id.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'BOOKMARKED' && sub.bookmarked) ||
      (statusFilter === 'VISUALIZER' && Boolean(sub.visualizer_type)) ||
      sub.status === statusFilter;
    const subTier = String((sub as any).priority_tier ?? 1);
    const matchesTier = tierFilter === 'ALL' || subTier === tierFilter;
    return matchesText && matchesStatus && matchesTier;
  };

  const getStatusIcon = (status: string) => {
    if (status === 'Completed') return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (status === 'Needs Revision') return <RotateCcw className="w-4 h-4 text-amber-400 shrink-0" />;
    if (status === 'In Progress') return <Clock className="w-4 h-4 text-indigo-400 shrink-0" />;
    return <Circle className="w-4 h-4 text-slate-600 shrink-0" />;
  };

  const getTierBadge = (tier?: number) => {
    const t = tier || 1;
    if (t === 1) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold">
          T1 Core
        </span>
      );
    }
    if (t === 2) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-mono font-bold">
          T2 Secondary
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-bold">
        T3 Stretch
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-14">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {roadmap.meta.title} — Curriculum Tree
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {roadmap.overall.completed_subtopics} of {roadmap.overall.total_subtopics} subtopics completed ({roadmap.overall.completion_pct}%)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                const all: Record<string, boolean> = {};
                roadmap.phases.forEach((p) => { all[p.id] = true; });
                setExpandedPhases(all);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Expand All Phases
            </button>
            <button
              onClick={() => {
                setExpandedPhases({});
                setExpandedStages({});
                setExpandedTopics({});
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Collapse All
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: 'All Tiers' },
            { id: '1', label: 'Tier 1 • Core' },
            { id: '2', label: 'Tier 2 • Secondary' },
            { id: '3', label: 'Tier 3 • Optional Stretch' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setTierFilter(btn.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                tierFilter === btn.id
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subtopics (e.g., RAG, FastAPI, LangGraph, Gradient Descent, PyTorch)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Needs Revision">Needs Revision</option>
            <option value="BOOKMARKED">Bookmarked</option>
            <option value="VISUALIZER">Has Concept Visualizer</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {roadmap.phases.map((phase) => {
          const isFiltering = Boolean(searchQuery.trim() || statusFilter !== 'ALL' || tierFilter !== 'ALL');
          const phaseOpen = isFiltering || Boolean(expandedPhases[phase.id]);

          const filteredStages = phase.stages
            .map((stage) => ({
              ...stage,
              topics: stage.topics
                .map((topic) => ({
                  ...topic,
                  subtopics: topic.subtopics.filter(matchesFilter),
                }))
                .filter((topic) => topic.subtopics.length > 0),
            }))
            .filter((stage) => stage.topics.length > 0);

          if (isFiltering && filteredStages.length === 0) return null;

          return (
            <div key={phase.id} className="rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <button
                onClick={() => toggle(setExpandedPhases, phase.id)}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-900/40 transition"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {phaseOpen ? <ChevronDown className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" /> : <ChevronRight className="w-5 h-5 text-slate-500 mt-0.5 shrink-0" />}
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono font-bold uppercase text-indigo-400">Phase {phase.number}</div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white truncate">{phase.title}</h2>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{phase.description}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-emerald-400">{phase.completion_pct}%</div>
                  <div className="text-[11px] text-slate-500">{phase.completed_count}/{phase.total_count}</div>
                </div>
              </button>

              {phaseOpen && (
                <div className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-3 border-t border-slate-800/80 pt-3">
                  {(isFiltering ? filteredStages : phase.stages).map((stage) => {
                    const stageOpen = isFiltering || Boolean(expandedStages[stage.id]);
                    return (
                      <div key={stage.id} className="rounded-xl bg-slate-950/70 border border-slate-800/90 overflow-hidden">
                        <button
                          onClick={() => toggle(setExpandedStages, stage.id)}
                          className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-900/70 transition"
                        >
                          <div className="flex items-center gap-2.5">
                            {stageOpen ? <ChevronDown className="w-4 h-4 text-indigo-400" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                            <span className="text-xs sm:text-sm font-bold text-slate-200">{stage.title}</span>
                          </div>
                          <span className="text-xs font-mono text-slate-400">{stage.completed_count}/{stage.total_count}</span>
                        </button>

                        {stageOpen && (
                          <div className="px-3 pb-3 space-y-2">
                            {stage.topics.map((topic) => {
                              const topicOpen = isFiltering || Boolean(expandedTopics[topic.id]);
                              return (
                                <div key={topic.id} className="rounded-xl bg-[#0D1117] border border-slate-800/80">
                                  <button
                                    onClick={() => toggle(setExpandedTopics, topic.id)}
                                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-900/50 transition"
                                  >
                                    <div className="flex items-center gap-2">
                                      {topicOpen ? <ChevronDown className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                                      <span className="text-xs font-semibold text-slate-300">{topic.title}</span>
                                    </div>
                                    <span className="text-[11px] font-mono text-slate-500">{topic.completed_count}/{topic.total_count}</span>
                                  </button>

                                  {topicOpen && (
                                    <div className="px-3 pb-3 pt-1 space-y-1.5">
                                      {topic.subtopics.map((sub) => {
                                        const isActive = sub.id === activeSubtopicId;
                                        const subAny = sub as any;
                                        const hasUnmetPrereqs =
                                          Array.isArray(subAny.prerequisites) &&
                                          subAny.prerequisites.length > 0 &&
                                          subAny.prerequisites_met === false;

                                        return (
                                          <button
                                            key={sub.id}
                                            onClick={() => onSelectSubtopic(sub.id)}
                                            className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition ${
                                              isActive
                                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                                : 'bg-slate-900/70 hover:bg-slate-800/90 border-slate-800/80 text-slate-300'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              {getStatusIcon(sub.status)}
                                              <span className="text-xs font-medium truncate">{sub.title}</span>
                                              {hasUnmetPrereqs && (
                                                <span
                                                  title="Complete prerequisite subtopics first"
                                                  className="text-amber-400 shrink-0"
                                                >
                                                  <Lock className="w-3 h-3" />
                                                </span>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                              {getTierBadge(subAny.priority_tier)}
                                              {subAny.estimated_hours && (
                                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                                                  {subAny.estimated_hours}h
                                                </span>
                                              )}
                                              {sub.visualizer_type && (
                                                <span title="Interactive Visualizer Available" className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono flex items-center gap-1">
                                                  <Eye className="w-3 h-3" /> Viz
                                                </span>
                                              )}
                                              {sub.has_saved_code && (
                                                <span title="Saved Python Code" className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                                                  <Code2 className="w-3 h-3" />
                                                </span>
                                              )}
                                              {sub.bookmarked && <Bookmark className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                                            </div>
                                          </button>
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};