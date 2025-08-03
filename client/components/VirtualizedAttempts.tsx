import React, { memo, useMemo, useCallback, useState } from 'react';
import { VariableSizeList as List } from 'react-window';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ChevronUp, ChevronDown, User } from 'lucide-react';

interface AttemptItemProps {
  attempt: any;
  index: number;
  style: React.CSSProperties;
  isExpanded: boolean;
  onToggleExpanded: (id: string) => void;
}

const AttemptItem = memo(({ attempt, index, style, isExpanded, onToggleExpanded }: AttemptItemProps) => (
  <div style={style}>
    <div className="border rounded-lg p-4 mx-2 my-1">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleExpanded(attempt.id)}
            className="p-1 h-8 w-8"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
          <h4 className="font-medium text-lg">Attempt #{index + 1}</h4>
          <Badge
            className={
              attempt.success
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }
          >
            {attempt.success ? "Successful" : attempt.serve_type}
          </Badge>
          {attempt.mobile_app_attempt && (
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              Mobile App
            </Badge>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">
            {attempt.served_at
              ? new Date(attempt.served_at).toLocaleDateString() +
                " at " +
                new Date(attempt.served_at).toLocaleTimeString()
              : "No date"}
          </p>
          <div className="flex items-center text-sm text-slate-600">
            <User className="h-4 w-4 mr-1" />
            {attempt.process_server
              ? `${attempt.process_server.first_name} ${attempt.process_server.last_name}`
              : attempt.server_name || "Unknown Server"}
          </div>
        </div>
      </div>

      {/* Compact view - expandable content would be loaded on demand */}
      {isExpanded && (
        <div className="space-y-4 border-t pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Serve Type</label>
              <p className="text-sm text-slate-900">{attempt.serve_type}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Service Status</label>
              <p className="text-sm text-slate-900">{attempt.service_status}</p>
            </div>
          </div>
          {attempt.description && (
            <div>
              <label className="text-sm font-medium text-slate-700">Attempt Details</label>
              <p className="text-sm text-slate-900 mt-1 p-3 bg-slate-50 rounded-md">
                {attempt.description}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  </div>
));
AttemptItem.displayName = 'AttemptItem';

interface VirtualizedAttemptsProps {
  attempts: any[];
  expandedAttempts: Set<string>;
  onToggleExpanded: (id: string) => void;
}

const VirtualizedAttempts = memo(({ attempts, expandedAttempts, onToggleExpanded }: VirtualizedAttemptsProps) => {
  // Safety check for attempts
  const safeAttempts = useMemo(() => Array.isArray(attempts) ? attempts : [], [attempts]);

  // Dynamic item height based on expanded state
  const getItemSize = useCallback((index: number) => {
    if (index >= safeAttempts.length) return 120;
    const attempt = safeAttempts[index];
    if (!attempt) return 120;
    const isExpanded = expandedAttempts.has(attempt.id);
    return isExpanded ? 300 : 120; // Collapsed: 120px, Expanded: 300px
  }, [safeAttempts, expandedAttempts]);

  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const attempt = safeAttempts[index];
    if (!attempt) return <div style={style} />;

    const isExpanded = expandedAttempts.has(attempt.id);

    return (
      <AttemptItem
        attempt={attempt}
        index={index}
        style={style}
        isExpanded={isExpanded}
        onToggleExpanded={onToggleExpanded}
      />
    );
  }, [safeAttempts, expandedAttempts, onToggleExpanded]);

  if (!attempts || attempts.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-slate-400 mb-2">
          <svg className="h-12 w-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-slate-900 mb-1">No service attempts yet</h3>
        <p className="text-slate-500">Service attempts will appear here once the process server begins work on this job.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-[600px]"> {/* Fixed height for virtualization */}
      <List
        height={600}
        itemCount={attempts.length}
        itemSize={getItemSize}
        overscanCount={5}
        width="100%"
      >
        {Row}
      </List>
    </div>
  );
});

VirtualizedAttempts.displayName = 'VirtualizedAttempts';

export default VirtualizedAttempts;
