import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  FolderGit2,
  Code2,
  Award,
  Eye,
} from 'lucide-react';
import { DashboardData, RoadmapHierarchy, StudyAnalyticsData } from '../types/roadmap';
import { StudyStreakCard } from '../components/StudyStreakCard';

interface DashboardPageProps {
  data: DashboardData;
  analytics?: StudyAnalyticsData;
  reactRoadmap?: RoadmapHierarchy;
  userName?: string;
  onSelectSubtopic: (id: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  analytics,
  reactRoadmap,
  userName,
  onSelectSubtopic,
  onNavigateTab,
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

  const mlCompleted = overall.completed_subtopics;
  const mlTotal = overall.total_subtopics;
  const reactCompleted = reactRoadmap?.overall?.completed_subtopics ?? 0;
  const reactTotal = reactRoadmap?.overall?.total_subtopics ?? 0;

  return (
    <div className="space-y-6 pb-10">
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span><strong className="text-emerald-400">Schedule Flow:</strong> Foundations (Dec 2026–Jan 2027) → Early Applied AI & RAG + Apps (Feb 2027) → Deep Learning, Agents/MCP & Mock Interviews (Mar 2027) → Production (Apr 2027) → Portfolio & Graduation (<strong className="text-indigo-300">Aug 27, 2027</strong>)</span>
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