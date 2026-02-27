import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useMyListContext } from '../context/MyListContext';
import { IMAGE_BASE_URL } from '../utils/constants';
import './MovieCard.css';

function MovieCard({ movie, isLargeRow }) {
  const [showDetails, setShowDetails] = useState(false);
  const { addToList, removeFromList, isInList } = useMyListContext();
  const navigate = useNavigate();

  const imagePath = isLargeRow ? movie.poster_path : movie.backdrop_path;
  const inList = isInList(movie.id);

  const handleListToggle = (e) => {
    e.stopPropagation();
    if (inList) {
      removeFromList(movie.id);
    } else {
      addToList(movie);
    }
  };

  return (
    <motion.div
      className={`movie-card ${isLargeRow && 'movie-card--large'}`}
      onHoverStart={() => setShowDetails(true)}
      onHoverEnd={() => setShowDetails(false)}
      onClick={() => navigate(`/movie/${movie.id}`)}
      whileHover={{ scale: 1.08, zIndex: 10 }}
      transition={{ duration: 0.3 }}
    >
      <img
        className="movie-card__poster"
        src={`${IMAGE_BASE_URL}${imagePath}`}
        alt={movie?.title || movie?.name}
        loading="lazy"
      />

      <AnimatePresence>
        {showDetails && (
          <motion.div
            className="movie-card__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="movie-card__info">
              <h3 className="movie-card__title">
                {movie?.title || movie?.name || movie?.original_name}
              </h3>
              <div className="movie-card__actions">
                <button className="movie-card__play">▶</button>
                <motion.button
                  className="movie-card__list"
                  onClick={handleListToggle}
                  whileTap={{ scale: 0.9 }}
                >
                  {inList ? '✓' : '+'}
                </motion.button>
              </div>
              <p className="movie-card__rating">
                ⭐ {movie.vote_average?.toFixed(1)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default MovieCard;
