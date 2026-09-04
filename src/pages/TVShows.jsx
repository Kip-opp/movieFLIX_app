import Row from '../components/Row';
import requests from '../utils/requests';
import './TVShows.css';

function TVShows() {
  return (
    <div className="tv-shows">
      <header className="tv-shows__header">
        <p className="tv-shows__eyebrow">Catalog · Series</p>
        <h1 className="tv-shows__title">TV Shows</h1>
        <p className="tv-shows__lede">
          Originals and trending series, served through our edge-cached proxy.
        </p>
      </header>

      <div className="tv-shows__content">
        <Row
          title="Netflix Originals"
          fetchUrl={requests.collections.netflixOriginals}
          variant="backdrop"
          accent="#ff4d5d"
        />
        <Row
          title="Trending This Week"
          fetchUrl={requests.trending}
          variant="backdrop"
          accent="#06d6a0"
        />
      </div>
    </div>
  );
}

export default TVShows;