import { GENRE_IDS, GENRE_NAMES } from '../tmdb/genreIds.js';

export { GENRE_IDS, GENRE_NAMES };

export function validateUserQuery(value) {
  if (typeof value !== 'string') return null;
  const query = value.trim();
  if (!query || query.length > 300) return null;
  return query;
}

export function validateIntent(value, currentYear = new Date().getFullYear()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { query, mediaType, genres, yearFrom, yearTo, language, minRuntime, maxRuntime } = value;
  if (typeof query !== 'string' || query.trim().length > 120) return null;
  if (!['movie', 'tv', 'both'].includes(mediaType)) return null;
  if (!Array.isArray(genres) || genres.length > 3) return null;
  if (genres.some((genre) => typeof genre !== 'string' || !GENRE_NAMES.includes(genre))) return null;

  const validYear = (year) => year === null || (
    Number.isInteger(year) && year >= 1888 && year <= currentYear + 5
  );
  const validRuntime = (runtime) => runtime === null || (
    Number.isInteger(runtime) && runtime >= 1 && runtime <= 300
  );
  if (!validYear(yearFrom) || !validYear(yearTo)) return null;
  if (yearFrom !== null && yearTo !== null && yearFrom > yearTo) return null;
  if (!validRuntime(minRuntime) || !validRuntime(maxRuntime)) return null;
  if (minRuntime !== null && maxRuntime !== null && minRuntime > maxRuntime) return null;
  if (language !== null && (typeof language !== 'string' || !/^[a-z]{2,3}$/i.test(language))) return null;

  const types = mediaType === 'both' ? ['movie', 'tv'] : [mediaType];
  const supportedGenres = genres.filter((genre) => types.some((type) => GENRE_IDS[type][genre]));
  const cleanQuery = query.trim();
  if (!cleanQuery && supportedGenres.length === 0 && yearFrom === null && yearTo === null
    && !language && minRuntime === null && maxRuntime === null) return null;

  return {
    query: cleanQuery,
    mediaType,
    genres: supportedGenres,
    yearFrom,
    yearTo,
    language: language?.toLowerCase() || null,
    minRuntime,
    maxRuntime,
  };
}
