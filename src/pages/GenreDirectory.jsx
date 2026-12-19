import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import requests from '../utils/requests';
import './GenrePage.css';

function GenreGroup({ mediaType, title }) {
  const { data: genres, loading, error } = useFetch(requests.genres(mediaType));

  return (
    <section className="genre-directory__group" aria-labelledby={`genre-${mediaType}-heading`}>
      <h2 id={`genre-${mediaType}-heading`}>{title}</h2>
      {loading ? <p role="status">Loading {title.toLowerCase()} genres…</p> : null}
      {error ? <p role="alert">TMDB genres could not be loaded. Please try again later.</p> : null}
      {!loading && !error ? (
        <ul className="genre-directory__list">
          {genres.map((genre) => (
            <li key={genre.id}><Link to={`/genres/${mediaType}/${genre.id}`}>{genre.name}</Link></li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function GenreDirectory() {
  return (
    <div className="genre-page">
      <header className="genre-page__header">
        <p className="genre-page__eyebrow">Browse · Categories</p>
        <h1 className="genre-page__title">All Genres</h1>
        <p className="genre-page__lede">Choose a genre to explore movies or TV series.</p>
      </header>
      <div className="genre-directory">
        <GenreGroup mediaType="movie" title="Movies" />
        <GenreGroup mediaType="tv" title="TV Shows" />
      </div>
    </div>
  );
}

export default GenreDirectory;
