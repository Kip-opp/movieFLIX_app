export const IMAGE_BASE_URL =
  import.meta.env.VITE_TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p';

export const POSTER_SIZE = 'w342';
export const BACKDROP_SIZE = 'w1280';
export const PROFILE_SIZE = 'w185';

export function posterUrl(path, size = POSTER_SIZE) {
  if (!path) return null;
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function backdropUrl(path, size = BACKDROP_SIZE) {
  if (!path) return null;
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function profileUrl(path, size = PROFILE_SIZE) {
  if (!path) return null;
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function truncate(string, n = 150) {
  if (!string) return '';
  return string.length > n ? `${string.slice(0, n - 1).trimEnd()}…` : string;
}