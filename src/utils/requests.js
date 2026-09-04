const API_BASE = '/api/tmdb';

function encode(value) {
  return encodeURIComponent(String(value));
}

const requests = {
  trending: `${API_BASE}/trending`,
  collections: {
    topRated: `${API_BASE}/discover?collection=top_rated`,
    netflixOriginals: `${API_BASE}/discover?collection=netflix_originals`,
    action: `${API_BASE}/discover?collection=action`,
    comedy: `${API_BASE}/discover?collection=comedy`,
    horror: `${API_BASE}/discover?collection=horror`,
    romance: `${API_BASE}/discover?collection=romance`,
    documentary: `${API_BASE}/discover?collection=documentary`,
  },
  movieDetails: (id) => `${API_BASE}/movie/${encode(id)}`,
  movieVideos: (id) => `${API_BASE}/movie/${encode(id)}/videos`,
  search: (query, page = 1) =>
    `${API_BASE}/search?q=${encode(query)}&page=${encode(page)}`,
};

export default requests;