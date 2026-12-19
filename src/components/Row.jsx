import { useEffect, useReducer, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import MediaCard from './MediaCard';
import { readTmdbCollectionCache, writeTmdbCollectionCache } from '../utils/tmdbCollectionCache.js';
import './Row.css';

function cacheReducer(state, action) {
  if (action.type === 'loaded') return { url: action.url, items: action.items };
  return state;
}

function Row({ title, fetchUrl, variant = 'backdrop', accent }) {
  const [retryToken, setRetryToken] = useState(0);
  const [nearViewport, setNearViewport] = useState(false);
  const sectionRef = useRef(null);
  const scrollRef = useRef(null);
  const { data, loading, error } = useFetch(fetchUrl, retryToken, nearViewport);
  const [collectionCache, cacheCollection] = useReducer(cacheReducer, fetchUrl, (url) => ({
    url,
    items: readTmdbCollectionCache(url),
  }));
  const navigate = useNavigate();

  useEffect(() => {
    if (nearViewport) return undefined;
    if (!('IntersectionObserver' in window)) {
      const timeout = window.setTimeout(() => setNearViewport(true), 0);
      return () => window.clearTimeout(timeout);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setNearViewport(true);
      observer.disconnect();
    }, { rootMargin: '320px 0px' });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [nearViewport]);

  const cachedItems = collectionCache.url === fetchUrl
    ? collectionCache.items
    : readTmdbCollectionCache(fetchUrl);
  const sourceItems = !loading && !error ? data : (data.length ? data : cachedItems);
  const displayedItems = sourceItems.filter((item) => Number.isInteger(item?.id) && item.id > 0
    && ['movie', 'tv'].includes(item.media_type)
    && (typeof item.title === 'string' || typeof item.name === 'string'));

  useEffect(() => {
    if (loading || error) return;
    cacheCollection({ type: 'loaded', url: fetchUrl, items: data });
    writeTmdbCollectionCache(fetchUrl, data);
  }, [data, error, fetchUrl, loading]);

  const scroll = (direction) => {
    const { current } = scrollRef;
    if (!current) return;
    current.scrollBy({
      left: direction === 'left' ? -520 : 520,
      behavior: 'smooth',
    });
  };

  const handleClick = (item) => {
    if (item?.id && ['movie', 'tv'].includes(item.media_type)) {
      navigate(`/title/${item.media_type}/${item.id}`);
    }
  };

  return (
    <section ref={sectionRef} className="row" style={accent ? { '--row-accent': accent } : undefined}>
      <header className="row__header">
        <h2 className="row__title">{title}</h2>
        {!loading && !error ? <span className="row__status">{displayedItems.length} title{displayedItems.length === 1 ? '' : 's'}</span> : null}
        {loading ? <span className="row__status">Loading…</span> : null}
        {error ? (
          <div className="row__error" role="alert">
            <span>
              {displayedItems.length
                ? `Couldn’t refresh this TMDB collection. Showing ${displayedItems.length} previously loaded titles.`
                : 'Couldn’t load this TMDB collection. Check your connection and retry.'}
            </span>
            <button type="button" onClick={() => setRetryToken((value) => value + 1)}>
              Retry
            </button>
          </div>
        ) : null}
      </header>

      <div className="row__viewport">
        <button
          type="button"
          aria-label="Scroll left"
          className="row__chevron row__chevron--left"
          onClick={() => scroll('left')}
        >
          <span className="row__chevron-icon" aria-hidden="true">‹</span>
        </button>

        <div className="row__rail" ref={scrollRef}>
          {!error && !loading && displayedItems.length === 0 ? (
            <div className="row__empty">No titles in this collection yet.</div>
          ) : null}
          {displayedItems.length > 0 ? (
            displayedItems.map((item) => (
              <MediaCard
                key={`${item.id}-${item.media_type || 'm'}`}
                item={item}
                variant={variant}
                onClick={handleClick}
              />
            ))
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Scroll right"
          className="row__chevron row__chevron--right"
          onClick={() => scroll('right')}
        >
          <span className="row__chevron-icon" aria-hidden="true">›</span>
        </button>
      </div>
    </section>
  );
}

export default Row;
