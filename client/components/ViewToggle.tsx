import React from 'react';
import { Button } from './ui/button';
import { Grid3X3, List, LayoutGrid } from 'lucide-react';
import { cn } from '../lib/utils';

export type ViewMode = 'table' | 'cards';

interface ViewToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
}

export const ViewToggle: React.FC<ViewToggleProps> = ({
  viewMode,
  onViewModeChange,
  className
}) => {
  return (
    <div className={cn("flex rounded-lg border p-1 bg-muted/50", className)}>
      <Button
        variant={viewMode === 'table' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewModeChange('table')}
        className={cn(
          "gap-2 px-3 py-1.5 h-8",
          viewMode === 'table' && "bg-background shadow-sm"
        )}
      >
        <List className="h-4 w-4" />
        <span className="hidden sm:inline">Table</span>
      </Button>
      <Button
        variant={viewMode === 'cards' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewModeChange('cards')}
        className={cn(
          "gap-2 px-3 py-1.5 h-8",
          viewMode === 'cards' && "bg-background shadow-sm"
        )}
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">Cards</span>
      </Button>
    </div>
  );
};

export default ViewToggle;
