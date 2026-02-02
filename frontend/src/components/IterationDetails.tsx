import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  CheckCircle2, Circle, FileText, ListChecks,
  TestTube2, ClipboardList, ArrowRight
} from 'lucide-react';
import { Iteration, GoalItem } from '../lib/types';
import { cn } from '../lib/utils';

interface IterationDetailsProps {
  iteration: Iteration;
}

type TabId = 'goals' | 'tests' | 'evaluation' | 'next';

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'goals', label: 'Goals', icon: <ListChecks className="w-4 h-4" /> },
  { id: 'tests', label: 'Tests', icon: <TestTube2 className="w-4 h-4" /> },
  { id: 'evaluation', label: 'Evaluation', icon: <ClipboardList className="w-4 h-4" /> },
  { id: 'next', label: 'Next Plan', icon: <ArrowRight className="w-4 h-4" /> },
];

function GoalsList({ goals }: { goals: GoalItem[] }) {
  const completedCount = goals.filter(g => g.completed).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold">Iteration Goals</h4>
        <span className="text-sm text-muted-foreground">
          {completedCount}/{goals.length} completed
        </span>
      </div>
      <div className="space-y-2">
        {goals.map((goal) => (
          <div
            key={goal.id}
            className={cn(
              "flex items-start gap-3 p-3 rounded-lg border",
              goal.completed ? "bg-green-500/5 border-green-500/20" : "bg-muted/30"
            )}
          >
            {goal.completed ? (
              <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-muted-foreground mt-0.5" />
            )}
            <div>
              <div className={cn(
                "text-sm",
                goal.completed && "line-through text-muted-foreground"
              )}>
                {goal.description}
              </div>
              {goal.notes && (
                <div className="text-xs text-muted-foreground mt-1">
                  {goal.notes}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TestResults({ iteration }: { iteration: Iteration }) {
  const results = iteration.test_results;
  if (!results) return <div className="text-muted-foreground">No test results available</div>;

  const passRate = results.pass_rate;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-muted/50 text-center">
          <div className="text-2xl font-bold">{results.total_tests}</div>
          <div className="text-xs text-muted-foreground">Total</div>
        </div>
        <div className="p-4 rounded-lg bg-green-500/10 text-center">
          <div className="text-2xl font-bold text-green-600">{results.passed}</div>
          <div className="text-xs text-muted-foreground">Passed</div>
        </div>
        <div className="p-4 rounded-lg bg-red-500/10 text-center">
          <div className="text-2xl font-bold text-red-600">{results.failed}</div>
          <div className="text-xs text-muted-foreground">Failed</div>
        </div>
        <div className="p-4 rounded-lg bg-yellow-500/10 text-center">
          <div className="text-2xl font-bold text-yellow-600">{results.skipped}</div>
          <div className="text-xs text-muted-foreground">Skipped</div>
        </div>
      </div>

      {/* Pass Rate Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">{results.suite_name}</span>
          <span className={cn(
            "font-bold",
            passRate >= 100 && "text-green-600",
            passRate >= 80 && passRate < 100 && "text-yellow-600",
            passRate < 80 && "text-red-600"
          )}>
            {passRate.toFixed(1)}%
          </span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-500",
              passRate >= 100 && "bg-green-500",
              passRate >= 80 && passRate < 100 && "bg-yellow-500",
              passRate < 80 && "bg-red-500"
            )}
            style={{ width: `${passRate}%` }}
          />
        </div>
      </div>

      {/* Top Failing Files */}
      {results.top_failing_files.length > 0 && (
        <div className="space-y-2">
          <h5 className="font-medium text-sm text-destructive">Top Failing Files</h5>
          <div className="space-y-1">
            {results.top_failing_files.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-sm p-2 bg-red-500/5 rounded border border-red-500/20"
              >
                <FileText className="w-4 h-4 text-red-500" />
                <span className="font-mono text-xs">{file}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function IterationDetails({ iteration }: IterationDetailsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('goals');

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <h3 className="font-semibold text-lg">Iteration #{iteration.number}</h3>
        {iteration.stop_reason && (
          <span className={cn(
            "text-xs px-2 py-1 rounded-full",
            iteration.stop_reason === 'tests_all_pass'
              ? "bg-green-500/10 text-green-600"
              : "bg-yellow-500/10 text-yellow-600"
          )}>
            {iteration.stop_reason.replace(/_/g, ' ')}
          </span>
        )}
        {iteration.continue_reason && !iteration.stop_reason && (
          <span className="text-xs text-muted-foreground">
            {iteration.continue_reason}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 py-3 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-muted-foreground"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto py-4">
        {activeTab === 'goals' && <GoalsList goals={iteration.goals} />}
        {activeTab === 'tests' && <TestResults iteration={iteration} />}
        {activeTab === 'evaluation' && (
          <div className="markdown-content prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{iteration.evaluation_report || 'No evaluation report yet.'}</ReactMarkdown>
          </div>
        )}
        {activeTab === 'next' && (
          <div className="markdown-content prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{iteration.next_plan || 'No next plan generated yet.'}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
