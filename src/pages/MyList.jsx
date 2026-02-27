import { motion } from 'framer-motion';
import { useMyListContext } from '../context/MyListContext';
import MovieCard from '../components/MovieCard';
import './MyList.css';

function MyList() {
  const { myList } = useMyListContext();

  return (
    <div className="my-list">
      <motion.h1 
        className="my-list__title"
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        My List
      </motion.h1>

      {myList.length === 0 ? (
        <div className="my-list__empty">
          <p>Your list is empty. Start adding movies!</p>
        </div>
      ) : (
        <motion.div 
          className="my-list__grid"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {myList.map((movie) => (
            <MovieCard key={movie.id} movie={movie} isLargeRow />
          ))}
        </motion.div>
      )}
    </div>
  );
}

export default MyList;
