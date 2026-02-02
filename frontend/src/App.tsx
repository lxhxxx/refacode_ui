import { useState, useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Github, Lock, Unlock, Play, Square, RefreshCw,
  FileCode2, FileText, ListTree, Loader2, ChevronRight,
  AlertCircle, CheckCircle2, Sparkles, Zap
} from 'lucide-react';
import { cn } from './lib/utils';
import {
  FileNode, Iteration, IterationMetrics, AnalysisStep,
  StopConditions, Project
} from './lib/types';
import * as api from './lib/api';
import { FileTree } from './components/FileTree';
import { InitPromptGuidelines, StartPromptGuidelines } from './components/Guidelines';
import { AnalysisProgress } from './components/AnalysisProgress';
import { IterationTimeline } from './components/IterationTimeline';
import { IterationDetails } from './components/IterationDetails';
import { MetricsChart, MetricsSummary } from './components/MetricsChart';
import { PhaseProgress } from './components/PhaseProgress';
import { StopConditionsDisplay } from './components/StopConditions';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";


type AppPhase = 'init' | 'analyzing' | 'analyzed' | 'start' | 'running' | 'completed';
type AnalysisTab = 'tree' | 'report' | 'plan';

const defaultStopConditions: StopConditions = {
  max_iterations: 10,
  target_test_pass_rate: 100,
  target_coverage: undefined,
  max_tokens: 500000,
  max_consecutive_no_improvement: 3,
};



interface EditorWithPreviewProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function EditorWithPreview({ label, value, onChange }: EditorWithPreviewProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{label}</label>
        <div className="flex bg-muted rounded-md p-1">
          <button
            onClick={() => setMode('write')}
            className={cn(
              "px-3 py-1 text-xs font-medium rounded-sm transition-all",
              mode === 'write' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Write
          </button>
          <button
            onClick={() => setMode('preview')}
            className={cn(
              "px-3 py-1 text-xs font-medium rounded-sm transition-all",
              mode === 'preview' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Preview
          </button>
        </div>
      </div>

      {mode === 'write' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-[250px] px-4 py-3 rounded-lg border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono text-sm"
        />
      ) : (
        <div className="w-full h-[250px] px-4 py-3 rounded-lg border bg-card overflow-auto">
          <div className="markdown-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}


function App() {
  // Phase tracking
  const [phase, setPhase] = useState<AppPhase>('init');

  // Init phase state
  const [repoUrl, setRepoUrl] = useState('');
  const [initPrompt, setInitPrompt] = useState('');
  const [isLocked, setIsLocked] = useState(false);

  // Analysis state
  const [projectId, setProjectId] = useState<string | null>(null);
  const [analysisSteps, setAnalysisSteps] = useState<AnalysisStep[]>([
    { id: 'clone', label: 'Cloning Repository', status: 'pending' },
    { id: 'file_tree', label: 'Analyzing File Structure', status: 'pending' },
    { id: 'languages', label: 'Detecting Languages & Frameworks', status: 'pending' },
    { id: 'report', label: 'Generating Analysis Report', status: 'pending' },
    { id: 'plan', label: 'Creating Implementation Plan', status: 'pending' },
  ]);
  const [activeTab, setActiveTab] = useState<AnalysisTab>('tree');
  const [fileTree, setFileTree] = useState<FileNode | null>(null);
  const [reportContent, setReportContent] = useState('');
  const [planContent, setPlanContent] = useState('');

  // Start phase state
  const [editedReport, setEditedReport] = useState('');
  const [editedPlan, setEditedPlan] = useState('');
  const [startPrompt, setStartPrompt] = useState('');
  const [stopConditions] = useState<StopConditions>(defaultStopConditions);

  // Iteration state
  const [iterations, setIterations] = useState<Iteration[]>([]);
  const [currentIteration, setCurrentIteration] = useState<number | null>(null);
  const [selectedIteration, setSelectedIteration] = useState<number | null>(null);
  const [currentPhase, setCurrentPhase] = useState<string>('analyze');
  const [metricsHistory, setMetricsHistory] = useState<IterationMetrics[]>([]);
  const [totalTokens, setTotalTokens] = useState(0);
  const [consecutiveNoImprovement, setConsecutiveNoImprovement] = useState(0);
  const [stopReason, setStopReason] = useState<string | null>(null);
  const [finalSummary, setFinalSummary] = useState<any>(null);

  const closeStreamRef = useRef<(() => void) | null>(null);

  // Handle analysis
  const handleAnalyze = useCallback(async () => {
    if (!repoUrl.trim()) return;

    setIsLocked(true);
    setPhase('analyzing');

    try {
      // Create project
      const { project_id } = await api.createProject(repoUrl, initPrompt);
      setProjectId(project_id);

      // Start streaming analysis
      const close = api.analyzeProjectStream(project_id, (event) => {
        if (event.type === 'step') {
          const { step, status, message } = event.data;
          setAnalysisSteps(prev => prev.map(s =>
            s.id === step ? { ...s, status, message } : s
          ));
        } else if (event.type === 'file_tree') {
          setFileTree(event.data.tree);
        } else if (event.type === 'report_chunk') {
          setReportContent(prev => prev + event.data.chunk);
        } else if (event.type === 'plan_chunk') {
          setPlanContent(prev => prev + event.data.chunk);
        } else if (event.type === 'complete') {
          setPhase('analyzed');
        } else if (event.type === 'error') {
          console.error('Analysis error:', event.data);
          setPhase('init');
          setIsLocked(false);
        }
      });

      closeStreamRef.current = close;
    } catch (error) {
      console.error('Failed to start analysis:', error);
      setPhase('init');
      setIsLocked(false);
    }
  }, [repoUrl, initPrompt]);

  // Handle start refactoring
  const handleStartRefactoring = useCallback(async () => {
    if (!projectId) return;

    // Save edited content
    await api.updateReportPlan(projectId, editedReport || reportContent, editedPlan || planContent);

    // Start refactoring
    await api.startRefactoring(projectId, startPrompt, stopConditions);

    setPhase('running');

    // Stream refactoring updates
    const close = api.refactorStream(projectId, (event) => {
      if (event.type === 'iteration_start') {
        const newIteration: Iteration = {
          id: `iter-${event.data.iteration}`,
          number: event.data.iteration,
          phase: 'analyze',
          started_at: new Date().toISOString(),
          goals: [],
          evaluation_report: '',
          next_plan: '',
          metrics: {
            test_pass_rate: 0,
            tokens_used: 0,
            files_modified: 0,
            lines_added: 0,
            lines_removed: 0,
          }
        };
        setIterations(prev => [...prev, newIteration]);
        setCurrentIteration(event.data.iteration);
        setSelectedIteration(event.data.iteration);
      } else if (event.type === 'phase') {
        setCurrentPhase(event.data.phase);
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, phase: event.data.phase } : it
        ));
      } else if (event.type === 'goals') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, goals: event.data.goals } : it
        ));
      } else if (event.type === 'goal_update') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? {
            ...it,
            goals: it.goals.map(g => g.id === event.data.goal_id ? { ...g, completed: event.data.completed } : g)
          } : it
        ));
      } else if (event.type === 'test_results') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, test_results: event.data.results } : it
        ));
      } else if (event.type === 'evaluation') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, evaluation_report: event.data.report } : it
        ));
      } else if (event.type === 'next_plan') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, next_plan: event.data.plan } : it
        ));
      } else if (event.type === 'metrics') {
        const metrics: IterationMetrics = {
          test_pass_rate: event.data.metrics.test_pass_rate,
          coverage: event.data.metrics.coverage,
          tokens_used: event.data.metrics.tokens_used,
          files_modified: event.data.metrics.files_modified,
          lines_added: event.data.metrics.lines_added,
          lines_removed: event.data.metrics.lines_removed,
        };
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, metrics } : it
        ));
        setMetricsHistory(prev => [...prev, metrics]);
        setTotalTokens(event.data.metrics.cumulative_tokens);
      } else if (event.type === 'continue') {
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, continue_reason: event.data.reason } : it
        ));
      } else if (event.type === 'stop') {
        setStopReason(event.data.reason);
        setIterations(prev => prev.map(it =>
          it.number === currentIteration ? { ...it, stop_reason: event.data.reason } : it
        ));
      } else if (event.type === 'complete') {
        setPhase('completed');
        setFinalSummary(event.data.summary);
      }
    });

    closeStreamRef.current = close;
  }, [projectId, editedReport, editedPlan, reportContent, planContent, startPrompt, stopConditions, currentIteration]);

  // Handle stop
  const handleStop = useCallback(async () => {
    if (projectId) {
      await api.stopRefactoring(projectId);
    }
    if (closeStreamRef.current) {
      closeStreamRef.current();
    }
  }, [projectId]);

  // Get selected iteration data
  const selectedIterationData = iterations.find(it => it.number === selectedIteration);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary shadow-sm hover:bg-primary/20 transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <h1 className="font-bold text-lg tracking-tight text-foreground/90">AI Code Refactoring</h1>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Iterative Modernization</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border shadow-sm transition-all",
              phase === 'completed'
                ? "bg-green-500/10 text-green-700 border-green-200"
                : phase === 'running' || phase === 'analyzing'
                  ? "bg-blue-500/10 text-blue-700 border-blue-200 animate-pulse"
                  : "bg-secondary text-secondary-foreground border-transparent"
            )}>
              {phase === 'running' || phase === 'analyzing' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
              <span className="capitalize">{phase}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Init Phase */}
        {(phase === 'init' || phase === 'analyzing' || phase === 'analyzed') && (
          <div className="space-y-6">
            {/* Input Section */}
            <Card>
              <CardContent className="pt-6 space-y-6">
                {/* Repo URL */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Github className="w-4 h-4" />
                    GitHub Repository URL
                    {isLocked && <Lock className="w-3 h-3 text-muted-foreground" />}
                  </Label>
                  <Input
                    type="url"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    disabled={isLocked}
                    placeholder="https://github.com/owner/repo"
                    className="h-11"
                  />
                </div>

                {/* Init Prompt */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <FileCode2 className="w-4 h-4" />
                      Init Prompt
                      {isLocked && <Lock className="w-3 h-3 text-muted-foreground" />}
                    </Label>
                    <InitPromptGuidelines />
                  </div>
                  <Textarea
                    value={initPrompt}
                    onChange={(e) => setInitPrompt(e.target.value)}
                    disabled={isLocked}
                    placeholder="Describe your refactoring goals, target language/framework, scope..."
                    rows={4}
                    className="resize-none"
                  />
                </div>

                {/* Analyze Button */}
                {phase === 'init' && (
                  <Button
                    onClick={handleAnalyze}
                    disabled={!repoUrl.trim()}
                    className="w-full h-11 text-base"
                    size="lg"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Analyze Repository
                  </Button>
                )}
              </CardContent>
            </Card>



            {/* Analysis Progress */}
            {phase === 'analyzing' && (
              <div className="space-y-4">
                <h2 className="font-semibold flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  Analyzing Repository...
                </h2>
                <AnalysisProgress steps={analysisSteps} />
              </div>
            )}

            {/* Analysis Results */}
            {(phase === 'analyzing' || phase === 'analyzed') && (fileTree || reportContent || planContent) && (
              <div className="space-y-4">
                {/* Tabs */}
                <div className="flex gap-1 border-b border-border">
                  {[
                    { id: 'tree' as const, label: 'File Tree', icon: ListTree },
                    { id: 'report' as const, label: 'Report', icon: FileText },
                    { id: 'plan' as const, label: 'Plan', icon: FileCode2 },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 border-b-2 -mb-px transition-colors",
                        activeTab === tab.id
                          ? "border-primary text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                      {tab.id === 'report' && reportContent && phase === 'analyzing' && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                      {tab.id === 'plan' && planContent && phase === 'analyzing' && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                <div className="min-h-[400px]">
                  {activeTab === 'tree' && fileTree && (
                    <FileTree tree={fileTree} />
                  )}
                  {activeTab === 'report' && (
                    <div className="p-4 bg-card rounded-lg border border-border max-h-[500px] overflow-auto">
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{reportContent || 'Generating report...'}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                  {activeTab === 'plan' && (
                    <div className="p-4 bg-card rounded-lg border border-border max-h-[500px] overflow-auto">
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{planContent || 'Generating plan...'}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Start Phase */}
        {phase === 'analyzed' && (
          <div className="mt-8 space-y-6 border-t border-border pt-8">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <ChevronRight className="w-5 h-5 text-primary" />
              Configure Refactoring
            </h2>

            {/* Editable Report & Plan */}
            <div className="grid gap-6 lg:grid-cols-2">
              <EditorWithPreview
                label="Edit Analysis Report"
                value={editedReport || reportContent}
                onChange={setEditedReport}
              />
              <EditorWithPreview
                label="Edit Implementation Plan"
                value={editedPlan || planContent}
                onChange={setEditedPlan}
              />
            </div>

            {/* Start Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Start Prompt</label>
                <StartPromptGuidelines />
              </div>
              <textarea
                value={startPrompt}
                onChange={(e) => setStartPrompt(e.target.value)}
                placeholder="Add any adjustments, priorities, or specific instructions for the refactoring process..."
                rows={3}
                className="w-full px-4 py-3 h-[250px] rounded-lg border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Start Button */}
            <button
              onClick={handleStartRefactoring}
              className="flex items-center justify-center w-full gap-2 px-6 py-3 rounded-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Start Refactoring
            </button>
          </div>
        )}

        {/* Running/Completed Phase */}
        {(phase === 'running' || phase === 'completed') && (
          <div className="space-y-6">
            {/* Phase Progress */}
            {phase === 'running' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    Refactoring in Progress
                  </h2>
                  <button
                    onClick={handleStop}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    <Square className="w-4 h-4" />
                    Stop
                  </button>
                </div>
                <PhaseProgress
                  phases={[
                    { id: 'analyze', label: 'Analyze', status: 'pending' },
                    { id: 'plan', label: 'Plan', status: 'pending' },
                    { id: 'refactor', label: 'Refactor', status: 'pending' },
                    { id: 'test', label: 'Test', status: 'pending' },
                    { id: 'evaluate', label: 'Evaluate', status: 'pending' },
                    { id: 'next', label: 'Next', status: 'pending' },
                  ]}
                  currentPhase={currentPhase}
                />
              </div>
            )}

            {/* Completed Header */}
            {phase === 'completed' && (
              <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <h2 className="text-xl font-semibold flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="w-6 h-6" />
                  Refactoring Complete
                </h2>
                {stopReason && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Stopped: {stopReason.replace(/_/g, ' ')}
                  </p>
                )}
              </div>
            )}

            {/* Main Content Grid */}
            <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
              {/* Timeline Sidebar */}
              <div className="space-y-4">
                <IterationTimeline
                  iterations={iterations}
                  currentIteration={currentIteration}
                  selectedIteration={selectedIteration}
                  onSelect={setSelectedIteration}
                />

                {/* Stop Conditions */}
                <StopConditionsDisplay
                  conditions={stopConditions}
                  currentMetrics={metricsHistory[metricsHistory.length - 1]}
                  totalIterations={iterations.length}
                  totalTokens={totalTokens}
                  consecutiveNoImprovement={consecutiveNoImprovement}
                />
              </div>

              {/* Iteration Details */}
              <div className="space-y-6">
                {selectedIterationData ? (
                  <div className="p-4 bg-card rounded-lg border min-h-[400px]">
                    <IterationDetails iteration={selectedIterationData} />
                  </div>
                ) : (
                  <div className="p-8 bg-card rounded-lg border flex items-center justify-center text-muted-foreground">
                    Select an iteration to view details
                  </div>
                )}

                {/* Metrics Charts */}
                {metricsHistory.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold">Progress Metrics</h3>
                    <MetricsSummary metricsHistory={metricsHistory} />
                    <MetricsChart metricsHistory={metricsHistory} />
                  </div>
                )}
              </div>
            </div>

            {/* Final Summary */}
            {phase === 'completed' && finalSummary && (
              <div className="mt-8 p-6 bg-card rounded-lg border space-y-4">
                <h3 className="font-semibold text-lg">Final Report</h3>
                <div className="markdown-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{finalSummary.summary_text}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
