import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import requests from '../utils/requests';
import { IMAGE_BASE_URL, truncate } from '../utils/constants';
import './Banner.css';

function Banner() {
  const [movie, setMovie] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(requests.fetchNetflixOriginals);
        const movies = response.data.results;
        setMovie(movies[Math.floor(Math.random() * movies.length)]);
      } catch (error) {
        console.error('Error fetching banner:', error);
      }
    };

    fetchData();
  }, []);

  if (!movie) return <div className="banner--loading">Loading...</div>;

  return (
    <motion.header
      className="banner"
      style={{
        backgroundSize: 'cover',
        backgroundImage: `url(${IMAGE_BASE_URL}${movie.backdrop_path})`,
        backgroundPosition: 'center center',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
    >
      <div className="banner__contents">
        <motion.h1 
          className="banner__title"
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        >
          {movie?.title || movie?.name || movie?.original_name}
        </motion.h1>

        <motion.div 
          className="banner__buttons"
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          <button className="banner__button">Play</button>
          <button className="banner__button">My List</button>
        </motion.div>

        <motion.p 
          className="banner__description"
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.8 }}
        >
          {truncate(movie?.overview, 150)}
        </motion.p>
      </div>

      <div className="banner--fadeBottom" />
    </motion.header>
  );
}

export default Banner;
