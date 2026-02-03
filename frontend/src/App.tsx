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
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";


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
  return (
    <div className="space-y-2">
      <Tabs defaultValue="write" className="w-full">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">{label}</label>
          <TabsList className="h-8 p-1 bg-muted">
            <TabsTrigger value="write" className="h-6 px-3 text-xs">Write</TabsTrigger>
            <TabsTrigger value="preview" className="h-6 px-3 text-xs">Preview</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="write" className="mt-2">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-[250px] px-4 py-3 rounded-lg border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono text-sm"
          />
        </TabsContent>
        <TabsContent value="preview" className="mt-2">
          <div className="w-full h-[250px] rounded-lg border bg-card">
            <ScrollArea className="h-full w-full">
              <div className="px-4 py-3 markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
              </div>
            </ScrollArea>
          </div>
        </TabsContent>
      </Tabs>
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
  const [stopConditions, setStopConditions] = useState<StopConditions>(defaultStopConditions);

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
        setConsecutiveNoImprovement(event.data.metrics.consecutive_no_improvement || 0);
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
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary shadow-sm hover:bg-primary/20 transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <h1 className="font-bold text-xl tracking-tight text-foreground/90">Refacode</h1>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">AI Code Refactoring</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Badge
                variant={phase === 'completed' ? 'outline' : phase === 'running' || phase === 'analyzing' ? 'default' : 'secondary'}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium transition-all gap-1.5",
                  phase === 'completed' && "bg-green-500/10 text-green-700 hover:bg-green-500/20 border-green-200",
                  (phase === 'running' || phase === 'analyzing') && "animate-pulse"
                )}
              >
                {phase === 'running' || phase === 'analyzing' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                <span className="capitalize">{phase}</span>
              </Badge>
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
                    className="w-full h-11 text-base bg-gradient-to-r from-neutral-800 to-neutral-900 hover:from-neutral-900 hover:to-black text-white shadow-md border-0"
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
              <div className="space-y-0">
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
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AnalysisTab)} className="w-full">
                  <div className="border-b border-border">
                    <TabsList className="h-10 bg-transparent p-0">
                      <TabsTrigger
                        value="tree"
                        className="h-10 px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                      >
                        <ListTree className="w-4 h-4 mr-2" />
                        File Tree
                      </TabsTrigger>
                      <TabsTrigger
                        value="report"
                        className="h-10 px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Report
                        {reportContent && phase === 'analyzing' && (
                          <Loader2 className="w-3 h-3 animate-spin ml-2" />
                        )}
                      </TabsTrigger>
                      <TabsTrigger
                        value="plan"
                        className="h-10 px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                      >
                        <FileCode2 className="w-4 h-4 mr-2" />
                        Plan
                        {planContent && phase === 'analyzing' && (
                          <Loader2 className="w-3 h-3 animate-spin ml-2" />
                        )}
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <div className="min-h-[400px] mt-4">
                    <TabsContent value="tree" className="m-0">
                      {fileTree && <FileTree tree={fileTree} />}
                    </TabsContent>

                    <TabsContent value="report" className="m-0">
                      <div className="bg-card rounded-lg border border-border">
                        <ScrollArea className="h-[500px]">
                          <div className="p-4 markdown-content">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{reportContent || 'Generating report...'}</ReactMarkdown>
                          </div>
                        </ScrollArea>
                      </div>
                    </TabsContent>

                    <TabsContent value="plan" className="m-0">
                      <div className="bg-card rounded-lg border border-border">
                        <ScrollArea className="h-[500px]">
                          <div className="p-4 markdown-content">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{planContent || 'Generating plan...'}</ReactMarkdown>
                          </div>
                        </ScrollArea>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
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

            {/* Start Button & Config */}
            <div className="flex gap-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1 h-12">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    Configure Stop Conditions
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Stop Conditions</DialogTitle>
                    <DialogDescription>
                      Refactoring will stop automatically when any of these conditions are met.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="max_iter" className="text-right">Max Iterations</Label>
                      <Input
                        id="max_iter"
                        type="number"
                        value={stopConditions.max_iterations}
                        onChange={(e) => setStopConditions({ ...stopConditions, max_iterations: parseInt(e.target.value) })}
                        className="col-span-3"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="pass_rate" className="text-right">Target Pass %</Label>
                      <Input
                        id="pass_rate"
                        type="number"
                        value={stopConditions.target_test_pass_rate}
                        onChange={(e) => setStopConditions({ ...stopConditions, target_test_pass_rate: parseFloat(e.target.value) })}
                        className="col-span-3"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="max_tokens" className="text-right">Max Tokens</Label>
                      <Input
                        id="max_tokens"
                        type="number"
                        value={stopConditions.max_tokens}
                        onChange={(e) => setStopConditions({ ...stopConditions, max_tokens: parseInt(e.target.value) })}
                        className="col-span-3"
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="max_consecutive" className="text-right">Max No Improve</Label>
                      <Input
                        id="max_consecutive"
                        type="number"
                        value={stopConditions.max_consecutive_no_improvement}
                        onChange={(e) => setStopConditions({ ...stopConditions, max_consecutive_no_improvement: parseInt(e.target.value) })}
                        className="col-span-3"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" className="w-full h-11 text-base bg-gradient-to-r from-neutral-800 to-neutral-900 hover:from-neutral-900 hover:to-black text-white shadow-md border-0">Save Changes</Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button
                onClick={handleStartRefactoring}
                className="flex-[2] h-12 text-base bg-gradient-to-r from-neutral-800 to-neutral-900 hover:from-neutral-900 hover:to-black text-white shadow-md border-0"
                size="lg"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Start Refactoring
              </Button>
            </div>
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
                  <Button
                    onClick={handleStop}
                    variant="destructive"
                    size="sm"
                  >
                    <Square className="w-4 h-4 mr-2" />
                    Stop
                  </Button>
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
              <div className="mt-8">
                <Card className="overflow-hidden border-neutral-200 dark:border-neutral-800 shadow-lg">
                  <div className="h-2 bg-gradient-to-r from-neutral-500 to-neutral-600" />
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="p-2 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <h3 className="font-semibold text-xl text-neutral-900 dark:text-neutral-100">Final Report</h3>
                    </div>

                    <div className="bg-neutral-50/50 dark:bg-neutral-900/30 rounded-lg border border-neutral-200 dark:border-neutral-800">
                      <ScrollArea className="h-[500px]">
                        <div className="p-6 markdown-content">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{finalSummary.summary_text}</ReactMarkdown>
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
