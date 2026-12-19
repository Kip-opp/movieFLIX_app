import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import requests from '../utils/requests';
import Row from './Row';

function GenreRows({ mediaType }) {
  const [retryToken, setRetryToken] = useState(0);
  const { data: genres, loading, error } = useFetch(requests.genres(mediaType), retryToken);

  if (loading) return <p className="genre-rows__status" role="status">Loading {mediaType === 'tv' ? 'series' : 'movie'} genres…</p>;
  if (error) return (
    <p className="genre-rows__status" role="alert">
      TMDB genres are temporarily unavailable.{' '}
      <button type="button" onClick={() => setRetryToken((value) => value + 1)}>Retry</button>
    </p>
  );
  if (!genres.length) return <p className="genre-rows__status">No genres are available right now.</p>;

  return genres.map((genre) => (
    <Row
      key={`${mediaType}-${genre.id}`}
      title={genre.name}
      fetchUrl={requests.genreCollection(mediaType, genre.id)}
      variant="backdrop"
      accent="#06d6a0"
    />
  ));
}

export default GenreRows;
