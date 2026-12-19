import { useEffect, useReducer } from 'react';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';

const initialState = { requestKey: null, status: 'idle', items: [], error: null };
const SUPPORTED_TYPES = new Set(['Trailer', 'Teaser', 'Clip', 'Featurette']);
const YOUTUBE_KEY = /^[A-Za-z0-9_-]{11}$/;

function languageRank(language, preferredLanguage) {
  if (!language) return 2;
  if (language === preferredLanguage) return 0;
  if (language === 'en') return 1;
  return 2;
}

function normalizeVideos(results, preferredLanguage) {
  if (!Array.isArray(results)) return [];

  return results
    .filter((video) =>
      (video?.provider === 'youtube' || video?.site === 'YouTube') &&
      SUPPORTED_TYPES.has(video.type) &&
      typeof video.key === 'string' && YOUTUBE_KEY.test(video.key)
    )
    .map((video) => ({
      provider: 'youtube',
      source: video.source || 'TMDB',
      title: typeof (video.title || video.name) === 'string' && (video.title || video.name).trim()
        ? (video.title || video.name).trim()
        : `${video.type} preview`,
      key: video.key,
      type: video.type,
      language: typeof (video.language || video.iso_639_1) === 'string'
        ? (video.language || video.iso_639_1).toLowerCase()
        : null,
      official: video.official === true,
      size: Number.isFinite(video.size) ? video.size : 0,
    }))
    .sort((a, b) => {
      const typeRank = (item) => ({ Trailer: 0, Teaser: 1, Clip: 2, Featurette: 3 }[item.type]);
      return typeRank(a) - typeRank(b)
        || languageRank(a.language, preferredLanguage) - languageRank(b.language, preferredLanguage)
        || Number(b.official) - Number(a.official)
        || b.size - a.size
        || a.title.localeCompare(b.title)
        || a.key.localeCompare(b.key);
    });
}

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { requestKey: action.requestKey, status: 'loading', items: [], error: null };
    case 'success':
      return { requestKey: action.requestKey, status: 'ready', items: action.items, error: null };
    case 'failure':
      return { requestKey: action.requestKey, status: 'error', items: [], error: action.error };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function useMovieTrailer(mediaType, id, retryToken = 0) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const validRequest = ['movie', 'tv'].includes(mediaType) && /^\d+$/.test(String(id || ''));
  const requestKey = validRequest ? `${mediaType}:${id}` : null;

  useEffect(() => {
    if (!requestKey) {
      dispatch({ type: 'reset' });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    const preferredLanguage = (typeof navigator !== 'undefined' ? navigator.language : 'en')
      .split('-')[0].toLowerCase();
    dispatch({ type: 'start', requestKey });

    getJson(requests.preview(mediaType, id, preferredLanguage), { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        if (payload?.preview_error) {
          const error = new Error(payload.preview_error);
          dispatch({ type: 'failure', requestKey, error });
          return;
        }
        dispatch({
          type: 'success',
          requestKey,
          items: normalizeVideos(payload?.results, preferredLanguage),
        });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure', requestKey, error: err });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [requestKey, mediaType, id, retryToken]);

  if (!requestKey) return initialState;
  if (state.requestKey !== requestKey) {
    return { requestKey, status: 'loading', items: [], error: null };
  }
  return state;
}

export default useMovieTrailer;
