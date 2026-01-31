import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import { AnalysisStep } from '../lib/types';
import { cn } from '../lib/utils';

interface AnalysisProgressProps {
  steps: AnalysisStep[];
}

const stepIcons = {
  pending: <Circle className="w-5 h-5 text-muted-foreground" />,
  in_progress: <Loader2 className="w-5 h-5 text-primary animate-spin" />,
  complete: <CheckCircle2 className="w-5 h-5 text-green-500" />,
  error: <XCircle className="w-5 h-5 text-destructive" />,
};

export function AnalysisProgress({ steps }: AnalysisProgressProps) {
  return (
    <div className="space-y-3">
      {steps.map((step) => (
        <div 
          key={step.id}
          className={cn(
            "flex items-center gap-3 p-3 rounded-lg border",
            step.status === 'in_progress' && "bg-primary/5 border-primary/20",
            step.status === 'complete' && "bg-green-500/5 border-green-500/20",
            step.status === 'error' && "bg-destructive/5 border-destructive/20",
            step.status === 'pending' && "bg-muted/30"
          )}
        >
          {stepIcons[step.status]}
          <div className="flex-1">
            <div className="font-medium text-sm">{step.label}</div>
            {step.message && (
              <div className="text-xs text-muted-foreground mt-0.5">
                {step.message}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
