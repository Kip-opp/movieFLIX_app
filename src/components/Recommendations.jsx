import { useEffect, useMemo, useReducer } from 'react';
import { useNavigate } from 'react-router-dom';
import { postJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import { useMyListContext } from '../context/useMyListContext';
import useRecommendationFeedback from '../hooks/useRecommendationFeedback';
import { rankRecommendations, recommendationKey } from '../utils/recommendations';
import MediaCard from './MediaCard';
import './Recommendations.css';

const initialState = {
  requestKey: null,
  status: 'loading',
  results: { movie: [], tv: [] },
  fallback: { movie: false, tv: false },
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return { ...initialState, requestKey: action.requestKey, status: 'loading' };
    case 'success':
      return {
        requestKey: action.requestKey,
        status: 'ready',
        results: action.results,
        fallback: action.fallback,
        error: null,
      };
    case 'failure':
      return { ...initialState, requestKey: action.requestKey, status: 'error', error: action.error };
    default:
      return state;
  }
}

function Recommendations() {
  const navigate = useNavigate();
  const { myList } = useMyListContext();
  const { feedback, setPreference, clearFeedback, hasFeedback } = useRecommendationFeedback();
  const [storedState, dispatch] = useReducer(reducer, initialState);
  const [retryToken, setRetryToken] = useReducer((count) => count + 1, 0);
  const savedSeeds = useMemo(() => ['movie', 'tv'].flatMap((mediaType) =>
    myList.filter((item) => item.media_type === mediaType)
      .slice(-4)
      .map((item) => ({ id: item.id, media_type: mediaType }))), [myList]);
  const requestKey = `${JSON.stringify(savedSeeds)}:${retryToken}`;
  const state = storedState.requestKey === requestKey
    ? storedState
    : { ...initialState, requestKey, status: 'loading' };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    dispatch({ type: 'start', requestKey });

    postJson(requests.recommendations, { saved: savedSeeds }, { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        const movieResults = Array.isArray(payload?.results?.movie)
          ? payload.results.movie.filter((item) => item?.media_type === 'movie')
          : [];
        const tvResults = Array.isArray(payload?.results?.tv)
          ? payload.results.tv.filter((item) => item?.media_type === 'tv')
          : [];
        dispatch({
          type: 'success',
          requestKey,
          results: { movie: movieResults, tv: tvResults },
          fallback: {
            movie: payload?.fallback?.movie === true,
            tv: payload?.fallback?.tv === true,
          },
        });
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        dispatch({ type: 'failure', requestKey, error });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [requestKey, savedSeeds]);

  const ranked = useMemo(() => ({
    movie: rankRecommendations({
      candidates: state.results.movie,
      saved: myList,
      feedback,
      fallback: state.fallback.movie,
      limit: 12,
    }),
    tv: rankRecommendations({
      candidates: state.results.tv,
      saved: myList,
      feedback,
      fallback: state.fallback.tv,
      limit: 12,
    }),
  }), [state.results, state.fallback, myList, feedback]);

  const renderSection = (mediaType, title) => {
    const items = ranked[mediaType];
    const usingFallback = state.fallback[mediaType];
    const savedTypeCount = myList.filter((item) => item.media_type === mediaType).length;
    const titleText = usingFallback ? `Trending ${title.toLowerCase()}` : title;

    return (
      <section className="recommendations__section" aria-labelledby={`recommendations-${mediaType}`}>
        <header className="recommendations__section-header">
          <h2 id={`recommendations-${mediaType}`}>{titleText}</h2>
          {usingFallback ? <span>Popular on TMDB this week</span> : null}
        </header>

        {state.loading ? <p className="recommendations__status">Loading {title.toLowerCase()}…</p> : null}
        {state.error ? (
          <p className="recommendations__status recommendations__status--error">
            Recommendations couldn’t load. Your saved titles are unchanged.
          </p>
        ) : null}
        {!state.loading && !state.error && items.length === 0 ? (
          <p className="recommendations__status">
            {savedTypeCount > 0
              ? `No ${title.toLowerCase()} suggestions are available yet. Try saving another title.`
              : `Save a ${mediaType === 'movie' ? 'film' : 'series'} to personalize this row. Popular TMDB titles will appear here in the meantime.`}
          </p>
        ) : null}

        {!state.loading && !state.error && items.length > 0 ? (
          <div className="recommendations__cards">
            {items.map((item) => {
              const preference = feedback[recommendationKey(item)]?.preference;
              return (
                <article className="recommendations__card" key={recommendationKey(item)}>
                  <MediaCard
                    item={item}
                    variant="poster"
                    onClick={(media) => navigate(`/title/${media.media_type}/${media.id}`)}
                  />
                  <details className="recommendations__why">
                    <summary>Why this?</summary>
                    <p>{item.recommendation_why}</p>
                  </details>
                  <div className="recommendations__feedback" role="group" aria-label={`Feedback for ${item.title || item.name}`}>
                    <button
                      type="button"
                      aria-pressed={preference === 'more'}
                      className={preference === 'more' ? 'is-selected' : ''}
                      onClick={() => setPreference(item, 'more')}
                    >
                      More like this
                    </button>
                    <button
                      type="button"
                      aria-pressed={preference === 'not'}
                      className={preference === 'not' ? 'is-selected' : ''}
                      onClick={() => setPreference(item, 'not')}
                    >
                      Not for me
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
      </section>
    );
  };

  return (
    <section className="recommendations" aria-labelledby="recommendations-title">
      <header className="recommendations__header">
        <div>
          <p className="recommendations__eyebrow">Picked from TMDB</p>
          <h2 id="recommendations-title">Recommendations for you</h2>
          <p>
            Based on your saved titles and feedback. Your list and preferences stay in this browser; saved TMDB IDs are used to request suggestions.
          </p>
          <p className="recommendations__method">
            Order combines TMDB recommendation order, matching genres, and your feedback. Ratings are not treated as a measure of personal fit.
          </p>
        </div>
        {hasFeedback ? (
          <button type="button" className="recommendations__clear" onClick={clearFeedback}>
            Clear feedback
          </button>
        ) : null}
      </header>

      {state.error ? (
        <button type="button" className="recommendations__retry" onClick={setRetryToken}>
          Retry recommendations
        </button>
      ) : null}
      {renderSection('movie', 'Films')}
      {renderSection('tv', 'Series')}
    </section>
  );
}

export default Recommendations;
