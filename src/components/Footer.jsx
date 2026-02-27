import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer__content">
        <div className="footer__social">
          <span className="footer__social-icon">📘</span>
          <span className="footer__social-icon">🐦</span>
          <span className="footer__social-icon">📸</span>
          <span className="footer__social-icon">▶️</span>
        </div>

        <div className="footer__links">
          <a href="#" className="footer__link">Audio Description</a>
          <a href="#" className="footer__link">Help Center</a>
          <a href="#" className="footer__link">Gift Cards</a>
          <a href="#" className="footer__link">Media Center</a>
          <a href="#" className="footer__link">Investor Relations</a>
          <a href="#" className="footer__link">Jobs</a>
          <a href="#" className="footer__link">Terms of Use</a>
          <a href="#" className="footer__link">Privacy</a>
          <a href="#" className="footer__link">Legal Notices</a>
          <a href="#" className="footer__link">Cookie Preferences</a>
          <a href="#" className="footer__link">Corporate Information</a>
          <a href="#" className="footer__link">Contact Us</a>
        </div>

        <p className="footer__copyright">
          © 2026 MovieFlix. Built with React & TMDB API.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
