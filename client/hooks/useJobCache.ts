import { useState, useCallback, useRef, useMemo } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface CacheConfig {
  ttl?: number; // Time to live in milliseconds
  maxSize?: number; // Maximum number of entries
}

class LRUCache<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private maxSize: number;
  private ttl: number;

  constructor(config: CacheConfig = {}) {
    this.maxSize = config.maxSize || 100;
    this.ttl = config.ttl || 5 * 60 * 1000; // 5 minutes default
  }

  get(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) return null;
    
    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    // Move to end (most recently used)
    this.cache.delete(key);
    this.cache.set(key, entry);
    
    return entry.data;
  }

  set(key: string, data: T): void {
    const now = Date.now();
    const entry: CacheEntry<T> = {
      data,
      timestamp: now,
      expiresAt: now + this.ttl,
    };

    // Remove oldest if at max size
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, entry);
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern);
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}

// Global cache instances
const jobCache = new LRUCache<any>({ ttl: 5 * 60 * 1000, maxSize: 500 }); // 5 min TTL, 500 jobs
const jobDetailsCache = new LRUCache<any>({ ttl: 10 * 60 * 1000, maxSize: 200 }); // 10 min TTL, 200 job details
const attemptCache = new LRUCache<any[]>({ ttl: 2 * 60 * 1000, maxSize: 100 }); // 2 min TTL for attempts

export const useJobCache = () => {
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const getCachedJob = useCallback((jobId: string) => {
    return jobCache.get(`job:${jobId}`);
  }, []);

  const setCachedJob = useCallback((jobId: string, job: any) => {
    jobCache.set(`job:${jobId}`, job);
  }, []);

  const getCachedJobDetails = useCallback((jobId: string) => {
    return jobDetailsCache.get(`jobDetails:${jobId}`);
  }, []);

  const setCachedJobDetails = useCallback((jobId: string, jobDetails: any) => {
    jobDetailsCache.set(`jobDetails:${jobId}`, jobDetails);
  }, []);

  const getCachedAttempts = useCallback((jobId: string) => {
    return attemptCache.get(`attempts:${jobId}`);
  }, []);

  const setCachedAttempts = useCallback((jobId: string, attempts: any[]) => {
    attemptCache.set(`attempts:${jobId}`, attempts);
  }, []);

  const fetchJobWithCache = useCallback(async (jobId: string, forceRefresh = false) => {
    // Check cache first
    if (!forceRefresh) {
      const cached = getCachedJob(jobId);
      if (cached) {
        return { data: cached, fromCache: true };
      }
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setLoading(true);

    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.job) {
        setCachedJob(jobId, result.job);
        return { data: result.job, fromCache: false };
      }

      throw new Error(result.error || 'Failed to fetch job');
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Request cancelled');
      }
      throw error;
    } finally {
      setLoading(false);
    }
  }, [getCachedJob, setCachedJob]);

  const fetchJobDetailsWithCache = useCallback(async (jobId: string, forceRefresh = false) => {
    // Check cache first
    if (!forceRefresh) {
      const cached = getCachedJobDetails(jobId);
      if (cached) {
        return { data: cached, fromCache: true };
      }
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setLoading(true);

    try {
      const response = await fetch(`/api/servemanager/jobs/${jobId}`, {
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.job) {
        setCachedJobDetails(jobId, result.job);
        return { data: result.job, fromCache: false };
      }

      throw new Error(result.error || 'Failed to fetch job details');
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Request cancelled');
      }
      throw error;
    } finally {
      setLoading(false);
    }
  }, [getCachedJobDetails, setCachedJobDetails]);

  const invalidateJobCache = useCallback((jobId: string) => {
    jobCache.invalidate(`job:${jobId}`);
    jobDetailsCache.invalidate(`jobDetails:${jobId}`);
    attemptCache.invalidate(`attempts:${jobId}`);
  }, []);

  const invalidateAllJobCaches = useCallback(() => {
    jobCache.clear();
    jobDetailsCache.clear();
    attemptCache.clear();
  }, []);

  const preloadJob = useCallback(async (jobId: string) => {
    // Only preload if not in cache
    if (!getCachedJob(jobId)) {
      try {
        await fetchJobWithCache(jobId);
      } catch (error) {
        // Silently fail for preloading
        console.warn('Failed to preload job:', jobId);
      }
    }
  }, [getCachedJob, fetchJobWithCache]);

  const batchPreloadJobs = useCallback(async (jobIds: string[], maxConcurrent = 3) => {
    const chunks = [];
    for (let i = 0; i < jobIds.length; i += maxConcurrent) {
      chunks.push(jobIds.slice(i, i + maxConcurrent));
    }

    for (const chunk of chunks) {
      await Promise.allSettled(
        chunk.map(jobId => preloadJob(jobId))
      );
    }
  }, [preloadJob]);

  const cacheStats = useMemo(() => ({
    jobCacheSize: jobCache.size(),
    jobDetailsCacheSize: jobDetailsCache.size(),
    attemptCacheSize: attemptCache.size(),
  }), []);

  // Cleanup expired entries periodically
  const cleanup = useCallback(() => {
    jobCache.cleanup();
    jobDetailsCache.cleanup();
    attemptCache.cleanup();
  }, []);

  return {
    loading,
    fetchJobWithCache,
    fetchJobDetailsWithCache,
    getCachedJob,
    setCachedJob,
    getCachedJobDetails,
    setCachedJobDetails,
    getCachedAttempts,
    setCachedAttempts,
    invalidateJobCache,
    invalidateAllJobCaches,
    preloadJob,
    batchPreloadJobs,
    cleanup,
    cacheStats,
  };
};

export { jobCache, jobDetailsCache, attemptCache };
