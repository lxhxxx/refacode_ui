import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface Phase {
  id: string;
  label: string;
  status: 'pending' | 'in_progress' | 'complete';
}

interface PhaseProgressProps {
  phases: Phase[];
  currentPhase: string;
}

const defaultPhases: Phase[] = [
  { id: 'analyze', label: 'Analyze', status: 'pending' },
  { id: 'plan', label: 'Plan', status: 'pending' },
  { id: 'refactor', label: 'Refactor', status: 'pending' },
  { id: 'test', label: 'Test', status: 'pending' },
  { id: 'evaluate', label: 'Evaluate', status: 'pending' },
  { id: 'next', label: 'Next', status: 'pending' },
];

export function PhaseProgress({ phases = defaultPhases, currentPhase }: PhaseProgressProps) {
  const updatedPhases = phases.map(p => ({
    ...p,
    status: p.id === currentPhase ? 'in_progress' as const : 
            phases.findIndex(x => x.id === p.id) < phases.findIndex(x => x.id === currentPhase) ? 'complete' as const : 
            'pending' as const
  }));

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2">
      {updatedPhases.map((phase, idx) => (
        <div key={phase.id} className="flex items-center">
          <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm whitespace-nowrap",
            phase.status === 'in_progress' && "bg-primary/10 border-primary text-primary font-medium",
            phase.status === 'complete' && "bg-green-500/10 border-green-500/30 text-green-600",
            phase.status === 'pending' && "bg-muted/30 text-muted-foreground"
          )}>
            {phase.status === 'complete' && <CheckCircle2 className="w-4 h-4" />}
            {phase.status === 'in_progress' && <Loader2 className="w-4 h-4 animate-spin" />}
            {phase.status === 'pending' && <Circle className="w-4 h-4" />}
            {phase.label}
          </div>
          {idx < updatedPhases.length - 1 && (
            <div className={cn(
              "w-6 h-0.5 mx-1",
              phase.status === 'complete' ? "bg-green-500" : "bg-border"
            )} />
          )}
        </div>
      ))}
    </div>
  );
}
