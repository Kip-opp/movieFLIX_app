import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useMyListContext } from '../context/MyListContext';
import { IMAGE_BASE_URL, truncate } from '../utils/constants';
import requests from '../utils/requests';
import useMovieTrailer from '../hooks/useMovieTrailer';
import './MovieDetail.css';

function MovieDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToList, removeFromList, isInList } = useMyListContext();
  const { trailerKey } = useMovieTrailer(id);

  useEffect(() => {
    const fetchMovieDetails = async () => {
      setLoading(true);
      try {
        const response = await axios.get(requests.fetchMovieDetails(id));
        setMovie(response.data);
      } catch (error) {
        console.error('Error fetching movie details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMovieDetails();
  }, [id]);

  const handleListToggle = () => {
    if (isInList(movie.id)) {
      removeFromList(movie.id);
    } else {
      addToList(movie);
    }
  };

  if (loading) {
    return (
      <div className="movie-detail--loading">
        <div className="spinner"></div>
        <p>Loading movie details...</p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="movie-detail--error">
        <h2>Movie not found</h2>
        <button onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  return (
    <motion.div
      className="movie-detail"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Backdrop */}
      <div
        className="movie-detail__backdrop"
        style={{
          backgroundImage: `url(${IMAGE_BASE_URL}${movie.backdrop_path})`,
        }}
      >
        <div className="movie-detail__backdrop-overlay"></div>
      </div>

      {/* Content */}
      <div className="movie-detail__content">
        <button className="movie-detail__back" onClick={() => navigate(-1)}>
          ← Back
        </button>

        <div className="movie-detail__info">
          <motion.img
            src={`${IMAGE_BASE_URL}${movie.poster_path}`}
            alt={movie.title}
            className="movie-detail__poster"
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          />

          <div className="movie-detail__text">
            <motion.h1
              className="movie-detail__title"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {movie.title || movie.name}
            </motion.h1>

            <motion.div
              className="movie-detail__meta"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <span className="movie-detail__rating">
                ⭐ {movie.vote_average?.toFixed(1)}/10
              </span>
              <span>•</span>
              <span>{movie.release_date?.split('-')[0]}</span>
              <span>•</span>
              <span>{movie.runtime} min</span>
            </motion.div>

            <motion.div
              className="movie-detail__buttons"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {trailerKey && (
                <a
                  href={`https://www.youtube.com/watch?v=${trailerKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="movie-detail__button movie-detail__button--play"
                >
                  ▶ Play Trailer
                </a>
              )}
              <button
                className="movie-detail__button movie-detail__button--list"
                onClick={handleListToggle}
              >
                {isInList(movie.id) ? '✓ In My List' : '+ Add to List'}
              </button>
            </motion.div>

            <motion.p
              className="movie-detail__overview"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {movie.overview}
            </motion.p>

            <motion.div
              className="movie-detail__genres"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              <strong>Genres:</strong>{' '}
              {movie.genres?.map((genre) => genre.name).join(', ')}
            </motion.div>

            {movie.production_companies?.length > 0 && (
              <motion.div
                className="movie-detail__companies"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <strong>Production:</strong>{' '}
                {movie.production_companies.map((c) => c.name).join(', ')}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default MovieDetail;
