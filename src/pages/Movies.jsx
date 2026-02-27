import { motion } from 'framer-motion';
import Row from '../components/Row';
import requests from '../utils/requests';
import './Movies.css';

function Movies() {
  return (
    <motion.div
      className="movies"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="movies__title">Movies</h1>
      
      <div className="movies__content">
        <Row title="Top Rated" fetchUrl={requests.fetchTopRated} isLargeRow />
        <Row title="Action Movies" fetchUrl={requests.fetchActionMovies} />
        <Row title="Comedy Movies" fetchUrl={requests.fetchComedyMovies} />
        <Row title="Horror Movies" fetchUrl={requests.fetchHorrorMovies} />
        <Row title="Romance Movies" fetchUrl={requests.fetchRomanceMovies} />
        <Row title="Documentaries" fetchUrl={requests.fetchDocumentaries} />
      </div>
    </motion.div>
  );
}

export default Movies;
