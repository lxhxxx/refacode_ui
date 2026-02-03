import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  CheckCircle2, Circle, FileText, ListChecks,
  TestTube2, ClipboardList, ArrowRight
} from 'lucide-react';
import { Iteration, GoalItem } from '../lib/types';
import { cn } from '../lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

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
        <Progress
          value={passRate}
          className={cn(
            "h-3",
            passRate >= 100 && "[&>div]:bg-green-500",
            passRate >= 80 && passRate < 100 && "[&>div]:bg-yellow-500",
            passRate < 80 && "[&>div]:bg-red-500"
          )}
        />
      </div>

      {/* Top Failing Files */}
      {results.top_failing_files.length > 0 && (
        <div className="space-y-2">
          <h5 className="font-medium text-sm text-destructive">Top Failing Files</h5>
          <Accordion type="single" collapsible className="w-full">
            {results.top_failing_files.map((file, idx) => {
              const fileResult = results.file_results.find(f => f.file_path === file);
              const errors = fileResult?.error_messages || ["No error details available"];

              return (
                <AccordionItem key={idx} value={`item-${idx}`} className="border-red-200">
                  <AccordionTrigger className="hover:no-underline py-2">
                    <div className="flex items-center gap-2 text-sm text-left">
                      <FileText className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span className="font-mono text-xs">{file}</span>
                      <Badge variant="outline" className="ml-2 text-[10px] border-red-200 text-red-700 bg-red-50">
                        {fileResult?.failed || 0} failures
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="bg-red-50/50 p-2 rounded text-xs font-mono text-red-800 space-y-1 overflow-x-auto">
                      {errors.map((err, errIdx) => (
                        <div key={errIdx} className="break-all whitespace-pre-wrap">
                          {err}
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      )}
    </div>
  );
}

export function IterationDetails({ iteration }: IterationDetailsProps) {
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-4">
        <h3 className="font-semibold text-lg">Iteration #{iteration.number}</h3>
        {iteration.stop_reason && (
          <Badge variant={iteration.stop_reason === 'tests_all_pass' ? "default" : "secondary"} className={cn(
            iteration.stop_reason === 'tests_all_pass' ? "bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-200" : "bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 border-yellow-200"
          )}>
            {iteration.stop_reason.replace(/_/g, ' ')}
          </Badge>
        )}
        {iteration.continue_reason && !iteration.stop_reason && (
          <span className="text-xs text-muted-foreground">
            {iteration.continue_reason}
          </span>
        )}
      </div>

      <Tabs defaultValue="goals" className="flex-1 flex flex-col mt-0 overflow-hidden">
        <TabsList className="grid w-full grid-cols-4">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <ScrollArea className="flex-1 mt-2 -mr-4 pr-4">
          <TabsContent value="goals" className="m-0 min-h-[300px]">
            <GoalsList goals={iteration.goals} />
          </TabsContent>

          <TabsContent value="tests" className="m-0 min-h-[300px]">
            <TestResults iteration={iteration} />
          </TabsContent>

          <TabsContent value="evaluation" className="m-0 min-h-[300px]">
            <div className="markdown-content prose prose-sm max-w-none p-2">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{iteration.evaluation_report || 'No evaluation report yet.'}</ReactMarkdown>
            </div>
          </TabsContent>

          <TabsContent value="next" className="m-0 min-h-[300px]">
            <div className="markdown-content prose prose-sm max-w-none p-2">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{iteration.next_plan || 'No next plan generated yet.'}</ReactMarkdown>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}
