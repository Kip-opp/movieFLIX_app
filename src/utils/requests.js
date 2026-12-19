const API_BASE = '/api/tmdb';
const AI_API_BASE = '/api/ai';

function encode(value) {
  return encodeURIComponent(String(value));
}

const requests = {
  trending: `${API_BASE}/trending`,
  collections: {
    topRated: `${API_BASE}/discover?collection=top_rated`,
    netflixOriginals: `${API_BASE}/discover?collection=netflix_originals`,
    tvTrending: `${API_BASE}/discover?collection=tv_trending`,
    action: `${API_BASE}/discover?collection=action`,
    comedy: `${API_BASE}/discover?collection=comedy`,
    horror: `${API_BASE}/discover?collection=horror`,
    romance: `${API_BASE}/discover?collection=romance`,
    documentary: `${API_BASE}/discover?collection=documentary`,
  },
  genres: (mediaType) => `${API_BASE}/genres/${encode(mediaType)}`,
  genreCollection: (mediaType, genreId) =>
    `${API_BASE}/discover?mediaType=${encode(mediaType)}&genreId=${encode(genreId)}`,
  details: (mediaType, id) => ['movie', 'tv'].includes(mediaType)
    ? `${API_BASE}/${mediaType}/${encode(id)}` : `${API_BASE}/invalid-type`,
  videos: (mediaType, id) => ['movie', 'tv'].includes(mediaType)
    ? `${API_BASE}/${mediaType}/${encode(id)}/videos` : `${API_BASE}/invalid-type/videos`,
  preview: (mediaType, id, language = 'en') =>
    `/api/previews/${encode(mediaType)}/${encode(id)}?language=${encode(language)}`,
  aiSearch: `${AI_API_BASE}/search`,
  recommendations: `${API_BASE}/recommendations`,
  search: (query, page = 1) =>
    `${API_BASE}/search?q=${encode(query)}&page=${encode(page)}`,
};

export default requests;
