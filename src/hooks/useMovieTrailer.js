import { useEffect, useReducer } from 'react';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';

const initialState = { key: null, loading: false, error: null };

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { key: null, loading: true, error: null };
    case 'success':
      return { key: action.key, loading: false, error: null };
    case 'failure':
      return { key: null, loading: false, error: action.error };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function useMovieTrailer(movieId) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    if (!movieId) {
      dispatch({ type: 'reset' });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    dispatch({ type: 'start' });

    getJson(requests.movieVideos(movieId), { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        const videos = Array.isArray(payload?.results) ? payload.results : [];
        const trailer = videos.find(
          (video) => video.site === 'YouTube' && video.type === 'Trailer'
        );
        const teaser = trailer || videos.find((v) => v.site === 'YouTube');
        dispatch({ type: 'success', key: teaser ? teaser.key : null });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure', error: err });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [movieId]);

  return state;
}

export default useMovieTrailer;