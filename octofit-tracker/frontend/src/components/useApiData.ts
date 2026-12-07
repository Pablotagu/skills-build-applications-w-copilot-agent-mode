import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type ApiDataState<T> = {
  data: T | undefined;
  error: string | undefined;
  loading: boolean;
};

export function useApiData<T>(path: string, resource: string): ApiDataState<T> {
  const [state, setState] = useState<ApiDataState<T>>({ data: undefined, error: undefined, loading: true });

  useEffect(() => {
    let active = true;
    setState({ data: undefined, error: undefined, loading: true });
    getJson<T>(path).then((data) => {
      if (active) setState({ data, error: undefined, loading: false });
    }).catch((error: unknown) => {
      if (!active) return;
      const message = error instanceof Error ? error.message : 'Unknown error';
      setState({ data: undefined, error: `Unable to load ${resource}: ${message}`, loading: false });
    });

    return () => { active = false; };
  }, [path, resource]);

  return state;
}
