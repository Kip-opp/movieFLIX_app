import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getJson, postJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import MediaCard from '../components/MediaCard';
import './Search.css';

const initialState = { requestKey: null, results: [], loading: false, error: null, cancelled: false };

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { requestKey: action.requestKey, results: [], loading: true, error: null, cancelled: false };
    case 'success':
      return { requestKey: action.requestKey, results: action.results, loading: false, error: null, cancelled: false };
    case 'failure':
      return { requestKey: action.requestKey, results: [], loading: false, error: action.error, cancelled: false };
    case 'cancel':
      return { requestKey: action.requestKey, results: [], loading: false, error: null, cancelled: true };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const controllerRef = useRef(null);
  const query = params.get('q')?.trim() || '';
  const mode = params.get('mode') === 'ai' ? 'ai' : 'title';
  const [storedState, dispatch] = useReducer(reducer, initialState);
  const [draftState, setDraftState] = useState({ query, value: query });
  const [retryToken, setRetryToken] = useState(0);
  const draft = draftState.query === query ? draftState.value : query;
  const requestKey = query ? `${mode}:${query}:${retryToken}` : null;
  const state = storedState.requestKey === requestKey
    ? storedState
    : { ...initialState, loading: Boolean(query) };

  const submitSearch = (nextMode = mode, nextQuery = draft) => {
    const trimmed = nextQuery.trim();
    if (!trimmed) return;
    const nextParams = new URLSearchParams({ q: trimmed });
    if (nextMode === 'ai') nextParams.set('mode', 'ai');
    navigate(`/search?${nextParams.toString()}`);
  };

  const switchMode = (nextMode) => {
    const nextQuery = draft.trim();
    const nextParams = new URLSearchParams();
    if (nextQuery) nextParams.set('q', nextQuery);
    if (nextMode === 'ai') nextParams.set('mode', 'ai');
    navigate(`/search${nextParams.size ? `?${nextParams.toString()}` : ''}`);
  };

  useEffect(() => {
    if (!query) {
      dispatch({ type: 'reset' });
      return undefined;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    let active = true;
    dispatch({ type: 'start', requestKey });

    const searchPromise = mode === 'ai'
      ? postJson(requests.aiSearch, { query }, { signal: controller.signal })
      : getJson(requests.search(query), { signal: controller.signal });

    searchPromise
      .then((payload) => {
        if (!active) return;
        const list = Array.isArray(payload?.results) ? payload.results : [];
        const filtered = list.filter((item) => Number.isInteger(item?.id) && item.id > 0
          && ['movie', 'tv'].includes(item.media_type)
          && (typeof item.title === 'string' || typeof item.name === 'string'));
        dispatch({ type: 'success', requestKey, results: filtered });
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        dispatch({ type: 'failure', requestKey, error });
      });

    return () => {
      active = false;
      controller.abort();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [query, mode, retryToken, requestKey]);

  const cancelSearch = () => {
    controllerRef.current?.abort();
    dispatch({ type: 'cancel', requestKey });
  };

  const headline = useMemo(() => {
    if (!query) return 'Search MovieFlix';
    if (state.loading) return mode === 'ai' ? 'Interpreting your request…' : `Searching for “${query}”…`;
    if (state.cancelled) return 'Search cancelled';
    if (state.error) return 'Search unavailable';
    return `${state.results.length.toLocaleString()} result${state.results.length === 1 ? '' : 's'} for “${query}”`;
  }, [query, mode, state.loading, state.error, state.cancelled, state.results.length]);

  return (
    <section className="search">
      <header className="search__header">
        <p className="search__eyebrow">Catalog · Search</p>
        <h1 className="search__title">{headline}</h1>
        <p className="search__lede">
          Search TMDB by title, or describe the kind of film or series you have in mind.
        </p>
      </header>

      <div className="search__controls">
        <div className="search__mode-switch" role="group" aria-label="Search mode">
          <button
            type="button"
            aria-pressed={mode === 'title'}
            className={mode === 'title' ? 'is-active' : ''}
            onClick={() => switchMode('title')}
          >
            Title search
          </button>
          <button
            type="button"
            aria-pressed={mode === 'ai'}
            className={mode === 'ai' ? 'is-active' : ''}
            onClick={() => switchMode('ai')}
          >
            Ask MovieFlix
          </button>
        </div>

        <form
          className="search__form"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch();
          }}
        >
          <label htmlFor="catalog-search">{mode === 'ai' ? 'Describe what you want to watch' : 'Search movie or series titles'}</label>
          <div className="search__form-row">
            <input
              id="catalog-search"
              type="search"
              value={draft}
              maxLength={300}
              onChange={(event) => setDraftState({ query, value: event.target.value })}
              placeholder={mode === 'ai' ? 'A tense mystery series with short episodes' : 'Search films and series…'}
              autoComplete="off"
            />
            <button type="submit" disabled={!draft.trim() || state.loading}>
              {state.loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>

        {mode === 'ai' ? (
          <div className="search__ai-note">
            <p>Your prompt is sent to OpenAI to interpret your request. Movie and series results come only from TMDB.</p>
            <p className="search__examples">Try “a funny space adventure” or “a crime series from the 1990s”.</p>
          </div>
        ) : null}
      </div>

      {state.loading ? (
        <p className="search__status" role="status" aria-live="polite">
          {mode === 'ai' ? 'Asking MovieFlix to interpret your request…' : 'Searching TMDB…'}
          <button type="button" onClick={cancelSearch}>Cancel search</button>
        </p>
      ) : null}
      {state.cancelled ? <p className="search__status" role="status">Search cancelled.</p> : null}

      {state.error ? (
        <div className="search__error" role="alert">
          <p>
            {mode === 'ai' && state.error.message === 'ai_not_configured'
              ? 'Ask MovieFlix needs OPENAI_API_KEY on the server. Title search works without it.'
              : mode === 'ai' && state.error.message === 'rate_limited'
                ? 'You’ve made several Ask MovieFlix requests. Wait a moment or use title search.'
                : mode === 'ai' && state.error.status === 503
                  ? 'Ask MovieFlix is temporarily unavailable. You can try again or use title search.'
                  : mode === 'ai'
                    ? 'Ask MovieFlix couldn’t complete this search. Try again or use title search.'
                    : 'TMDB title search is unavailable. Please try again.'}
          </p>
          <div className="search__error-actions">
            <button type="button" onClick={() => setRetryToken((count) => count + 1)}>Retry</button>
            {mode === 'ai' ? (
              <button type="button" onClick={() => submitSearch('title', query)}>Try title search</button>
            ) : null}
          </div>
        </div>
      ) : null}

      {!query ? (
        <div className="search__empty">
          <span className="search__empty-glyph" aria-hidden="true">⌕</span>
          <p>Enter a title or switch to Ask MovieFlix to describe what you’re looking for.</p>
        </div>
      ) : null}

      {!state.loading && !state.error && !state.cancelled && query && state.results.length === 0 ? (
        <div className="search__empty">
          <span className="search__empty-glyph" aria-hidden="true">∅</span>
          <p>No matching TMDB titles found. Try different words or use title search.</p>
          {mode === 'ai' ? (
            <button type="button" onClick={() => submitSearch('title', query)}>Try title search</button>
          ) : null}
        </div>
      ) : null}

      {!state.loading && !state.error && state.results.length > 0 ? (
        <div className="search__grid">
          {state.results.map((item) => (
            <MediaCard
              key={`${item.id}-${item.media_type}`}
              item={item}
              variant="poster"
              onClick={(media) => navigate(`/title/${media.media_type}/${media.id}`)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default Search;
