import { useEffect, useState, useRef } from 'react';

// Shared paginated-list pattern. A filter change fetches page 1 exactly once;
// only an explicit page change fetches again (no duplicate requests).
export function usePagedList(fetchFn, filters = {}) {
  const filtersKey = JSON.stringify(filters);
  const [cursor, setCursor] = useState({filtersKey, page:1});
  const page = cursor.filtersKey === filtersKey ? cursor.page : 1;
  const setPage = nextPage => setCursor({filtersKey, page:nextPage});
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;
  useEffect(() => {
    let cancelled = false;
    if (cursor.filtersKey !== filtersKey) setCursor({filtersKey,page:1});
    fetchRef.current({ ...filtersRef.current, page })
      .then(data => { if (!cancelled) { setList(data); setError(''); } })
      .catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [filtersKey, page]);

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

// Time-of-day greeting in Filipino, used on the home screens.
export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return 'Magandang umaga';
  if (hour < 14) return 'Magandang tanghali';
  if (hour < 18) return 'Magandang hapon';
  return 'Magandang gabi';
}
