import { useState, useEffect, useCallback, useRef } from 'react';

export function useApiQuery(fetcher, initialData = null, deps = []) {
  const [state, setState] = useState({
    data: initialData,
    loading: true,
    error: null,
  });

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const [reloadToken, setReloadToken] = useState(0);

  const refetch = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadToken((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve()
      .then(() => fetcherRef.current(controller.signal))
      .then((res) => {
        if (controller.signal.aborted) return;
        setState({
          data: res?.data !== undefined ? res.data : initialData,
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setState({
          data: initialData,
          loading: false,
          error: err?.message || 'Unable to load data.',
        });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken, ...deps]);

  return {
    ...state,
    setData: (updater) =>
      setState((prev) => ({
        ...prev,
        data: typeof updater === 'function' ? updater(prev.data) : updater,
      })),
    refetch,
  };
}
