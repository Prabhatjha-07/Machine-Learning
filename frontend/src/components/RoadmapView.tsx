import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  RotateCcw,
  Search,
} from 'lucide-react';
import { api, RoadmapResponse, SubtopicSummary } from '../api/client';

interface Props {
  track: 'ml' | 'reactjs';
  onSelectSubtopic: (subtopicId: string) => void;
  onNotify?: (msg: string) => void;
}

const STATUS_OPTIONS = ['Not Started', 'In Progress', 'Completed', 'Needs Revision'] as const;

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    case 'In Progress':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40';
    case 'Needs Revision':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

export const RoadmapView: React.FC<Props> = ({ track, onSelectSubtopic, onNotify }) => {
  const [data, setData] = useState<RoadmapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>({});
  const [openStages, setOpenStages] = useState<Record<string, boolean>>({});

  const loadRoadmap = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getRoadmap(track);
      setData(res);
      const initialPhases: Record<string, boolean> = {};
      const initialStages: Record<string, boolean> = {};
      res.phases.forEach((p: any, pIdx: number) => {
        initialPhases[p.id] = pIdx === 0;
        p.stages.forEach((s: any, sIdx: number) => {
          initialStages[s.id] = pIdx === 0 && sIdx === 0;
        });
      });
      setOpenPhases(initialPhases);
      setOpenStages(initialStages);
    } catch (err: any) {
      setError(err?.message || 'Failed to load roadmap');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, [track]);

  const handleStatusChange = async (subtopicId: string, newStatus: string) => {
    try {
      await api.updateSubtopicProgress(subtopicId, { status: newStatus });
      onNotify?.(`Marked as ${newStatus}`);
      await loadRoadmap();
    } catch (err: any) {
      onNotify?.(err?.message || 'Failed to update status');
    }
  };

  const handleToggleBookmark = async (sub: SubtopicSummary) => {
    try {
      await api.updateSubtopicProgress(sub.id, { bookmarked: !sub.bookmarked });
      onNotify?.(!sub.bookmarked ? 'Bookmarked subtopic' : 'Removed bookmark');
      await loadRoadmap();
    } catch (err: any) {
      onNotify?.(err?.message || 'Failed to toggle bookmark');
    }
  };

  const matchesFilter = (sub: SubtopicSummary) => {
    const matchesSearch =
      !searchQuery.trim() || sub.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'BOOKMARKED' ? sub.bookmarked : sub.status === statusFilter);
    return matchesSearch && matchesStatus;
  };

  if (loading) {
    return (
      <div className="p-8 rounded-2xl bg-[#111622] border border-slate-800 text-center text-sm text-slate-300">
        Loading {track === 'reactjs' ? 'React.js' : 'ML'} roadmap...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-sm text-rose-200">
        {error || 'Roadmap unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-[#111622] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">{data.meta.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{data.meta.subtitle}</p>
        </div>
        <div className="min-w-[220px] space-y-1.5">
          <div className="flex justify-between text-xs font-mono text-slate-300">
            <span>
              {data.overall.completed_subtopics} / {data.overall.total_subtopics} Completed
            </span>
            <span className="text-emerald-400 font-bold">{data.overall.completion_pct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${data.overall.completion_pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subtopics..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111622] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#111622] border border-slate-800 text-sm text-slate-200"
        >
          <option value="ALL">All Statuses</option>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Needs Revision">Needs Revision</option>
          <option value="BOOKMARKED">Bookmarked</option>
        </select>
      </div>

      <div className="space-y-4">
        {data.phases.map((phase) => {
          const isPhaseOpen = !!openPhases[phase.id];
          return (
            <div key={phase.id} className="rounded-2xl bg-[#111622] border border-slate-800 overflow-hidden">
              <button
                onClick={() => setOpenPhases((prev) => ({ ...prev, [phase.id]: !prev[phase.id] }))}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-900/50 transition"
              >
                <div className="flex items-center gap-3">
                  {isPhaseOpen ? (
                    <ChevronDown className="w-4 h-4 text-indigo-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-indigo-400">
                      Phase {phase.number}
                    </div>
                    <div className="text-base font-bold text-white">{phase.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{phase.description}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono text-slate-300">
                    {phase.completed_count}/{phase.total_count} ({phase.completion_pct}%)
                  </div>
                </div>
              </button>

              {isPhaseOpen && (
                <div className="px-5 pb-5 space-y-3 border-t border-slate-800/80 pt-4">
                  {phase.stages.map((stage) => {
                    const isStageOpen = !!openStages[stage.id];
                    return (
                      <div key={stage.id} className="rounded-xl bg-[#0D1117] border border-slate-800 overflow-hidden">
                        <button
                          onClick={() => setOpenStages((prev) => ({ ...prev, [stage.id]: !prev[stage.id] }))}
                          className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-900/50 transition"
                        >
                          <div className="flex items-center gap-2">
                            {isStageOpen ? (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-500" />
                            )}
                            <span className="text-sm font-semibold text-slate-100">{stage.title}</span>
                          </div>
                          <span className="text-xs font-mono text-slate-400">
                            {stage.completed_count}/{stage.total_count}
                          </span>
                        </button>

                        {isStageOpen && (
                          <div className="px-4 pb-4 space-y-4">
                            {stage.topics.map((topic) => {
                              const visibleSubs = topic.subtopics.filter(matchesFilter);
                              if (visibleSubs.length === 0) return null;
                              return (
                                <div key={topic.id} className="space-y-2">
                                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-1">
                                    {topic.title} ({topic.completed_count}/{topic.total_count})
                                  </div>
                                  <div className="space-y-2">
                                    {visibleSubs.map((sub) => (
                                      <div
                                        key={sub.id}
                                        className="p-3 rounded-xl bg-[#111622] border border-slate-800 flex flex-wrap items-center justify-between gap-3"
                                      >
                                        <button
                                          onClick={() => onSelectSubtopic(sub.id)}
                                          className="flex items-center gap-2.5 text-left hover:text-indigo-300 transition flex-1 min-w-[200px]"
                                        >
                                          {sub.status === 'Completed' ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                          ) : sub.status === 'In Progress' ? (
                                            <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
                                          ) : sub.status === 'Needs Revision' ? (
                                            <RotateCcw className="w-4 h-4 text-amber-400 shrink-0" />
                                          ) : (
                                            <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                                          )}
                                          <span className="text-sm font-medium text-slate-100">
                                            {sub.title}
                                          </span>
                                        </button>

                                        <div className="flex items-center gap-2">
                                          <button
                                            onClick={() => handleToggleBookmark(sub)}
                                            className={`p-1.5 rounded-lg border transition ${
                                              sub.bookmarked
                                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                                            }`}
                                            title="Bookmark"
                                          >
                                            <Bookmark className="w-3.5 h-3.5" />
                                          </button>

                                          <select
                                            value={sub.status}
                                            onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                                            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${statusBadgeClass(
                                              sub.status
                                            )}`}
                                          >
                                            {STATUS_OPTIONS.map((opt) => (
                                              <option key={opt} value={opt} className="bg-slate-900 text-white">
                                                {opt}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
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
