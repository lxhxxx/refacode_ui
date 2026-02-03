import { HelpCircle } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

interface GuidelinesProps {
  title: string;
  children: React.ReactNode;
}

export function Guidelines({ title, children }: GuidelinesProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <HelpCircle className="w-5 h-5" />
          <span className="sr-only">View guidelines</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-2">
          <h4 className="font-semibold text-sm leading-none mb-3">{title}</h4>
          <div className="text-sm text-muted-foreground space-y-2">
            {children}
          </div>
        </div>
      </PopoverContent>
    </Popover>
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
