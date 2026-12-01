import { useEffect, useState, useRef } from 'react';

// Shared paginated-list pattern. A filter change fetches page 1 exactly once;
// only an explicit page change fetches again (no duplicate requests).
export function usePagedList(fetchFn, filters = {}) {
  const [page, setPage] = useState(1);
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const filtersKey = JSON.stringify(filters);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    fetchFn({ ...filtersRef.current, page: 1 })
      .then((d) => { if (!cancelled) { setList(d); setError(''); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  useEffect(() => {
    if (page === 1) return;
    let cancelled = false;
    fetchFn({ ...filtersRef.current, page })
      .then((d) => { if (!cancelled) { setList(d); setError(''); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const reload = () => fetchFn({ ...filtersRef.current, page }).then((d) => { setList(d); setError(''); }).catch((e) => setError(e.message));
  return { list, page, setPage, error, setError, reload };
}

// Debounce a fast-changing value (search boxes).
export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export const peso = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtDate = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
