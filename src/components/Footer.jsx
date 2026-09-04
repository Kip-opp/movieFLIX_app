import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <span className="footer__mark">M</span>
          <div>
            <p className="footer__name">MovieFlix</p>
            <p className="footer__tagline">Streaming-style discovery · Built with React & TMDB</p>
          </div>
        </div>

        <nav className="footer__nav" aria-label="Footer">
          <Link to="/" className="footer__link">Home</Link>
          <Link to="/movies" className="footer__link">Movies</Link>
          <Link to="/tv-shows" className="footer__link">TV Shows</Link>
          <Link to="/my-list" className="footer__link">My List</Link>
        </nav>

        <div className="footer__legal">
          <p>© {new Date().getFullYear()} MovieFlix. All trademarks belong to their respective owners.</p>
          <p className="footer__attr">
            This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;