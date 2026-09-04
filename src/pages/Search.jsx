import { useEffect, useMemo, useReducer } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import MediaCard from '../components/MediaCard';
import './Search.css';

const initialState = { results: [], loading: false, error: null, total: 0 };

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { results: [], loading: true, error: null, total: 0 };
    case 'success':
      return {
        results: action.results,
        loading: false,
        error: null,
        total: action.total,
      };
    case 'failure':
      return { results: [], loading: false, error: action.error, total: 0 };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = params.get('q')?.trim() || '';
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    if (!query) {
      dispatch({ type: 'reset' });
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    dispatch({ type: 'start' });

    getJson(requests.search(query), { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        const list = Array.isArray(payload?.results) ? payload.results : [];
        const filtered = list.filter((m) => m.media_type !== 'person');
        dispatch({
          type: 'success',
          results: filtered,
          total: payload?.total_results ?? filtered.length,
        });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure', error: err });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query]);

  const headline = useMemo(() => {
    if (!query) return 'Search MovieFlix';
    if (state.loading) return `Searching for “${query}”…`;
    if (state.error) return `Search failed for “${query}”`;
    return `${state.total.toLocaleString()} result${state.total === 1 ? '' : 's'} for “${query}”`;
  }, [query, state.loading, state.error, state.total]);

  return (
    <section className="search">
      <header className="search__header">
        <p className="search__eyebrow">Catalog · Search</p>
        <h1 className="search__title">{headline}</h1>
        {!query ? (
          <p className="search__lede">
            Type something into the navbar to discover films, series, and people from TMDB.
          </p>
        ) : null}
      </header>

      {state.error ? (
        <div className="search__error" role="alert">
          <p>The TMDB proxy reported an error.</p>
          <button onClick={() => navigate(0)}>Retry</button>
        </div>
      ) : null}

      {!state.loading && !state.error && query && state.results.length === 0 ? (
        <div className="search__empty">
          <span className="search__empty-glyph" aria-hidden="true">∅</span>
          <p>No matches yet. Try a different title or spelling.</p>
        </div>
      ) : (
        <div className="search__grid">
          {state.results.map((item) => (
            <MediaCard
              key={`${item.id}-${item.media_type || 'm'}`}
              item={item}
              variant="poster"
              onClick={(m) => navigate(`/movie/${m.id}`)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Search;