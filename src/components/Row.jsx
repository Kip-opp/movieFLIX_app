import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import MediaCard from './MediaCard';
import './Row.css';

function Row({ title, fetchUrl, variant = 'backdrop', accent }) {
  const { data, loading, error } = useFetch(fetchUrl);
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  const scroll = (direction) => {
    const { current } = scrollRef;
    if (!current) return;
    current.scrollBy({
      left: direction === 'left' ? -520 : 520,
      behavior: 'smooth',
    });
  };

  const handleClick = (item) => {
    if (item?.id) navigate(`/movie/${item.id}`);
  };

  return (
    <section className="row" style={accent ? { '--row-accent': accent } : undefined}>
      <header className="row__header">
        <h2 className="row__title">{title}</h2>
        {loading ? <span className="row__status">Loading…</span> : null}
        {error ? <span className="row__status row__status--error">Couldn't load row</span> : null}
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
          {!loading && (!data || data.length === 0) ? (
            <div className="row__empty">No titles in this collection yet.</div>
          ) : (
            data.map((item) => (
              <MediaCard
                key={`${item.id}-${item.media_type || 'm'}`}
                item={item}
                variant={variant}
                onClick={handleClick}
              />
            ))
          )}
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