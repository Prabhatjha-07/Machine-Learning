import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  FolderGit2,
  Code2,
  Award,
  Eye,
  GraduationCap,
  Sliders,
  Layers,
  Check,
} from 'lucide-react';
import { api } from '../api/client';
import { DashboardData, RoadmapHierarchy, StudyAnalyticsData } from '../types/roadmap';
import { StudyStreakCard } from '../components/StudyStreakCard';

interface DashboardPageProps {
  data: DashboardData;
  analytics?: StudyAnalyticsData;
  reactRoadmap?: RoadmapHierarchy;
  userName?: string;
  onSelectSubtopic: (id: string) => void;
  onNavigateTab: (tab: string) => void;
  onRefresh?: () => Promise<void> | void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  analytics,
  reactRoadmap,
  userName,
  onSelectSubtopic,
  onNavigateTab,
  onRefresh,
}) => {
  const overall = data?.overall ?? {
    completed_subtopics: 0,
    in_progress_subtopics: 0,
    revision_subtopics: 0,
    bookmarked_subtopics: 0,
    pending_subtopics: 0,
    total_subtopics: 0,
    completion_pct: 0,
  };
  const pos = data?.current_position;
  const study = data?.study_metrics ?? {
    total_study_hours: 0,
    daily_streak: 0,
    weekly_study_hours: 0,
    target_daily_minutes: 120,
  };
  const portfolio = data?.portfolio_metrics ?? {
    completed_projects: 0,
    total_projects: 0,
    completed_assignments: 0,
    total_assignments: 0,
    github_profile_url: '',
  };
  const phases = Array.isArray(data?.phases_overview) ? data.phases_overview : [];
  const skills = Array.isArray(data?.skills_acquired) ? data.skills_acquired : [];

  const tierProgress = (data as any)?.tier_progress ?? {
    tier_1: { completed: 0, total: 0, pct: 0, completed_hours: 0, total_hours: 0 },
    tier_2: { completed: 0, total: 0, pct: 0, completed_hours: 0, total_hours: 0 },
    tier_3: { completed: 0, total: 0, pct: 0, completed_hours: 0, total_hours: 0 },
  };
  const studyCapacity = (data as any)?.study_capacity ?? {};
  const initialGradDate = (data as any)?.graduation_date || '2027-08-27';

  const [weekdayHours, setWeekdayHours] = useState<string>(
    studyCapacity.weekday_study_hours != null ? String(studyCapacity.weekday_study_hours) : ''
  );
  const [weekendHours, setWeekendHours] = useState<string>(
    studyCapacity.weekend_study_hours != null ? String(studyCapacity.weekend_study_hours) : ''
  );
  const [gradDate, setGradDate] = useState<string>(initialGradDate);
  const [savingCapacity, setSavingCapacity] = useState(false);
  const [capacitySaved, setCapacitySaved] = useState(false);
  const [workloadPlan, setWorkloadPlan] = useState<any>(null);

  useEffect(() => {
    setWeekdayHours(
      studyCapacity.weekday_study_hours != null ? String(studyCapacity.weekday_study_hours) : ''
    );
    setWeekendHours(
      studyCapacity.weekend_study_hours != null ? String(studyCapacity.weekend_study_hours) : ''
    );
    setGradDate(initialGradDate);
  }, [studyCapacity.weekday_study_hours, studyCapacity.weekend_study_hours, initialGradDate]);

  useEffect(() => {
    api.getWorkloadPlan().then(setWorkloadPlan).catch(() => null);
  }, [data]);

  const handleSaveCapacity = async () => {
    try {
      setSavingCapacity(true);
      await api.updateSettings({
        graduation_date: gradDate || '2027-08-27',
        weekday_study_hours: weekdayHours === '' ? null : Number(weekdayHours),
        weekend_study_hours: weekendHours === '' ? null : Number(weekendHours),
      });
      setCapacitySaved(true);
      window.setTimeout(() => setCapacitySaved(false), 2500);
      if (onRefresh) await onRefresh();
      const updatedPlan = await api.getWorkloadPlan().catch(() => null);
      if (updatedPlan) setWorkloadPlan(updatedPlan);
    } finally {
      setSavingCapacity(false);
    }
  };

  const mlCompleted = overall.completed_subtopics;
  const mlTotal = overall.total_subtopics;
  const reactCompleted = reactRoadmap?.overall?.completed_subtopics ?? 0;
  const reactTotal = reactRoadmap?.overall?.total_subtopics ?? 0;

  const tierCards = [
    {
      key: 'tier_1',
      label: 'Tier 1 • Core Employability',
      desc: 'Python, SQL, Classical ML, FastAPI, Basic RAG & Docker',
      barClass: 'from-emerald-500 to-teal-400',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      stats: tierProgress.tier_1,
    },
    {
      key: 'tier_2',
      label: 'Tier 2 • Secondary Differentiation',
      desc: 'PyTorch DL, NLP/CV, Agents/LangGraph/MCP, AWS & MLOps',
      barClass: 'from-indigo-500 to-cyan-400',
      badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
      stats: tierProgress.tier_2,
    },
    {
      key: 'tier_3',
      label: 'Tier 3 • Optional Stretch',
      desc: 'Advanced System Design, Custom Kernels & Edge Scaling',
      barClass: 'from-amber-500 to-orange-400',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      stats: tierProgress.tier_3,
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-emerald-400">Schedule Flow:</strong> Foundations (Dec 2026–Jan 2027) → Early Applied AI & RAG + Apps (Feb 2027) → Deep Learning, Agents/MCP & Mock Interviews (Mar 2027) → Production (Apr 2027) → Portfolio & Graduation (<strong className="text-indigo-300">{gradDate}</strong>)
        </span>
        <span className="font-mono text-slate-400">Tier 1–3 • Zero DSA</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-[#121829] to-emerald-950/80 border border-indigo-500/30 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xl">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                <span>Active Curriculum Position • Phase {pos?.phase_number ?? 1}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                {pos?.subtopic_title ?? 'Start Your First ML Lesson'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                {pos?.phase_title ?? 'Phase 1'} → {pos?.stage_title ?? 'Stage 1'} →{' '}
                <span className="text-emerald-300 font-semibold">
                  {pos?.topic_title ?? 'Getting Started'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {pos?.subtopic_id && (
                <button
                  onClick={() => onSelectSubtopic(pos.subtopic_id)}
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition cursor-pointer"
                >
                  <span>Continue Lesson</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => onNavigateTab('visualizer')}
                className="px-4 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 font-semibold text-sm flex items-center gap-2 border border-slate-700 transition cursor-pointer"
              >
                <Eye className="w-4 h-4 text-emerald-400" />
                <span>Open Concept Visualizer</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
                <span>Roadmap Mastery</span>
                <BookOpen className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="text-3xl font-black text-indigo-400">{overall.completion_pct}%</div>
              <div className="text-xs text-slate-400 mt-1">
                {overall.completed_subtopics} / {overall.total_subtopics} subtopics completed
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
                <span>Study Streak & Hours</span>
                <Flame className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-3xl font-black text-amber-400">{study.daily_streak} Days</div>
              <div className="text-xs text-slate-400 mt-1">
                {study.total_study_hours}h total ({study.weekly_study_hours}h this week)
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
                <span>End-to-End Projects</span>
                <FolderGit2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-black text-emerald-400">
                {portfolio.completed_projects} / {portfolio.total_projects}
              </div>
              <button
                onClick={() => onNavigateTab('projects')}
                className="text-xs text-emerald-400 hover:underline mt-1 inline-block cursor-pointer"
              >
                View Project Blueprints →
              </button>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
                <span>Coding Challenges</span>
                <Code2 className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-3xl font-black text-purple-400">
                {portfolio.completed_assignments} / {portfolio.total_assignments}
              </div>
              <button
                onClick={() => onNavigateTab('practice')}
                className="text-xs text-purple-400 hover:underline mt-1 inline-block cursor-pointer"
              >
                Open Python Compiler →
              </button>
            </div>
          </div>

          {/* Priority Tier 1–3 Breakdown & Capacity Pacing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-base font-bold">Priority Tier Breakdown (Tier 1–3)</h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Core First Pacing
                </span>
              </div>
              <div className="space-y-4">
                {tierCards.map((tc) => (
                  <div key={tc.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold border ${tc.badgeClass}`}>
                          {tc.label}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-1">{tc.desc}</p>
                      </div>
                      <div className="text-right font-mono text-xs shrink-0">
                        <div className="font-bold text-slate-200">
                          {tc.stats?.completed ?? 0}/{tc.stats?.total ?? 0} ({tc.stats?.pct ?? 0}%)
                        </div>
                        {tc.stats?.total_hours !== undefined && (
                          <div className="text-[10px] text-slate-500">
                            {tc.stats.completed_hours}h / {tc.stats.total_hours}h
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${tc.barClass} transition-all duration-500`}
                        style={{ width: `${tc.stats?.pct ?? 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-base font-bold">Graduation & Study Capacity</h2>
                </div>
                <Sliders className="w-4 h-4 text-slate-500" />
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">
                    Target Graduation Date
                  </label>
                  <input
                    type="date"
                    value={gradDate}
                    onChange={(e) => setGradDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Weekday hrs/day
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="16"
                      placeholder="Unset"
                      value={weekdayHours}
                      onChange={(e) => setWeekdayHours(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Weekend hrs/day
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="16"
                      placeholder="Unset"
                      value={weekendHours}
                      onChange={(e) => setWeekendHours(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveCapacity}
                  disabled={savingCapacity}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {capacitySaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Saved Capacity & Pacing
                    </>
                  ) : (
                    <span>{savingCapacity ? 'Updating...' : 'Update Schedule Capacity'}</span>
                  )}
                </button>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1 text-[11px] text-slate-300">
                  <div>
                    Monthly Capacity:{' '}
                    <strong className="text-emerald-300 font-mono">
                      {studyCapacity.estimated_monthly_study_hours != null
                        ? `${studyCapacity.estimated_monthly_study_hours} hrs/mo`
                        : 'Set weekday/weekend hours'}
                    </strong>
                  </div>
                  {workloadPlan?.plan?.recommendation && (
                    <div className="text-slate-400 leading-relaxed pt-1">
                      {workloadPlan.plan.recommendation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Phase-by-Phase Progress</h2>
                <button
                  onClick={() => onNavigateTab('roadmap')}
                  className="text-xs text-indigo-400 hover:underline font-semibold cursor-pointer"
                >
                  Explore Full Tree →
                </button>
              </div>
              <div className="space-y-3.5">
                {phases.map((p) => (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200 truncate pr-3">
                        Phase {p.number}: {p.title}
                      </span>
                      <span className="font-mono text-slate-400 shrink-0">
                        {p.completed_count}/{p.total_count} ({p.completion_pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                        style={{ width: `${p.completion_pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-bold">Verified Skill Stack</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                  >
                    ✓ {sk}
                  </span>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1">
                <div>
                  In Progress:{' '}
                  <strong className="text-slate-200">{overall.in_progress_subtopics}</strong>
                </div>
                <div>
                  Needs Revision:{' '}
                  <strong className="text-amber-300">{overall.revision_subtopics}</strong>
                </div>
                <div>
                  Bookmarked:{' '}
                  <strong className="text-indigo-300">{overall.bookmarked_subtopics}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4">
          <StudyStreakCard
            userName={userName || data?.user?.display_name || 'Prabhat'}
            streakDays={study.daily_streak}
            totalCompleted={mlCompleted + reactCompleted}
            totalItems={mlTotal + reactTotal}
            heatmap={analytics?.heatmap ?? []}
            trackBreakdowns={[
              {
                label: 'ML & AI Roadmap',
                completed: mlCompleted,
                total: mlTotal,
                colorClass: 'text-emerald-400',
              },
              {
                label: 'React.js Mastery',
                completed: reactCompleted,
                total: reactTotal,
                colorClass: 'text-amber-400',
              },
              {
                label: 'Coding Challenges',
                completed: portfolio.completed_assignments,
                total: portfolio.total_assignments,
                colorClass: 'text-rose-400',
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
};