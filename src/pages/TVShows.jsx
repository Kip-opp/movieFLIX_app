import { motion } from 'framer-motion';
import Row from '../components/Row';
import requests from '../utils/requests';
import './TVShows.css';

function TVShows() {
  return (
    <motion.div
      className="tv-shows"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="tv-shows__title">TV Shows</h1>
      
      <div className="tv-shows__content">
        <Row title="Netflix Originals" fetchUrl={requests.fetchNetflixOriginals} isLargeRow />
        <Row title="Trending Now" fetchUrl={requests.fetchTrending} />
      </div>
    </motion.div>
  );
}

export default TVShows;
