import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface GuidelinesProps {
  title: string;
  children: React.ReactNode;
}

export function Guidelines({ title, children }: GuidelinesProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
        title={title}
      >
        <HelpCircle className="w-5 h-5" />
      </button>
      
      {open && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setOpen(false)} 
          />
          <div className={cn(
            "absolute right-0 top-full mt-2 z-50",
            "w-80 p-4 bg-card border rounded-lg shadow-lg",
            "animate-in fade-in-0 zoom-in-95"
          )}>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-sm">{title}</h4>
              <button 
                onClick={() => setOpen(false)}
                className="p-1 rounded hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-muted-foreground space-y-2">
              {children}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function InitPromptGuidelines() {
  return (
    <Guidelines title="Init Prompt Guidelines">
      <p className="font-medium text-foreground">Recommended structure (optional):</p>
      <ul className="list-disc pl-4 space-y-1 mt-2">
        <li><strong>Source scope</strong>: which folder or modules to refactor</li>
        <li><strong>Target output</strong>: language/framework and destination path</li>
        <li><strong>Artifacts</strong>: specs, reports, documentation to generate</li>
        <li><strong>Validation</strong>: tests, build, or runtime checks</li>
        <li><strong>Workflow constraints</strong>: version control, coding standards, update rules</li>
      </ul>
    </Guidelines>
  );
}

export function StartPromptGuidelines() {
  return (
    <Guidelines title="Start Prompt Guidelines">
      <ul className="list-disc pl-4 space-y-1.5">
        <li>Focus on what to <strong>adjust</strong>, not redefining the project scope.</li>
        <li>Point out <strong>priorities, risks, or constraints</strong> discovered after the first analysis.</li>
        <li>Add <strong>methodology preferences</strong> (e.g. TDD, SDD) or validation emphasis.</li>
        <li>Mention <strong>special cases or warnings</strong> the refactoring should pay attention to.</li>
      </ul>
    </Guidelines>
  );
}
