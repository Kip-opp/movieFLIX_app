const CACHE_PREFIX = 'movieflix.tmdbCollection.v1:';
const MAX_ITEMS = 40;

function isTitle(item) {
  return item && Number.isInteger(item.id) && item.id > 0
    && ['movie', 'tv'].includes(item.media_type)
    && (typeof item.title === 'string' || typeof item.name === 'string');
}

function cacheKey(url) {
  return typeof url === 'string' && url.startsWith('/api/tmdb/') && url.length < 512
    ? `${CACHE_PREFIX}${url}`
    : null;
}

function getStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function readTmdbCollectionCache(url, storageValue) {
  const key = cacheKey(url);
  const storage = getStorage(storageValue);
  if (!key || !storage) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw || raw.length > 2_000_000) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTitle).slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function writeTmdbCollectionCache(url, items, storageValue) {
  const key = cacheKey(url);
  const storage = getStorage(storageValue);
  if (!key || !storage || !Array.isArray(items)) return;
  try {
    const validItems = items.filter(isTitle).slice(0, MAX_ITEMS);
    if (validItems.length) storage.setItem(key, JSON.stringify(validItems));
    else storage.removeItem(key);
  } catch {
    // Storage is optional; a quota or browser privacy error should not affect browsing.
  }
}
