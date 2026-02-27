import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import './Navbar.css';

function Navbar() {
  const [show, setShow] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setShow(true);
      } else {
        setShow(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${searchQuery}`);
    }
  };

  return (
    <motion.nav 
      className={`navbar ${show && 'navbar--black'}`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="navbar__contents">
        <div className="navbar__left">
          <Link to="/">
            <img
              className="navbar__logo"
              src="https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg"
              alt="MovieFlix"
            />
          </Link>

          <Link to="/" className="navbar__link">Home</Link>
          <Link to="/movies" className="navbar__link">Movies</Link>
          <Link to="/tv-shows" className="navbar__link">TV Shows</Link>
          <Link to="/my-list" className="navbar__link">My List</Link>
        </div>

        <div className="navbar__right">
          <form onSubmit={handleSearch} className="navbar__search">
            <input
              type="text"
              placeholder="Search movies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="navbar__search-input"
            />
          </form>
          <img
            className="navbar__avatar"
            src="https://i.pravatar.cc/150?img=12"
            alt="User Avatar"
          />
        </div>
      </div>
    </motion.nav>
  );
}

export default Navbar;
