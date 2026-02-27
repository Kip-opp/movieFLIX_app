import { useState, useEffect } from 'react';
import axios from 'axios';
import requests from '../utils/requests';

function useMovieTrailer(movieId) {
  const [trailerKey, setTrailerKey] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!movieId) return;

    const fetchTrailer = async () => {
      setLoading(true);
      try {
        const response = await axios.get(requests.fetchMovieTrailer(movieId));
        const trailer = response.data.results.find(
          (video) => video.type === 'Trailer' && video.site === 'YouTube'
        );
        setTrailerKey(trailer ? trailer.key : null);
      } catch (error) {
        console.error('Error fetching trailer:', error);
        setTrailerKey(null);
      } finally {
        setLoading(false);
      }
    };

    fetchTrailer();
  }, [movieId]);

  return { trailerKey, loading };
}

export default useMovieTrailer;
