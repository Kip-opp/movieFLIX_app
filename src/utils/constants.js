export const IMAGE_BASE_URL = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;

export const truncate = (string, n) => {
  return string?.length > n ? string.substr(0, n - 1) + '...' : string;
};
