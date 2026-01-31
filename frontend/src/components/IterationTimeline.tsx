import { CheckCircle2, Circle, Clock, PlayCircle, StopCircle } from 'lucide-react';
import { Iteration } from '../lib/types';
import { cn } from '../lib/utils';

interface IterationTimelineProps {
  iterations: Iteration[];
  currentIteration: number | null;
  selectedIteration: number | null;
  onSelect: (num: number) => void;
}

export function IterationTimeline({ 
  iterations, 
  currentIteration, 
  selectedIteration,
  onSelect 
}: IterationTimelineProps) {
  return (
    <div className="space-y-1">
      <h3 className="font-semibold text-sm mb-3 text-muted-foreground uppercase tracking-wide">
        Iterations
      </h3>
      <div className="space-y-2">
        {iterations.map((iter) => {
          const isActive = iter.number === currentIteration;
          const isSelected = iter.number === selectedIteration;
          const isComplete = iter.phase === 'completed';
          const hasStopped = !!iter.stop_reason;

          return (
            <button
              key={iter.id}
              onClick={() => onSelect(iter.number)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left",
                isSelected && "border-primary bg-primary/5 ring-1 ring-primary/20",
                !isSelected && "hover:bg-muted/50",
                isActive && !isSelected && "border-primary/50 animate-pulse-soft"
              )}
            >
              <div className="flex-shrink-0">
                {hasStopped ? (
                  <StopCircle className={cn(
                    "w-5 h-5",
                    iter.stop_reason === 'tests_all_pass' ? "text-green-500" : "text-yellow-500"
                  )} />
                ) : isComplete ? (
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                ) : isActive ? (
                  <PlayCircle className="w-5 h-5 text-primary animate-pulse" />
                ) : (
                  <Circle className="w-5 h-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">Iteration #{iter.number}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {isComplete || hasStopped ? (
                    <span>
                      {iter.test_results?.pass_rate.toFixed(1)}% pass rate
                    </span>
                  ) : (
                    <span className="capitalize">{iter.phase.replace('_', ' ')}</span>
                  )}
                </div>
              </div>
              {iter.test_results && (
                <div className={cn(
                  "text-xs font-medium px-2 py-0.5 rounded-full",
                  iter.test_results.pass_rate >= 100 && "bg-green-500/10 text-green-600",
                  iter.test_results.pass_rate >= 80 && iter.test_results.pass_rate < 100 && "bg-yellow-500/10 text-yellow-600",
                  iter.test_results.pass_rate < 80 && "bg-red-500/10 text-red-600"
                )}>
                  {iter.test_results.passed}/{iter.test_results.total_tests}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
