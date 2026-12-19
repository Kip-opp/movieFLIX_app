import Banner from '../components/Banner';
import Row from '../components/Row';
import Recommendations from '../components/Recommendations';
import requests from '../utils/requests';
import './Home.css';

const ROWS = [
  { title: 'Trending This Week', url: requests.trending, variant: 'backdrop', accent: '#ff4d5d' },
  { title: 'Top Rated', url: requests.collections.topRated, variant: 'poster', accent: '#ffd166' },
  { title: 'Netflix Originals', url: requests.collections.netflixOriginals, variant: 'backdrop', accent: '#ff4d5d' },
  { title: 'Action', url: requests.collections.action, variant: 'backdrop', accent: '#06d6a0' },
  { title: 'Comedy', url: requests.collections.comedy, variant: 'backdrop', accent: '#f4a261' },
  { title: 'Horror', url: requests.collections.horror, variant: 'backdrop', accent: '#9b5de5' },
  { title: 'Romance', url: requests.collections.romance, variant: 'backdrop', accent: '#ff85a1' },
  { title: 'Documentaries', url: requests.collections.documentary, variant: 'backdrop', accent: '#118ab2' },
];

function Home() {
  const renderRow = (row) => (
    <Row
      key={row.title}
      title={row.title}
      fetchUrl={row.url}
      variant={row.variant}
      accent={row.accent}
    />
  );

  return (
    <div className="home">
      <Banner />
      <div className="home__rail">
        {ROWS.slice(0, 3).map(renderRow)}
        <Recommendations />
        {ROWS.slice(3).map(renderRow)}
      </div>
    </div>
  );
}

export default Home;
