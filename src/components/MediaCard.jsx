import { useState } from 'react';
import { posterUrl } from '../utils/constants';
import './MediaCard.css';

const FALLBACK_POSTER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 450'>
       <defs>
         <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
           <stop offset='0%' stop-color='#1c1c1f'/>
           <stop offset='100%' stop-color='#2a0d12'/>
         </linearGradient>
       </defs>
       <rect width='300' height='450' fill='url(%23g)'/>
       <g fill='none' stroke='%23ff4d5d' stroke-width='1.5' opacity='0.6'>
         <circle cx='150' cy='150' r='44'/>
         <rect x='60' y='220' width='180' height='14' rx='2'/>
         <rect x='80' y='246' width='140' height='8' rx='2'/>
       </g>
       <text x='150' y='310' text-anchor='middle' fill='%23e6e6e6' font-family='Georgia, serif' font-size='14' letter-spacing='2'>NO POSTER</text>
     </svg>`
  );

function formatYear(item) {
  const date = item?.release_date || item?.first_air_date;
  if (!date) return null;
  const year = date.split('-')[0];
  return /^\d{4}$/.test(year) ? year : null;
}

function formatKind(item) {
  if (item?.media_type === 'tv') return 'Series';
  if (item?.media_type === 'movie') return 'Film';
  return null;
}

function MediaCard({ item, variant = 'backdrop', onClick }) {
  const [errored, setErrored] = useState(false);
  const isPoster = variant === 'poster';
  const path = isPoster ? item.poster_path : item.backdrop_path;
  const url = errored || !path ? FALLBACK_POSTER : posterUrl(path, isPoster ? 'w342' : 'w500');

  const title = item?.title || item?.name || item?.original_name || 'Untitled';
  const year = formatYear(item);
  const kind = formatKind(item);
  const rating = item?.vote_average ? item.vote_average.toFixed(1) : null;

  return (
    <button
      type="button"
      className={`media-card media-card--${variant}`}
      onClick={() => onClick?.(item)}
      aria-label={`${kind ? `${kind}: ` : ''}${title}${year ? ` (${year})` : ''}${rating ? `, rated ${rating}` : ''}`}
    >
      <img
        src={url}
        alt={title}
        loading="lazy"
        onError={() => setErrored(true)}
      />
      <div className="media-card__veil" aria-hidden="true" />

      {rating ? (
        <span className="media-card__chip" aria-hidden="true">
          ★ {rating}
        </span>
      ) : null}

      <div className="media-card__caption">
        <span className="media-card__title">{title}</span>
        {(year || kind) && (
          <span className="media-card__meta">
            {kind ? <span>{kind}</span> : null}
            {kind && year ? <span aria-hidden="true">·</span> : null}
            {year ? <span>{year}</span> : null}
          </span>
        )}
      </div>
    </button>
  );
}

export default MediaCard;
