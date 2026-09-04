import { useEffect, useReducer } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import { posterUrl, backdropUrl, truncate } from '../utils/constants';
import { useMyListContext } from '../context/useMyListContext';
import useMovieTrailer from '../hooks/useMovieTrailer';
import './MovieDetail.css';

const FALLBACK = '/poster-fallback.svg';

const initialState = { status: 'loading', movie: null, error: null };

function reducer(state, action) {
  switch (action.type) {
    case 'success':
      return { status: 'ready', movie: action.movie, error: null };
    case 'failure':
      return { status: 'error', movie: null, error: action.error };
    case 'idle':
      return initialState;
    default:
      return state;
  }
}

function MovieDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(reducer, initialState);
  const { addToList, removeFromList, isInList } = useMyListContext();
  const { trailerKey } = useMovieTrailer(id);

  useEffect(() => {
    if (!id) {
      dispatch({ type: 'idle' });
      return undefined;
    }
    const controller = new AbortController();
    let active = true;

    getJson(requests.movieDetails(id), { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        dispatch({ type: 'success', movie: data });
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        dispatch({ type: 'failure', error: err });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  if (state.status === 'loading') {
    return (
      <div className="movie-detail movie-detail--loading" aria-busy="true">
        <div className="movie-detail__shimmer" aria-hidden="true" />
        <p>Loading…</p>
      </div>
    );
  }

  if (state.status === 'error' || !state.movie) {
    return (
      <div className="movie-detail movie-detail--error">
        <h2>Couldn't load this title</h2>
        <p>TMDB returned an error or the movie id is invalid.</p>
        <button onClick={() => navigate('/')}>Back to home</button>
      </div>
    );
  }

  const movie = state.movie;
  const inList = isInList(movie.id);
  const toggleList = () => {
    if (inList) removeFromList(movie.id);
    else addToList(movie);
  };

  const bg = backdropUrl(movie.backdrop_path, 'w1280');
  const poster = posterUrl(movie.poster_path, 'w500') || FALLBACK;
  const year = movie.release_date?.split('-')[0];
  const genres = movie.genres?.map((g) => g.name).join(' · ');
  const cast = movie.credits?.cast?.slice(0, 6).map((c) => c.name).join(' · ');
  const companies = movie.production_companies?.map((c) => c.name).join(', ');

  return (
    <motion.article
      className="movie-detail"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <div
        className="movie-detail__backdrop"
        style={{ backgroundImage: bg ? `url(${bg})` : undefined }}
      >
        <div className="movie-detail__backdrop-overlay" aria-hidden="true" />
      </div>

      <div className="movie-detail__content">
        <button className="movie-detail__back" onClick={() => navigate(-1)}>
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>

        <div className="movie-detail__layout">
          <motion.img
            src={poster}
            alt={movie.title || movie.name}
            className="movie-detail__poster"
            onError={(e) => {
              e.currentTarget.src = FALLBACK;
            }}
            initial={{ x: -32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          />

          <div className="movie-detail__text">
            <motion.p
              className="movie-detail__eyebrow"
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
            >
              {movie.media_type === 'tv' ? 'Series' : 'Feature'}
              {year ? ` · ${year}` : ''}
              {movie.runtime ? ` · ${movie.runtime} min` : ''}
            </motion.p>

            <motion.h1
              className="movie-detail__title"
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {movie.title || movie.name}
            </motion.h1>

            <motion.div
              className="movie-detail__chips"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
            >
              {movie.vote_average ? (
                <span className="movie-detail__chip">★ {movie.vote_average.toFixed(1)}</span>
              ) : null}
              {movie.status ? (
                <span className="movie-detail__chip movie-detail__chip--ghost">{movie.status}</span>
              ) : null}
              {genres ? <span className="movie-detail__chip">{genres}</span> : null}
            </motion.div>

            <motion.div
              className="movie-detail__buttons"
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {trailerKey ? (
                <a
                  className="movie-detail__button movie-detail__button--play"
                  href={`https://www.youtube.com/watch?v=${trailerKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span aria-hidden="true">▶</span>
                  <span>Watch Trailer</span>
                </a>
              ) : null}
              <button
                className={`movie-detail__button ${inList ? 'is-on' : ''}`}
                onClick={toggleList}
              >
                <span aria-hidden="true">{inList ? '✓' : '＋'}</span>
                <span>{inList ? 'In My List' : 'Add to List'}</span>
              </button>
            </motion.div>

            <motion.p
              className="movie-detail__overview"
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {truncate(movie.overview, 800)}
            </motion.p>

            {cast ? (
              <motion.div
                className="movie-detail__row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55 }}
              >
                <strong>Starring</strong>
                <span>{cast}</span>
              </motion.div>
            ) : null}

            {companies ? (
              <motion.div
                className="movie-detail__row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <strong>Production</strong>
                <span>{companies}</span>
              </motion.div>
            ) : null}

            <motion.div
              className="movie-detail__attribution"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.65 }}
            >
              <Link to="/">← Back to browse</Link>
              <span>Metadata provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export default MovieDetail;