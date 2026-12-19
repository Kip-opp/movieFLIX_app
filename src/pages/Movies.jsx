import Row from '../components/Row';
import requests from '../utils/requests';
import GenreRows from '../components/GenreRows';
import './Movies.css';

const ROWS = [
  { title: 'Top Rated', url: requests.collections.topRated, variant: 'poster', accent: '#ffd166' },
  { title: 'Action', url: requests.collections.action, variant: 'backdrop', accent: '#06d6a0' },
  { title: 'Comedy', url: requests.collections.comedy, variant: 'backdrop', accent: '#f4a261' },
  { title: 'Horror', url: requests.collections.horror, variant: 'backdrop', accent: '#9b5de5' },
  { title: 'Romance', url: requests.collections.romance, variant: 'backdrop', accent: '#ff85a1' },
  { title: 'Documentaries', url: requests.collections.documentary, variant: 'backdrop', accent: '#118ab2' },
];

function Movies() {
  return (
    <div className="movies">
      <header className="movies__header">
        <p className="movies__eyebrow">Catalog · Films</p>
        <h1 className="movies__title">Movies</h1>
        <p className="movies__lede">
          Curated films across genres — pulled live through the MovieFlix API proxy.
        </p>
      </header>

      <div className="movies__content">
        {ROWS.map((row) => (
          <Row
            key={row.title}
            title={row.title}
            fetchUrl={row.url}
            variant={row.variant}
            accent={row.accent}
          />
        ))}
        <GenreRows mediaType="movie" />
      </div>
    </div>
  );
}

export default Movies;
