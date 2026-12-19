const YOUTUBE_KEY = /^[A-Za-z0-9_-]{11}$/;

export function youtubeWatchUrl(key) {
  return typeof key === 'string' && YOUTUBE_KEY.test(key)
    ? `https://www.youtube.com/watch?v=${key}`
    : null;
}

export function getPreviewFallbackItems(items, selected) {
  if (!Array.isArray(items) || !selected) return [];
  return items.filter((item) => item
    && item.key !== selected.key
    && item.provider === 'youtube'
    && YOUTUBE_KEY.test(item.key || '')
    && ['Trailer', 'Teaser', 'Clip', 'Featurette'].includes(item.type));
}
