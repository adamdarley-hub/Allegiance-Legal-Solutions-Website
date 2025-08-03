import { useState, useCallback, useMemo } from 'react';

interface PaginationConfig {
  initialPage?: number;
  pageSize?: number;
  totalItems?: number;
}

interface PaginationState {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  offset: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface PaginationActions {
  setPage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  setPageSize: (size: number) => void;
  setTotalItems: (total: number) => void;
  reset: () => void;
}

export const usePagination = ({
  initialPage = 1,
  pageSize: initialPageSize = 50,
  totalItems: initialTotalItems = 0
}: PaginationConfig = {}): [PaginationState, PaginationActions] => {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [totalItems, setTotalItems] = useState(initialTotalItems);

  const state = useMemo((): PaginationState => {
    const totalPages = Math.ceil(totalItems / pageSize) || 1;
    const offset = (currentPage - 1) * pageSize;
    
    return {
      currentPage,
      pageSize,
      totalItems,
      totalPages,
      offset,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    };
  }, [currentPage, pageSize, totalItems]);

  const setPage = useCallback((page: number) => {
    const totalPages = Math.ceil(totalItems / pageSize) || 1;
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalItems, pageSize]);

  const nextPage = useCallback(() => {
    if (state.hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  }, [state.hasNextPage]);

  const prevPage = useCallback(() => {
    if (state.hasPrevPage) {
      setCurrentPage(prev => prev - 1);
    }
  }, [state.hasPrevPage]);

  const updatePageSize = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1); // Reset to first page when changing page size
  }, []);

  const updateTotalItems = useCallback((total: number) => {
    setTotalItems(total);
  }, []);

  const reset = useCallback(() => {
    setCurrentPage(initialPage);
    setPageSize(initialPageSize);
    setTotalItems(initialTotalItems);
  }, [initialPage, initialPageSize, initialTotalItems]);

  const actions: PaginationActions = {
    setPage,
    nextPage,
    prevPage,
    setPageSize: updatePageSize,
    setTotalItems: updateTotalItems,
    reset,
  };

  return [state, actions];
};

// Hook for infinite loading with pagination
export const useInfiniteLoad = (fetchData: (page: number, pageSize: number) => Promise<any[]>) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    try {
      const newData = await fetchData(page, pageSize);
      
      if (newData.length === 0 || newData.length < pageSize) {
        setHasMore(false);
      }
      
      setData(prev => [...prev, ...newData]);
      setPage(prev => prev + 1);
    } catch (error) {
      console.error('Failed to load more data:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchData, loading, hasMore, page, pageSize]);

  const reset = useCallback(() => {
    setData([]);
    setPage(1);
    setHasMore(true);
    setLoading(false);
  }, []);

  return {
    data,
    loading,
    hasMore,
    loadMore,
    reset,
  };
};
