export type SubtopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision' | string;

export type VisualizerType =
  | 'linear_regression'
  | 'gradient_descent'
  | 'knn_decision_boundary'
  | 'neural_network'
  | 'backpropagation'
  | 'attention_mechanism'
  | 'state_lifecycle'
  | 'use_effect_flow'
  | string;

export interface SubtopicSummary {
  id: string;
  title: string;
  visualizer_type?: VisualizerType | null;
  youtube_url?: string;
  youtube_title?: string;
  docs_url?: string;
  docs_title?: string;
  status: SubtopicStatus;
  bookmarked: boolean;
  time_spent_seconds: number;
  has_notes: boolean;
  has_saved_code: boolean;
  priority_tier?: 1 | 2 | 3;
  estimated_hours?: number | null;
  completion_criteria?: string[];
}

export interface TopicSummary {
  id: string;
  title: string;
  youtube_url?: string;
  youtube_title?: string;
  docs_url?: string;
  docs_title?: string;
  completed_count: number;
  total_count: number;
  completion_pct: number;
  status: string;
  subtopics: SubtopicSummary[];
}

export interface StageSummary {
  id: string;
  title: string;
  completed_count: number;
  total_count: number;
  completion_pct: number;
  status: string;
  topics: TopicSummary[];
}

export interface PhaseSummary {
  id: string;
  number: number;
  title: string;
  description: string;
  completed_count: number;
  total_count: number;
  completion_pct: number;
  status: string;
  stages: StageSummary[];
}

export interface OverallProgress {
  completed_subtopics: number;
  in_progress_subtopics: number;
  revision_subtopics: number;
  bookmarked_subtopics: number;
  pending_subtopics: number;
  total_subtopics: number;
  completion_pct: number;
}

export interface RoadmapHierarchy {
  meta: {
    title: string;
    subtitle?: string;
    [key: string]: unknown;
  };
  overall: OverallProgress;
  phases: PhaseSummary[];
}

export type RoadmapResponse = RoadmapHierarchy;

export interface VideoResources {
  primary_url: string;
  primary_title: string;
  primary_channel: string;
  alternative_url: string;
  alternative_title: string;
  alternative_channel: string;
}

export interface SubtopicDetail {
  id: string;
  title: string;
  phase_id: string;
  phase_number: number;
  phase_title: string;
  stage_id: string;
  stage_title: string;
  topic_id: string;
  topic_title: string;
  visualizer_type?: VisualizerType | null;
  youtube_url: string;
  youtube_title: string;
  docs_url: string;
  docs_title: string;
  documentation_url: string;
  video_resources: VideoResources;
  prerequisites: string[];
  priority_tier?: 1 | 2 | 3;
  estimated_hours?: number | null;
  completion_criteria?: string[];
  conceptual_examples: string[];
  why_it_matters_ml: string;
  practical_applications: string[];
  common_mistakes: string[];
  coding_exercises: string[];
  explanation: string;
  code_examples: string;
  interview_questions: string[];
  related_subtopics: string[];
  related_details: Array<{ id: string; title: string }>;
  prev_subtopic_id?: string | null;
  next_subtopic_id?: string | null;
  global_index?: number;
  total_count?: number;
  progress: {
    status: SubtopicStatus;
    bookmarked: boolean;
    notes: string;
    saved_code: string;
    time_spent_seconds: number;
    revised_count: number;
    completed_at?: string | null;
  };
}

export interface DashboardData {
  user?: {
    id: number;
    email: string;
    display_name: string;
  };
  overall: OverallProgress;
  current_position?: {
    phase_id: string;
    phase_number: number;
    phase_title: string;
    stage_id: string;
    stage_title: string;
    topic_id: string;
    topic_title: string;
    subtopic_id: string;
    subtopic_title: string;
  };
  study_metrics?: {
    total_study_hours: number;
    daily_streak: number;
    weekly_study_hours: number;
    target_daily_minutes: number;
  };
  portfolio_metrics?: {
    completed_projects: number;
    total_projects: number;
    completed_assignments: number;
    total_assignments: number;
    github_profile_url?: string;
  };
  skills_acquired?: string[];
  phases_overview?: Array<{
    id: string;
    number: number;
    title: string;
    completed_count: number;
    total_count: number;
    completion_pct: number;
    status: string;
  }>;
}

export interface ProjectItem {
  id: string;
  title: string;
  tools_libraries: string[];
  steps: string[];
  [key: string]: any;
}

export interface CodingChallenge {
  id: string;
  title: string;
  starter_code: string;
  completed?: boolean;
  user_code?: string;
  [key: string]: any;
}

export interface RevisionItem {
  subtopic_id: string;
  title: string;
  phase_title: string;
  stage_title: string;
  topic_title: string;
  status: string;
  bookmarked: boolean;
  notes: string;
  revised_count: number;
  interview_questions: string[];
  explanation: string;
}

export interface HeatmapPoint {
  date: string;
  minutes: number;
  level: number;
}

export interface StudyAnalyticsData {
  heatmap: HeatmapPoint[];
  daily_totals: Array<{ date: string; minutes: number }>;
  recent_sessions: Array<{
    id: number;
    subtopic_id?: string | null;
    subtopic_title: string;
    duration_minutes: number;
    study_date: string;
    notes: string;
  }>;
}
