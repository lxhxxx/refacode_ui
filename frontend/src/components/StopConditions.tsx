import { StopConditions as StopConditionsType, IterationMetrics } from '../lib/types';
import { cn } from '../lib/utils';
import { AlertCircle, CheckCircle2, Target } from 'lucide-react';

interface StopConditionsProps {
  conditions: StopConditionsType;
  currentMetrics?: IterationMetrics;
  totalIterations: number;
  totalTokens: number;
  consecutiveNoImprovement: number;
}

export function StopConditionsDisplay({ 
  conditions, 
  currentMetrics,
  totalIterations,
  totalTokens,
  consecutiveNoImprovement
}: StopConditionsProps) {
  const checks = [
    {
      label: 'Tests Pass Rate',
      target: `≥ ${conditions.target_test_pass_rate}%`,
      current: currentMetrics ? `${currentMetrics.test_pass_rate.toFixed(1)}%` : '-',
      met: currentMetrics ? currentMetrics.test_pass_rate >= conditions.target_test_pass_rate : false,
    },
    {
      label: 'Max Iterations',
      target: `≤ ${conditions.max_iterations}`,
      current: `${totalIterations}`,
      met: totalIterations < conditions.max_iterations,
      warning: totalIterations >= conditions.max_iterations,
    },
    {
      label: 'Token Limit',
      target: `≤ ${conditions.max_tokens.toLocaleString()}`,
      current: totalTokens.toLocaleString(),
      met: totalTokens < conditions.max_tokens,
      warning: totalTokens >= conditions.max_tokens * 0.8,
    },
    {
      label: 'Consecutive No Improvement',
      target: `< ${conditions.max_consecutive_no_improvement}`,
      current: `${consecutiveNoImprovement}`,
      met: consecutiveNoImprovement < conditions.max_consecutive_no_improvement,
      warning: consecutiveNoImprovement >= conditions.max_consecutive_no_improvement - 1,
    },
  ];

  if (conditions.target_coverage) {
    checks.splice(1, 0, {
      label: 'Coverage',
      target: `≥ ${conditions.target_coverage}%`,
      current: currentMetrics?.coverage ? `${currentMetrics.coverage.toFixed(1)}%` : '-',
      met: currentMetrics?.coverage ? currentMetrics.coverage >= conditions.target_coverage : false,
    });
  }

  return (
    <div className="p-4 bg-card rounded-lg border">
      <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
        <Target className="w-4 h-4" />
        Stop Conditions
      </h4>
      <div className="space-y-2">
        {checks.map((check, idx) => (
          <div 
            key={idx}
            className={cn(
              "flex items-center justify-between text-sm p-2 rounded",
              check.met && "bg-green-500/5",
              check.warning && !check.met && "bg-yellow-500/5"
            )}
          >
            <div className="flex items-center gap-2">
              {check.met ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : check.warning ? (
                <AlertCircle className="w-4 h-4 text-yellow-500" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
              )}
              <span>{check.label}</span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-muted-foreground">{check.target}</span>
              <span className={cn(
                "font-medium",
                check.met && "text-green-600",
                check.warning && !check.met && "text-yellow-600"
              )}>
                {check.current}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
