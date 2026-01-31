export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  language?: string;
  size?: number;
}

export interface TestResult {
  file_path: string;
  total_tests: number;
  passed: number;
  failed: number;
  skipped: number;
  error_messages: string[];
}

export interface TestSuiteResult {
  suite_name: string;
  total_tests: number;
  passed: number;
  failed: number;
  skipped: number;
  pass_rate: number;
  file_results: TestResult[];
  top_failing_files: string[];
}

export interface GoalItem {
  id: string;
  description: string;
  completed: boolean;
  notes?: string;
}

export interface IterationMetrics {
  test_pass_rate: number;
  coverage?: number;
  tokens_used: number;
  files_modified: number;
  lines_added: number;
  lines_removed: number;
}

export interface Iteration {
  id: string;
  number: number;
  phase: string;
  started_at: string;
  completed_at?: string;
  goals: GoalItem[];
  test_results?: TestSuiteResult;
  evaluation_report: string;
  next_plan: string;
  metrics: IterationMetrics;
  continue_reason?: string;
  stop_reason?: string;
}

export interface AnalysisReport {
  content: string;
  language_stats: Record<string, number>;
  frameworks_detected: string[];
  total_files: number;
  total_lines: number;
  complexity_score?: number;
  generated_at?: string;
}

export interface ImplementationPlan {
  content: string;
  phases: any[];
  estimated_iterations: number;
  target_language?: string;
  target_framework?: string;
  generated_at?: string;
}

export interface StopConditions {
  max_iterations: number;
  target_test_pass_rate: number;
  target_coverage?: number;
  max_tokens: number;
  max_consecutive_no_improvement: number;
}

export interface Project {
  id: string;
  created_at: string;
  status: string;
  repo_url: string;
  init_prompt: string;
  file_tree?: FileNode;
  analysis_report: AnalysisReport;
  implementation_plan: ImplementationPlan;
  start_prompt: string;
  edited_report: string;
  edited_plan: string;
  iterations: Iteration[];
  current_iteration?: number;
  stop_conditions: StopConditions;
  metrics_history: IterationMetrics[];
  final_summary: string;
  total_tokens_used: number;
}

export type Phase = 'init' | 'analyzing' | 'analyzed' | 'start' | 'running' | 'completed';

export interface AnalysisStep {
  id: string;
  label: string;
  status: 'pending' | 'in_progress' | 'complete' | 'error';
  message?: string;
}

export interface StreamEvent {
  type: string;
  data: any;
}
