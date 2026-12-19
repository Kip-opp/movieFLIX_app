import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { MyListProvider } from './context/MyListContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Movies from './pages/Movies';
import TVShows from './pages/TVShows';
import MyList from './pages/MyList';
import MovieDetail from './pages/MovieDetail';
import Search from './pages/Search';
import GenrePage from './pages/GenrePage';
import GenreDirectory from './pages/GenreDirectory';
import './App.css';

function NotFound() {
  return (
    <div className="not-found">
      <p className="not-found__eyebrow">404 · Lost in the reel</p>
      <h1 className="not-found__title">This title doesn't exist.</h1>
      <Link to="/" className="not-found__cta">Take me home</Link>
    </div>
  );
}

function App() {
  return (
    <MyListProvider>
      <BrowserRouter>
        <div className="app">
          <Navbar />
          <main className="app__main">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/movies" element={<Movies />} />
              <Route path="/tv-shows" element={<TVShows />} />
              <Route path="/my-list" element={<MyList />} />
              <Route path="/search" element={<Search />} />
              <Route path="/genres" element={<GenreDirectory />} />
              <Route path="/genres/:mediaType/:genreId" element={<GenrePage />} />
              <Route path="/title/:mediaType/:id" element={<MovieDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </MyListProvider>
  );
}

export default App;
