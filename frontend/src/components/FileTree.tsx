import { useState } from 'react';
import { ChevronRight, ChevronDown, Folder, File, FolderOpen } from 'lucide-react';
import { FileNode } from '../lib/types';
import { cn } from '../lib/utils';
import { ScrollArea } from "@/components/ui/scroll-area";

interface FileTreeProps {
  node: FileNode;
  level?: number;
}

const languageIcons: Record<string, string> = {
  'Python': '🐍',
  'JavaScript': '📜',
  'TypeScript': '💙',
  'TypeScript React': '⚛️',
  'JavaScript React': '⚛️',
  'Java': '☕',
  'Go': '🐹',
  'Rust': '🦀',
  'Ruby': '💎',
  'JSON': '📋',
  'YAML': '📝',
  'Markdown': '📄',
  'HTML': '🌐',
  'CSS': '🎨',
};

export function FileTreeItem({ node, level = 0 }: FileTreeProps) {
  const [expanded, setExpanded] = useState(level < 2);
  const isDir = node.type === 'directory';
  const hasChildren = isDir && node.children && node.children.length > 0;

  const icon = node.language ? languageIcons[node.language] || '📄' : null;

  return (
    <div className="file-tree">
      <div
        className={cn(
          "file-tree-item flex items-center gap-1 cursor-pointer select-none",
          "text-foreground/80 hover:text-foreground"
        )}
        style={{ paddingLeft: `${level * 16}px` }}
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        {isDir ? (
          <>
            {hasChildren ? (
              expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
            ) : (
              <span className="w-4" />
            )}
            {expanded ? (
              <FolderOpen className="w-4 h-4 text-yellow-500" />
            ) : (
              <Folder className="w-4 h-4 text-yellow-500" />
            )}
          </>
        ) : (
          <>
            <span className="w-4" />
            {icon ? <span className="text-sm">{icon}</span> : <File className="w-4 h-4 text-muted-foreground" />}
          </>
        )}
        <span className={cn("ml-1", isDir && "font-medium")}>{node.name}</span>
        {node.size && (
          <span className="ml-auto text-xs text-muted-foreground">
            {node.size > 1024 ? `${(node.size / 1024).toFixed(1)}KB` : `${node.size}B`}
          </span>
        )}
      </div>
      {expanded && hasChildren && (
        <div>
          {node.children!.map((child, idx) => (
            <FileTreeItem key={`${child.path}-${idx}`} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({ tree }: { tree: FileNode }) {
  return (
    <ScrollArea className="h-[500px] w-full rounded-lg border bg-card p-4">
      <FileTreeItem node={tree} />
    </ScrollArea>
  );
}
