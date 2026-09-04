import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './Navbar.css';

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef(null);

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
          <li><Link to="/" end className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>Home</Link></li>
          <li><Link to="/movies" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>Movies</Link></li>
          <li><Link to="/tv-shows" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>TV Shows</Link></li>
          <li><Link to="/my-list" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>My List</Link></li>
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
          <button className="navbar__avatar" aria-label="Account">
            <span>K</span>
          </button>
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