export type SubtopicStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Needs Revision';

export type VisualizerType =
  | 'loops_functions'
  | 'arrays_matrices'
  | 'gradient_descent'
  | 'neural_networks'
  | 'backpropagation'
  | 'decision_trees'
  | 'clustering'
  | 'nn_training';

export interface SubtopicSummary {
  id: string;
  title: string;
  visualizer_type: VisualizerType | null;
  status: SubtopicStatus;
  bookmarked: boolean;
  time_spent_seconds: number;
  has_notes: boolean;
  has_saved_code: boolean;
}

export interface TopicSummary {
  id: string;
  title: string;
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

export interface RoadmapHierarchy {
  meta: {
    title: string;
    learner: { degree: string; graduation_year: number; current_skills: string[]; math_baseline: string; career_objective: string; target_countries: string[]; };
    total_phases: number;
    total_subtopics: number;
  };
  overall: { completed_subtopics: number; in_progress_subtopics: number; revision_subtopics: number; bookmarked_subtopics: number; pending_subtopics: number; total_subtopics: number; completion_pct: number; };
  phases: PhaseSummary[];
}

export interface SubtopicDetail {
  id: string;
  title: string;
  visualizer_type: VisualizerType | null;
  phase_id: string;
  phase_number: number;
  phase_title: string;
  stage_id: string;
  stage_title: string;
  topic_id: string;
  topic_title: string;
  global_index: number;
  total_count: number;
  prev_subtopic_id: string | null;
  next_subtopic_id: string | null;
  explanation: string;
  why_it_matters_ml: string;
  prerequisites: string[];
  conceptual_examples: string[];
  code_examples: string;
  practical_applications: string[];
  common_mistakes: string[];
  coding_exercises: string[];
  interview_questions: string[];
  video_resources: { primary_title: string; primary_channel: string; primary_url: string; alternative_title: string; alternative_channel: string; alternative_url: string; };
  documentation_url: string;
  related_details: { id: string; title: string }[];
  progress: { status: SubtopicStatus; bookmarked: boolean; notes: string; saved_code: string; time_spent_seconds: number; revised_count: number; completed_at: string | null; };
}

export interface DashboardData {
  overall: RoadmapHierarchy['overall'];
  current_position: { phase_id: string; phase_number: number; phase_title: string; stage_id: string; stage_title: string; topic_id: string; topic_title: string; subtopic_id: string; subtopic_title: string; };
  study_metrics: { total_study_hours: number; daily_streak: number; weekly_study_hours: number; target_daily_minutes: number; };
  portfolio_metrics: { completed_projects: number; total_projects: number; completed_assignments: number; total_assignments: number; github_profile_url: string; };
  skills_acquired: string[];
  phases_overview: { id: string; number: number; title: string; completed_count: number; total_count: number; completion_pct: number; status: string; }[];
}

export interface ProjectItem {
  id: string;
  title: string;
  linked_phase_id: string;
  linked_phase_title: string;
  difficulty: string;
  problem_statement: string;
  prerequisites: string[];
  dataset_name: string;
  dataset_url: string;
  tools_libraries: string[];
  folder_structure: string;
  steps: string[];
  expected_output: string;
  github_instructions: string;
  deployment_instructions: string;
  interview_explanation: string;
  record: { status: string; repo_url: string; deployment_url: string; readme_quality: number; code_quality: number; documentation_score: number; notes: string; };
}

export interface CodingChallenge {
  id: string;
  title: string;
  phase: string;
  difficulty: string;
  problem: string;
  starter_code: string;
  solution_code: string;
  explanation: string;
  completed: boolean;
  user_code: string;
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

export interface StudyAnalyticsData {
  heatmap: { date: string; minutes: number; level: number }[];
  daily_totals: { date: string; minutes: number }[];
  recent_sessions: { id: number; subtopic_id: string | null; subtopic_title: string; duration_minutes: number; study_date: string; notes: string; }[];
}