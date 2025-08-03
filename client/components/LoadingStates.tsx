import React, { memo } from 'react';
import { Loader2 } from 'lucide-react';

// Basic skeleton building blocks
const SkeletonBox = memo(({ className = '', ...props }: { className?: string; [key: string]: any }) => (
  <div
    className={`animate-pulse bg-slate-200 rounded ${className}`}
    {...props}
  />
));
SkeletonBox.displayName = 'SkeletonBox';

const SkeletonText = memo(({ width = 'w-full', height = 'h-4', className = '' }: {
  width?: string;
  height?: string;
  className?: string;
}) => (
  <SkeletonBox className={`${width} ${height} ${className}`} />
));
SkeletonText.displayName = 'SkeletonText';

// Job Details Loading Skeletons
export const JobDetailsSkeleton = memo(() => (
  <div className="space-y-6 animate-pulse">
    {/* Header Skeleton */}
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <SkeletonBox className="w-24 h-8" />
        <div>
          <SkeletonText width="w-48" height="h-8" className="mb-2" />
          <SkeletonText width="w-32" height="h-4" />
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <SkeletonBox className="w-20 h-6 rounded-full" />
        <SkeletonBox className="w-24 h-8" />
      </div>
    </div>

    {/* Job Info Card Skeleton */}
    <div className="border rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <SkeletonText width="w-48" height="h-6" className="mb-2" />
          <SkeletonText width="w-32" height="h-4" />
        </div>
        <div className="text-right">
          <SkeletonText width="w-24" height="h-8" className="mb-1" />
          <SkeletonText width="w-20" height="h-4" />
        </div>
      </div>

      {/* Tabs Skeleton */}
      <div className="space-y-6">
        <div className="flex space-x-4 border-b">
          <SkeletonBox className="w-24 h-8 mb-2" />
          <SkeletonBox className="w-32 h-8 mb-2" />
          <SkeletonBox className="w-28 h-8 mb-2" />
        </div>

        {/* Tab Content */}
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <SkeletonText width="w-24" height="h-4" />
              <SkeletonText width="w-full" height="h-5" />
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Tabs Area Skeleton */}
    <div className="space-y-6">
      <div className="flex space-x-4 border-b">
        <SkeletonBox className="w-20 h-8 mb-2" />
        <SkeletonBox className="w-24 h-8 mb-2" />
        <SkeletonBox className="w-20 h-8 mb-2" />
        <SkeletonBox className="w-20 h-8 mb-2" />
      </div>

      {/* Content Area */}
      <div className="border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <SkeletonText width="w-32" height="h-6" className="mb-2" />
            <SkeletonText width="w-48" height="h-4" />
          </div>
          <SkeletonBox className="w-24 h-8" />
        </div>
        
        {/* List Items */}
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <SkeletonBox className="w-8 h-8" />
                  <div>
                    <SkeletonText width="w-32" height="h-5" className="mb-1" />
                    <SkeletonText width="w-24" height="h-4" />
                  </div>
                </div>
                <SkeletonText width="w-20" height="h-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
));
JobDetailsSkeleton.displayName = 'JobDetailsSkeleton';

// Attempt List Skeleton
export const AttemptListSkeleton = memo(({ count = 3 }: { count?: number }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="border rounded-lg p-4 animate-pulse">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <SkeletonBox className="w-8 h-8" />
            <SkeletonText width="w-24" height="h-6" />
            <SkeletonBox className="w-20 h-6 rounded-full" />
          </div>
          <div className="text-right space-y-1">
            <SkeletonText width="w-32" height="h-4" />
            <SkeletonText width="w-28" height="h-4" />
          </div>
        </div>
      </div>
    ))}
  </div>
));
AttemptListSkeleton.displayName = 'AttemptListSkeleton';

// Document List Skeleton
export const DocumentListSkeleton = memo(({ count = 5 }: { count?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="flex items-center justify-between p-4 border rounded-lg animate-pulse">
        <div className="flex items-center space-x-3">
          <SkeletonBox className="w-8 h-8" />
          <div>
            <SkeletonText width="w-48" height="h-5" className="mb-1" />
            <SkeletonText width="w-32" height="h-4" />
          </div>
        </div>
        <div className="flex space-x-2">
          <SkeletonBox className="w-8 h-8" />
          <SkeletonBox className="w-8 h-8" />
        </div>
      </div>
    ))}
  </div>
));
DocumentListSkeleton.displayName = 'DocumentListSkeleton';

// Spinning Loader
export const Spinner = memo(({ 
  size = 'default', 
  className = '',
  text = ''
}: {
  size?: 'sm' | 'default' | 'lg';
  className?: string;
  text?: string;
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    default: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="flex items-center space-x-2">
        <Loader2 className={`animate-spin ${sizeClasses[size]}`} />
        {text && <span className="text-sm text-slate-600">{text}</span>}
      </div>
    </div>
  );
});
Spinner.displayName = 'Spinner';

// Loading Overlay
export const LoadingOverlay = memo(({ 
  isLoading, 
  text = 'Loading...', 
  className = '',
  children 
}: {
  isLoading: boolean;
  text?: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={`relative ${className}`}>
    {children}
    {isLoading && (
      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 shadow-lg border">
          <Spinner text={text} />
        </div>
      </div>
    )}
  </div>
));
LoadingOverlay.displayName = 'LoadingOverlay';

// Page Loading (for route transitions)
export const PageLoading = memo(({ text = 'Loading page...' }: { text?: string }) => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <Spinner size="lg" className="mb-4" />
      <p className="text-slate-600">{text}</p>
    </div>
  </div>
));
PageLoading.displayName = 'PageLoading';

// Compact loader for inline use
export const InlineLoader = memo(({ className = '' }: { className?: string }) => (
  <Spinner size="sm" className={`inline-flex ${className}`} />
));
InlineLoader.displayName = 'InlineLoader';

// Progress bar component
export const ProgressBar = memo(({ 
  progress, 
  className = '',
  showPercentage = true,
  text = ''
}: {
  progress: number; // 0-100
  className?: string;
  showPercentage?: boolean;
  text?: string;
}) => (
  <div className={`w-full ${className}`}>
    {(showPercentage || text) && (
      <div className="flex justify-between text-sm text-slate-600 mb-2">
        <span>{text}</span>
        {showPercentage && <span>{Math.round(progress)}%</span>}
      </div>
    )}
    <div className="w-full bg-slate-200 rounded-full h-2">
      <div
        className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  </div>
));
ProgressBar.displayName = 'ProgressBar';

export default {
  JobDetailsSkeleton,
  AttemptListSkeleton,
  DocumentListSkeleton,
  Spinner,
  LoadingOverlay,
  PageLoading,
  InlineLoader,
  ProgressBar,
  SkeletonBox,
  SkeletonText,
};
