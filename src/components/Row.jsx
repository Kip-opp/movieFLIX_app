import { useRef } from 'react';
import { motion } from 'framer-motion';
import useFetch from '../hooks/useFetch';
import MovieCard from './MovieCard';
import './Row.css';

function Row({ title, fetchUrl, isLargeRow = false }) {
  const { data: movies, loading } = useFetch(fetchUrl);
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    const { current } = scrollRef;
    if (direction === 'left') {
      current.scrollLeft -= 500;
    } else {
      current.scrollLeft += 500;
    }
  };

  if (loading) return <div className="row--loading">Loading {title}...</div>;
  if (!movies || movies.length === 0) return null;

  return (
    <div className="row">
      <h2 className="row__title">{title}</h2>

      <div className="row__container">
        <motion.button
          className="row__button row__button--left"
          onClick={() => scroll('left')}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          ‹
        </motion.button>

        <div className="row__posters" ref={scrollRef}>
          {movies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              isLargeRow={isLargeRow}
            />
          ))}
        </div>

        <motion.button
          className="row__button row__button--right"
          onClick={() => scroll('right')}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          ›
        </motion.button>
      </div>
    </div>
  );
}

export default Row;
