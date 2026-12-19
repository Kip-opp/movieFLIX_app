import { useEffect, useReducer } from 'react';
import { getJson } from '../lib/apiClient.js';

const initialState = { data: [], loading: true, error: null };

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { ...state, loading: true, error: null };
    case 'success':
      return { data: action.data, loading: false, error: null };
    case 'failure':
      return { data: [], loading: false, error: action.error };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function useFetch(url, refreshToken = 0, enabled = true) {
  const [state, dispatch] = useReducer(reducer, { ...initialState, loading: Boolean(url && enabled) });

  useEffect(() => {
    if (!url || !enabled) {
      dispatch({ type: 'reset' });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    dispatch({ type: 'start' });

    getJson(url, { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        const results = Array.isArray(payload?.results) ? payload.results : [];
        dispatch({ type: 'success', data: results });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure', error: err });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, refreshToken, enabled]);

  return state;
}

export default useFetch;
