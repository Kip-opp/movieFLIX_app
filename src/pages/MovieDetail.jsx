import { useEffect, useReducer, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getJson } from '../lib/apiClient.js';
import requests from '../utils/requests';
import { posterUrl, backdropUrl, truncate } from '../utils/constants';
import { useMyListContext } from '../context/useMyListContext';
import useMovieTrailer from '../hooks/useMovieTrailer';
import YouTubePreviewPlayer from '../components/YouTubePreviewPlayer';
import { getPreviewFallbackItems, youtubeWatchUrl } from '../utils/previewPlayback.js';
import './MovieDetail.css';

const FALLBACK = '/poster-fallback.svg';
const SAFE_YOUTUBE_KEY = /^[A-Za-z0-9_-]{11}$/;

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
  const { mediaType, id } = useParams();
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(reducer, initialState);
  const [previewRetry, setPreviewRetry] = useState(0);
  const [activePreview, setActivePreview] = useState(null);
  const [unavailablePreview, setUnavailablePreview] = useState(null);
  const [previewPlaybackNotice, setPreviewPlaybackNotice] = useState('');
  const previewCloseRef = useRef(null);
  const previewTriggerRef = useRef(null);
  const previewFallbackLinkRef = useRef(null);
  const currentRequestKey = `${mediaType}:${id}`;
  const { addToList, removeFromList, isInList } = useMyListContext();
  const validType = mediaType === 'movie' || mediaType === 'tv';
  const preview = useMovieTrailer(mediaType, id, previewRetry);

  useEffect(() => {
    if (!activePreview) return undefined;
    previewCloseRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setActivePreview(null);
        setPreviewPlaybackNotice(null);
        previewTriggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activePreview]);

  const currentUnavailablePreview = unavailablePreview?.requestKey === currentRequestKey
    ? unavailablePreview
    : null;
  const currentPreviewPlaybackNotice = previewPlaybackNotice?.requestKey === currentRequestKey
    ? previewPlaybackNotice.message
    : '';

  useEffect(() => {
    if (currentUnavailablePreview) previewFallbackLinkRef.current?.focus();
  }, [currentUnavailablePreview]);

  useEffect(() => {
    if (!validType || !id || !/^\d+$/.test(id)) {
      dispatch({ type: 'idle' });
      return undefined;
    }
    const controller = new AbortController();
    let active = true;

    getJson(requests.details(mediaType, id), { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        const title = mediaType === 'tv' ? data?.name : data?.title;
        if (!data || Number(data.id) !== Number(id) || typeof title !== 'string' || !title.trim()) {
          const invalid = new Error('TMDB returned an unexpected title record');
          invalid.status = 502;
          dispatch({ type: 'failure', error: invalid });
          return;
        }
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
  }, [id, mediaType, validType]);

  useEffect(() => {
    if (!validType || !id || !/^\d+$/.test(id)) navigate('/', { replace: true });
  }, [validType, id, navigate]);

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
        <p role="alert">{state.error?.status === 404
          ? 'TMDB could not find this title.'
          : state.error?.status === 429
            ? 'TMDB is receiving too many requests. Please try again shortly.'
            : state.error?.status === 504
              ? 'TMDB took too long to respond. Please try again.'
              : 'Title details are temporarily unavailable. Please try again.'}</p>
        <button type="button" onClick={() => window.location.reload()}>Retry</button>
        <button type="button" onClick={() => navigate('/')}>Back to home</button>
      </div>
    );
  }

  const movie = state.movie;
  const inList = isInList(mediaType, movie.id);
  const toggleList = () => {
    if (inList) removeFromList(mediaType, movie.id);
    else addToList({ ...movie, media_type: mediaType });
  };

  const bg = backdropUrl(movie.backdrop_path, 'w1280');
  const poster = posterUrl(movie.poster_path, 'w500') || FALLBACK;
  const date = mediaType === 'tv' ? movie.first_air_date : movie.release_date;
  const year = date?.split('-')[0];
  const genres = Array.isArray(movie.genres) ? movie.genres.map((g) => g?.name).filter(Boolean).join(' · ') : '';
  const cast = Array.isArray(movie.credits?.cast)
    ? movie.credits.cast.slice(0, 6).map((c) => c?.name).filter(Boolean).join(' · ') : '';
  const creators = mediaType === 'tv'
    ? (Array.isArray(movie.created_by) ? movie.created_by.map((creator) => creator?.name).filter(Boolean).join(' · ') : '')
    : '';
  const companies = mediaType === 'tv'
    ? (Array.isArray(movie.networks) ? movie.networks.map((network) => network?.name).filter(Boolean).join(', ') : '')
    : (Array.isArray(movie.production_companies) ? movie.production_companies.map((company) => company?.name).filter(Boolean).join(', ') : '');
  const runtime = mediaType === 'tv'
    ? (Array.isArray(movie.episode_run_time) ? movie.episode_run_time.find((value) => Number.isFinite(value) && value > 0) : null)
    : (Number.isFinite(movie.runtime) && movie.runtime > 0 ? movie.runtime : null);
  const trailerOptions = preview.items.filter((item) => item.type === 'Trailer' || item.type === 'Teaser');
  const trailer = trailerOptions[0];
  const clips = preview.items.filter((item) => item.type === 'Clip' || item.type === 'Featurette');
  const isCurrentPreview = activePreview?.requestKey === `${mediaType}:${id}`
    && preview.status === 'ready'
    && preview.items.some((item) => item.key === activePreview.key && item.type === activePreview.type);
  const safeActivePreview = isCurrentPreview && SAFE_YOUTUBE_KEY.test(activePreview.key)
    ? activePreview
    : null;

  const openPreview = (item, candidates, trigger) => {
    previewTriggerRef.current = trigger;
    setUnavailablePreview(null);
    setPreviewPlaybackNotice(null);
    setActivePreview({
      ...item,
      requestKey: `${mediaType}:${id}`,
      fallbackItems: getPreviewFallbackItems(candidates, item),
    });
  };

  const handleEmbeddedPreviewError = () => {
    if (!safeActivePreview) return;
    const [nextPreview, ...remaining] = safeActivePreview.fallbackItems || [];
    if (nextPreview) {
      setPreviewPlaybackNotice({
        requestKey: currentRequestKey,
        message: 'This video is unavailable in the embedded player. Trying another preview.',
      });
      setActivePreview({
        ...nextPreview,
        requestKey: `${mediaType}:${id}`,
        fallbackItems: remaining,
      });
      return;
    }
    setUnavailablePreview({ ...safeActivePreview, requestKey: currentRequestKey });
    setActivePreview(null);
    setPreviewPlaybackNotice(null);
  };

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
              {mediaType === 'tv' ? 'Series' : 'Feature'}
              {year ? ` · ${year}` : ''}
              {runtime ? ` · ${runtime} min${mediaType === 'tv' ? ' per episode' : ''}` : ''}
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
              {trailer ? (
                <button
                  type="button"
                  className="movie-detail__button movie-detail__button--play"
                  onClick={(event) => {
                    openPreview(trailer, trailerOptions, event.currentTarget);
                  }}
                >
                  <span aria-hidden="true">▶</span>
                  <span>Play {trailer.type}</span>
                </button>
              ) : null}
              <button
                className={`movie-detail__button ${inList ? 'is-on' : ''}`}
                onClick={toggleList}
              >
                <span aria-hidden="true">{inList ? '✓' : '＋'}</span>
                <span>{inList ? 'In My List' : 'Add to List'}</span>
              </button>
            </motion.div>

            <section className="movie-detail__previews" aria-live="polite">
              {preview.status === 'loading' ? (
                <p className="movie-detail__preview-status">Loading previews…</p>
              ) : null}
              {preview.status === 'error' ? (
                <div className="movie-detail__preview-status" role="status">
                  <span>Previews are unavailable right now. The title details are still available.</span>
                  <button type="button" onClick={() => setPreviewRetry((count) => count + 1)}>Retry previews</button>
                </div>
              ) : null}
              {preview.status === 'ready' && !trailer && clips.length === 0 ? (
                <p className="movie-detail__preview-status">No trailer or short clips are available for this title.</p>
              ) : null}
              {preview.status === 'ready' && !trailer && clips.length > 0 ? (
                <p className="movie-detail__preview-status">No trailer or teaser was found; TMDB has short clips below.</p>
              ) : null}
              {currentPreviewPlaybackNotice ? (
                <p className="movie-detail__preview-status" role="status">{currentPreviewPlaybackNotice}</p>
              ) : null}
              {currentUnavailablePreview ? (
                <p className="movie-detail__preview-status" role="status">
                  <span>This preview can’t be played here. Try the video on YouTube.</span>
                  <a
                    ref={previewFallbackLinkRef}
                    className="movie-detail__youtube-link"
                    href={youtubeWatchUrl(currentUnavailablePreview.key)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open on YouTube
                  </a>
                </p>
              ) : null}

              {safeActivePreview ? (
                <div className="movie-detail__player" aria-label={`${safeActivePreview.type} preview player`}>
                  <div className="movie-detail__player-heading">
                    <div>
                      <p className="movie-detail__preview-label">{safeActivePreview.source} · {safeActivePreview.type} · Preview</p>
                      <h2>{safeActivePreview.title}</h2>
                    </div>
                    <button
                      ref={previewCloseRef}
                      type="button"
                      className="movie-detail__player-close"
                      onClick={() => {
                        setActivePreview(null);
                        setPreviewPlaybackNotice('');
                        previewTriggerRef.current?.focus();
                      }}
                    >
                      Close preview
                    </button>
                  </div>
                  <div className="movie-detail__player-frame">
                    <YouTubePreviewPlayer
                      key={safeActivePreview.key}
                      videoKey={safeActivePreview.key}
                      title={`${movie.title || movie.name} ${safeActivePreview.type}: ${safeActivePreview.title}`}
                      onUnavailable={handleEmbeddedPreviewError}
                      onReady={() => setPreviewPlaybackNotice(null)}
                    />
                  </div>
                  <a
                    className="movie-detail__youtube-link"
                    href={youtubeWatchUrl(safeActivePreview.key)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open on YouTube
                  </a>
                </div>
              ) : null}

              {clips.length > 0 ? (
                <div className="movie-detail__clips">
                  <h2>Short clips and featurettes</h2>
                  <div className="movie-detail__clip-list">
                    {clips.map((clip) => (
                      <button
                        type="button"
                        key={`${clip.key}-${clip.type}`}
                        className="movie-detail__clip"
                        onClick={(event) => {
                          openPreview(clip, clips.filter((item) => item.type === clip.type), event.currentTarget);
                        }}
                      >
                        <span aria-hidden="true">▶</span>
                        <span>{clip.title}</span>
                        <span className="movie-detail__clip-type">{clip.type} · Preview</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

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

            {creators ? (
              <motion.div className="movie-detail__row" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <strong>Created by</strong>
                <span>{creators}</span>
              </motion.div>
            ) : null}

            {companies ? (
              <motion.div
                className="movie-detail__row"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <strong>{mediaType === 'tv' ? 'Networks' : 'Production'}</strong>
                <span>{companies}</span>
              </motion.div>
            ) : null}

            {mediaType === 'tv' && Number.isFinite(movie.number_of_seasons) ? (
              <div className="movie-detail__row"><strong>Seasons</strong><span>{movie.number_of_seasons}</span></div>
            ) : null}
            {mediaType === 'tv' && Number.isFinite(movie.number_of_episodes) ? (
              <div className="movie-detail__row"><strong>Episodes</strong><span>{movie.number_of_episodes}</span></div>
            ) : null}
            {mediaType === 'movie' && movie.budget > 0 ? (
              <div className="movie-detail__row"><strong>Budget</strong><span>${movie.budget.toLocaleString()}</span></div>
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
