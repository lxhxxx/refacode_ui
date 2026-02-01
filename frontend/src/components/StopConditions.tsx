import { StopConditions as StopConditionsType, IterationMetrics } from '../lib/types';
import { cn } from '../lib/utils';
import { AlertCircle, CheckCircle2, Target, Circle } from 'lucide-react';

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
      target: `Target: ${conditions.target_test_pass_rate}%`,
      current: currentMetrics ? `${currentMetrics.test_pass_rate.toFixed(1)}%` : '0%',
      // Triggered if we reached the target (Good stop)
      triggered: currentMetrics ? currentMetrics.test_pass_rate >= conditions.target_test_pass_rate : false,
      isSuccess: true, // This is a "Success" trigger
    },
    {
      label: 'Max Iterations',
      target: `Limit: ${conditions.max_iterations}`,
      current: `${totalIterations}`,
      // Triggered if we hit the limit (Limit stop)
      triggered: totalIterations >= conditions.max_iterations,
      isSuccess: false,
    },
    {
      label: 'Token Limit',
      target: `Limit: ${conditions.max_tokens.toLocaleString()}`,
      current: totalTokens.toLocaleString(),
      // Triggered if we hit the limit
      triggered: totalTokens >= conditions.max_tokens,
      isSuccess: false,
    },
    {
      label: 'Consecutive No Improvement',
      target: `Limit: ${conditions.max_consecutive_no_improvement}`,
      current: `${consecutiveNoImprovement}`,
      // Triggered if we hit the limit
      triggered: consecutiveNoImprovement >= conditions.max_consecutive_no_improvement,
      isSuccess: false,
    },
  ];

  if (conditions.target_coverage) {
    checks.splice(1, 0, {
      label: 'Coverage',
      target: `Target: ${conditions.target_coverage}%`,
      current: currentMetrics?.coverage ? `${currentMetrics.coverage.toFixed(1)}%` : '-',
      triggered: currentMetrics?.coverage ? currentMetrics.coverage >= conditions.target_coverage : false,
      isSuccess: true,
    });
  }

  return (
    <div className="p-4 bg-card rounded-lg border border-border">
      <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
        <Target className="w-4 h-4" />
        Stop Conditions
      </h4>
      <div className="space-y-2">
        {checks.map((check, idx) => (
          <div
            key={idx}
            className={cn(
              "flex items-center justify-between text-sm p-2 rounded transition-colors",
              check.triggered
                ? check.isSuccess
                  ? "bg-green-500/10 border border-green-500/20"
                  : "bg-red-500/10 border border-red-500/20"
                : "bg-muted/30 border border-transparent"
            )}
          >
            <div className="flex items-center gap-2">
              {check.triggered ? (
                check.isSuccess ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600" />
                )
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground/50" />
              )}
              <span className={cn(
                check.triggered && "font-medium",
                check.triggered ? (check.isSuccess ? "text-green-700" : "text-red-700") : "text-foreground"
              )}>
                {check.label}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-muted-foreground">{check.target}</span>
              <span className={cn(
                "font-mono font-medium",
                check.triggered
                  ? (check.isSuccess ? "text-green-700" : "text-red-700")
                  : "text-muted-foreground"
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
