import { useEffect, useReducer, useState } from 'react';
import { motion } from 'framer-motion';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import { backdropUrl, truncate } from '../utils/constants';
import './Banner.css';

const initialState = { movie: null, loading: true };

function reducer(state, action) {
  switch (action.type) {
    case 'ready':
      return { movie: action.movie, loading: false };
    case 'failure':
      return { movie: null, loading: false };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function Banner() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getJson(requests.trending, { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        const list = Array.isArray(payload?.results) ? payload.results : [];
        const candidates = list.filter((m) => Number.isInteger(m?.id) && m.id > 0
          && ['movie', 'tv'].includes(m.media_type)
          && (typeof m.title === 'string' || typeof m.name === 'string')
          && m.backdrop_path);
        if (candidates.length === 0) {
          dispatch({ type: 'failure' });
          return;
        }
        dispatch({ type: 'ready', movie: candidates[Math.floor(Math.random() * candidates.length)] });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure' });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryToken]);

  if (state.loading) {
    return (
      <header className="banner banner--loading">
        <div className="banner__shimmer" aria-hidden="true" />
      </header>
    );
  }

  if (!state.movie) {
    return (
      <header className="banner banner--fallback">
        <div className="banner__contents">
          <p className="banner__chip banner__chip--ghost">MovieFlix · TMDB catalog</p>
          <h1 className="banner__title">Find your next favorite</h1>
          <p className="banner__description" role="status">
            Featured titles are temporarily unavailable. Browse the catalog or try loading them again.
          </p>
          <div className="banner__buttons">
            <a className="banner__button banner__button--play" href="/movies">Browse films</a>
            <a className="banner__button" href="/tv-shows">Browse series</a>
            <button
              className="banner__button"
              type="button"
              onClick={() => setRetryToken((value) => value + 1)}
            >
              Retry featured titles
            </button>
          </div>
        </div>
        <div className="banner--fadeBottom" />
      </header>
    );
  }

  const movie = state.movie;
  const bg = backdropUrl(movie.backdrop_path);

  return (
    <motion.header
      className="banner"
      style={{
        backgroundSize: 'cover',
        backgroundImage: bg ? `url(${bg})` : undefined,
        backgroundPosition: 'center center',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9 }}
    >
      <div className="banner__contents">
        <motion.h1
          className="banner__title"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.7 }}
        >
          {movie?.title || movie?.name || movie?.original_name}
        </motion.h1>

        <motion.div
          className="banner__meta"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.7 }}
        >
          {movie?.vote_average ? (
            <span className="banner__chip">★ {movie.vote_average.toFixed(1)}</span>
          ) : null}
          {(movie?.release_date || movie?.first_air_date) ? (
            <span className="banner__chip">{(movie.release_date || movie.first_air_date).split('-')[0]}</span>
          ) : null}
          {movie?.media_type ? (
            <span className="banner__chip banner__chip--ghost">
              {movie.media_type === 'tv' ? 'Series' : 'Film'}
            </span>
          ) : null}
        </motion.div>

        <motion.p
          className="banner__description"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.7 }}
        >
          {truncate(movie?.overview, 180)}
        </motion.p>

        <motion.div
          className="banner__buttons"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.7 }}
        >
          <a
            className="banner__button banner__button--play"
            href={`/title/${movie.media_type}/${movie.id}`}
          >
            <span className="banner__button-icon" aria-hidden="true">▶</span>
            <span>Explore</span>
          </a>
          <a className="banner__button" href="/my-list">
            <span>My List</span>
          </a>
        </motion.div>
      </div>

      <div className="banner--fadeBottom" />
    </motion.header>
  );
}

export default Banner;
