import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { localDateString } from '../utils.js';

const DEFAULT_FILTERS = { q: '', status: '', sort: 'newest', page: 1 };

export default function useApplications() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce the search box so we don't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q), 300);
    return () => clearTimeout(t);
  }, [filters.q]);

    const loadStats = useCallback(() => {
    api.stats({ today: localDateString() }).then(({ data }) => setStats(data)).catch(() => {});
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listApplications({
        q: debouncedQ,
        status: filters.status,
        sort: filters.sort,
        page: filters.page,
        limit: 8,
      });
      setItems(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, filters.status, filters.sort, filters.page]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const refresh = () => { loadList(); loadStats(); };
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return {
    filters,
    setFilters,
    resetFilters,
    items,
    pagination,
    stats,
    loading,
    error,
    setError,
    refresh,
  };
}
