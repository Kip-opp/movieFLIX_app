import { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useFetch from '../hooks/useFetch';
import requests from '../utils/requests';
import './Navbar.css';

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [genreMenuOpen, setGenreMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { data: movieGenres, loading: movieGenresLoading, error: movieGenresError } = useFetch(requests.genres('movie'));
  const { data: tvGenres, loading: tvGenresLoading, error: tvGenresError } = useFetch(requests.genres('tv'));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 50);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!genreMenuOpen && !profileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setGenreMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [genreMenuOpen, profileMenuOpen]);

  const submit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    const params = new URLSearchParams({ q: trimmed });
    navigate(`/search?${params.toString()}`);
  };

  return (
    <motion.nav
      className={`navbar ${scrolled ? 'navbar--solid' : ''}`}
      initial={{ y: -72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand" aria-label="MovieFlix home">
          <span className="navbar__brand-mark">M</span>
          <span className="navbar__brand-word">MovieFlix</span>
        </Link>

        <ul className="navbar__nav">
          <li><NavLink to="/" end className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>Home</NavLink></li>
          <li><NavLink to="/movies" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>Movies</NavLink></li>
          <li><NavLink to="/tv-shows" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>TV Shows</NavLink></li>
          <li className="navbar__menu-wrap">
            <button
              className={`navbar__link navbar__menu-trigger ${genreMenuOpen ? 'is-active' : ''}`}
              type="button"
              aria-expanded={genreMenuOpen}
              aria-haspopup="true"
              onClick={() => {
                setGenreMenuOpen((value) => !value);
                setProfileMenuOpen(false);
              }}
            >Genres</button>
            {genreMenuOpen ? (
              <div className="navbar__dropdown navbar__genre-dropdown">
                <div className="navbar__genre-column">
                  <h2>Movies</h2>
                  {movieGenresLoading ? <p role="status">Loading…</p> : null}
                  {movieGenresError ? <p role="alert">Genres unavailable</p> : null}
                  {movieGenres.map((genre) => (
                    <Link key={genre.id} to={`/genres/movie/${genre.id}`} onClick={() => setGenreMenuOpen(false)}>{genre.name}</Link>
                  ))}
                </div>
                <div className="navbar__genre-column">
                  <h2>TV Shows</h2>
                  {tvGenresLoading ? <p role="status">Loading…</p> : null}
                  {tvGenresError ? <p role="alert">Genres unavailable</p> : null}
                  {tvGenres.map((genre) => (
                    <Link key={genre.id} to={`/genres/tv/${genre.id}`} onClick={() => setGenreMenuOpen(false)}>{genre.name}</Link>
                  ))}
                </div>
              </div>
            ) : null}
          </li>
        </ul>

        <div className="navbar__tools">
          <button
            className="navbar__icon-btn"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle search"
            aria-expanded={open}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
          <div className="navbar__menu-wrap navbar__profile-wrap">
          <button
            className="navbar__avatar"
            aria-label="Profile menu"
            aria-expanded={profileMenuOpen}
            aria-haspopup="true"
            onClick={() => {
              setProfileMenuOpen((value) => !value);
              setGenreMenuOpen(false);
            }}
          >
            <span>K</span>
          </button>
          {profileMenuOpen ? (
            <div className="navbar__dropdown navbar__profile-dropdown">
              <h2>Profile</h2>
              <p>Saved on this browser</p>
              <Link to="/my-list" onClick={() => setProfileMenuOpen(false)}>My List</Link>
            </div>
          ) : null}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.form
            className="navbar__search"
            onSubmit={submit}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            role="search"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              name="q"
              autoComplete="off"
              placeholder="Search films, series, people…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="navbar__search-input"
              aria-label="Search movies"
            />
            <button type="submit" className="navbar__search-submit" disabled={!query.trim()}>
              Search
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}

export default Navbar;
