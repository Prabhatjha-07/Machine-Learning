import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Map as MapIcon,
  Atom,
  RotateCcw,
  Code2,
  BarChart3,
  Sun,
  Moon,
  Sparkles,
  Eye,
  LogOut,
  FolderGit2,
} from 'lucide-react';
import { api, AuthUser, getAuthToken } from './api/client';
import {
  DashboardData,
  RoadmapHierarchy,
  SubtopicDetail,
  ProjectItem,
  CodingChallenge,
  RevisionItem,
  StudyAnalyticsData,
} from './types/roadmap';
import { AuthScreen } from './components/AuthScreen';
import { DashboardPage } from './pages/DashboardPage';
import { RoadmapExplorerPage } from './pages/RoadmapExplorerPage';
import { SubtopicWorkspacePage } from './pages/SubtopicWorkspacePage';
import { VisualizerLabPage } from './pages/VisualizerLabPage';
import { ProjectsHubPage } from './pages/ProjectsHubPage';
import { RevisionHubPage } from './pages/RevisionHubPage';
import { CodingPracticePage } from './pages/CodingPracticePage';
import { AnalyticsSettingsPage } from './pages/AnalyticsSettingsPage';

type TabKey =
  | 'dashboard'
  | 'roadmap'
  | 'reactjs'
  | 'workspace'
  | 'visualizer'
  | 'projects'
  | 'revision'
  | 'practice'
  | 'analytics';

const EMPTY_ROADMAP: RoadmapHierarchy = {
  meta: { title: 'Roadmap', subtitle: '' },
  overall: {
    completed_subtopics: 0,
    in_progress_subtopics: 0,
    revision_subtopics: 0,
    bookmarked_subtopics: 0,
    pending_subtopics: 0,
    total_subtopics: 0,
    completion_pct: 0,
  },
  phases: [],
};

const EMPTY_ANALYTICS: StudyAnalyticsData = {
  heatmap: [],
  daily_totals: [],
  recent_sessions: [],
};

class ViewErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-200 space-y-3">
          <div className="font-bold text-sm">Failed to render this view:</div>
          <pre className="text-xs whitespace-pre-wrap">{this.state.error.message}</pre>
          <button
            onClick={() => {
              this.setState({ error: null });
              this.props.onReset();
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
          >
            Back to Roadmap
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [darkMode, setDarkMode] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapHierarchy | null>(null);
  const [reactjsRoadmap, setReactjsRoadmap] = useState<RoadmapHierarchy | null>(null);
  const [activeSubtopic, setActiveSubtopic] = useState<SubtopicDetail | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [challenges, setChallenges] = useState<CodingChallenge[]>([]);
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [analytics, setAnalytics] = useState<StudyAnalyticsData | null>(null);
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const clearUserState = useCallback(() => {
    setDashboard(null);
    setRoadmap(null);
    setReactjsRoadmap(null);
    setActiveSubtopic(null);
    setProjects([]);
    setChallenges([]);
    setRevisionItems([]);
    setAnalytics(null);
    setSettings({});
    setActiveTab('dashboard');
  }, []);

  const handleLogout = useCallback(() => {
    api.logout();
    setCurrentUser(null);
    clearUserState();
    notify('Signed out');
  }, [clearUserState]);

  const loadAllData = useCallback(async () => {
    if (!getAuthToken()) return;
    setLoading(true);
    try {
      const [dashRes, roadRes, reactRes, projRes, codeRes, revRes, anaRes, setRes] =
        await Promise.all([
          api.getDashboard().catch(() => null),
          api.getRoadmap('ml').catch(() => null),
          api.getRoadmap('react').catch(() => null),
          api.getProjects().catch(() => []),
          api.getCodingPractice().catch(() => []),
          api.getRevisionItems().catch(() => []),
          api.getStudyAnalytics().catch(() => null),
          api.getSettings().catch(() => ({})),
        ]);

      if (dashRes) setDashboard(dashRes);
      if (roadRes) setRoadmap(roadRes);
      if (reactRes) setReactjsRoadmap(reactRes);
      setProjects(Array.isArray(projRes) ? projRes : []);
      setChallenges(Array.isArray(codeRes) ? codeRes : []);
      setRevisionItems(Array.isArray(revRes) ? revRes : []);
      if (anaRes) setAnalytics(anaRes);
      setSettings(setRes && typeof setRes === 'object' ? setRes : {});
    } catch (err: any) {
      if (String(err?.message || '').toLowerCase().includes('session expired')) {
        handleLogout();
      } else {
        notify(err?.message || 'Failed to load user data');
      }
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    let active = true;
    const initSession = async () => {
      if (!getAuthToken()) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        const me = await api.me();
        if (!active) return;
        setCurrentUser(me);
        await loadAllData();
      } catch {
        api.logout();
        if (active) {
          setCurrentUser(null);
          clearUserState();
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    initSession();
    return () => {
      active = false;
    };
  }, [loadAllData, clearUserState]);

  const handleAuthenticated = async (user: AuthUser) => {
    clearUserState();
    setCurrentUser(user);
    await loadAllData();
    notify(`Signed in as ${user.display_name}`);
  };

  const handleSelectSubtopic = async (id: string) => {
    try {
      const detail = await api.getSubtopicDetail(id);
      if (!detail || !detail.id) {
        notify('Subtopic details unavailable');
        return;
      }
      setActiveSubtopic(detail);
      setActiveTab('workspace');
    } catch (err: any) {
      notify(err?.message || 'Failed to load subtopic');
    }
  };

  const refreshActiveAndAll = async () => {
    await loadAllData();
    if (activeSubtopic) {
      try {
        const updated = await api.getSubtopicDetail(activeSubtopic.id);
        setActiveSubtopic(updated);
      } catch {
        // Keep current activeSubtopic if refresh fails
      }
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0B0D12] text-slate-200 flex flex-col items-center justify-center gap-3">
        <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
        <div className="text-sm font-semibold">Checking account session...</div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  if (loading || !dashboard) {
    return (
      <div className="min-h-screen bg-[#0B0D12] text-slate-200 flex flex-col items-center justify-center gap-3">
        <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
        <div className="text-sm font-semibold">
          Loading {currentUser.display_name}'s workspace...
        </div>
      </div>
    );
  }

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'roadmap', label: 'Roadmap Tree', icon: <MapIcon className="w-4 h-4" /> },
    { key: 'reactjs', label: 'React.js Roadmap', icon: <Atom className="w-4 h-4" /> },
    { key: 'visualizer', label: 'Concept Visualizer', icon: <Eye className="w-4 h-4" /> },
    { key: 'practice', label: 'Python Compiler', icon: <Code2 className="w-4 h-4" /> },
    {
      key: 'projects',
      label: `Projects (${projects.length || 13})`,
      icon: <FolderGit2 className="w-4 h-4" />,
    },
    {
      key: 'revision',
      label: 'Revision Hub',
      icon: <RotateCcw className="w-4 h-4" />,
      badge: revisionItems.length,
    },
    { key: 'analytics', label: 'Analytics & Backup', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const safeRoadmap = roadmap || EMPTY_ROADMAP;
  const safeReactRoadmap = reactjsRoadmap || EMPTY_ROADMAP;
  const safeAnalytics = analytics || EMPTY_ANALYTICS;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D12] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/85 dark:bg-[#0B0D12]/85 border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white font-black text-sm shadow-md">
              ML
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight leading-none">
                MY ML JOURNEY • {currentUser.display_name}
              </div>
              <div className="text-[11px] text-slate-400 font-medium mt-0.5">
                {dashboard.overall.completed_subtopics}/{dashboard.overall.total_subtopics} Subtopics (
                {dashboard.overall.completion_pct}%)
              </div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === item.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-300">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {activeSubtopic && (
              <button
                onClick={() => setActiveTab('workspace')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  activeTab === 'workspace'
                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                    : 'border-slate-700 text-slate-300 hover:border-indigo-500/50'
                }`}
              >
                Active Lesson
              </button>
            )}
            <button
              onClick={() => setDarkMode((d) => !d)}
              title="Toggle theme"
              className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-indigo-400 transition"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="px-2.5 py-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-rose-400 text-xs font-semibold flex items-center gap-1 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-10">
        <ViewErrorBoundary
          key={`${activeTab}-${activeSubtopic?.id || ''}`}
          onReset={() => setActiveTab('dashboard')}
        >
          {activeTab === 'dashboard' && (
            <DashboardPage
              data={dashboard}
              analytics={safeAnalytics}
              reactRoadmap={safeReactRoadmap}
              userName={currentUser.display_name}
              onSelectSubtopic={handleSelectSubtopic}
              onNavigateTab={(t) => setActiveTab(t as TabKey)}
              onRefresh={loadAllData}
            />
          )}
          {activeTab === 'roadmap' && (
            <RoadmapExplorerPage
              key="ml-roadmap"
              roadmap={safeRoadmap}
              activeSubtopicId={activeSubtopic?.id || null}
              onSelectSubtopic={handleSelectSubtopic}
            />
          )}
          {activeTab === 'reactjs' && (
            <RoadmapExplorerPage
              key="reactjs-roadmap"
              roadmap={safeReactRoadmap}
              activeSubtopicId={activeSubtopic?.id || null}
              onSelectSubtopic={handleSelectSubtopic}
            />
          )}
          {activeTab === 'visualizer' && (
            <VisualizerLabPage roadmap={safeRoadmap} onSelectSubtopic={handleSelectSubtopic} />
          )}
          {activeTab === 'workspace' && activeSubtopic && (
            <SubtopicWorkspacePage
              subtopic={activeSubtopic}
              onSelectSubtopic={handleSelectSubtopic}
              onBackToRoadmap={() =>
                setActiveTab(activeSubtopic.id.startsWith('react-') ? 'reactjs' : 'roadmap')
              }
              onRefresh={refreshActiveAndAll}
              onNotify={notify}
            />
          )}
          {activeTab === 'projects' && (
            <ProjectsHubPage
              projects={projects}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}
          {activeTab === 'revision' && (
            <RevisionHubPage
              items={revisionItems}
              onSelectSubtopic={handleSelectSubtopic}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}
          {activeTab === 'practice' && (
            <CodingPracticePage
              challenges={challenges}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsSettingsPage
              analytics={safeAnalytics}
              settings={settings}
              onRefresh={loadAllData}
              onNotify={notify}
            />
          )}
        </ViewErrorBoundary>
      </main>
    </div>
  );
}