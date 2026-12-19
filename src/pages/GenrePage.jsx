import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import Row from '../components/Row';
import requests from '../utils/requests';
import './GenrePage.css';

function GenrePage() {
  const { mediaType, genreId } = useParams();
  const validType = mediaType === 'movie' || mediaType === 'tv';
  const validId = /^\d{1,6}$/.test(genreId || '');
  const { data: genres, loading, error } = useFetch(validType ? requests.genres(mediaType) : null);
  const genre = genres.find((item) => String(item.id) === genreId);

  return (
    <div className="genre-page">
      <header className="genre-page__header">
        <p className="genre-page__eyebrow">Browse · {mediaType === 'tv' ? 'Series' : 'Movies'}</p>
        <h1 className="genre-page__title">{loading ? 'Loading genre…' : genre?.name || 'Genre'}</h1>
        <p className="genre-page__lede">Explore titles in a TMDB genre.</p>
        <Link className="genre-page__back" to="/genres">Browse all genres</Link>
      </header>
      {error ? <p className="genre-page__status" role="alert">TMDB genres could not be loaded. Please try again later.</p> : null}
      {!loading && !error && validType && validId && genre ? (
        <Row
          title={`${genre.name} ${mediaType === 'tv' ? 'Series' : 'Movies'}`}
          fetchUrl={requests.genreCollection(mediaType, genreId)}
          variant="backdrop"
          accent="#ff4d5d"
        />
      ) : null}
      {!loading && !error && (!validType || !validId || !genre) ? (
        <p className="genre-page__status">That genre isn’t available in TMDB’s {mediaType === 'tv' ? 'TV' : 'movie'} catalogue.</p>
      ) : null}
    </div>
  );
}

export default GenrePage;
