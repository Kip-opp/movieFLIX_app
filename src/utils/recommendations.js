function isValidTitle(item) {
  const rawId = String(item?.id ?? '');
  const title = item?.title || item?.name;
  return ['movie', 'tv'].includes(item?.media_type)
    && /^[1-9]\d{0,9}$/.test(rawId)
    && typeof title === 'string'
    && Boolean(title.trim());
}

export function recommendationKey(item) {
  return `${item.media_type}:${Number(item.id)}`;
}

function titleOf(item) {
  return item?.title || item?.name || 'this title';
}

function validGenreIds(item) {
  const fromObjects = Array.isArray(item?.genres)
    ? item.genres.map((genre) => genre?.id)
    : [];
  const source = fromObjects.length ? fromObjects : item?.genre_ids;
  return new Set((Array.isArray(source) ? source : [])
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0));
}

function feedbackEntries(feedback) {
  if (!feedback || typeof feedback !== 'object' || Array.isArray(feedback)) return [];
  return Object.entries(feedback).flatMap(([key, value]) => {
    if (!/^(movie|tv):[1-9]\d{0,9}$/.test(key)) return [];
    if (!value || !['more', 'not'].includes(value.preference)) return [];
    const [media_type, rawId] = key.split(':');
    const genreIds = Array.isArray(value.genreIds)
      ? value.genreIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
      : [];
    return [{ key, media_type, id: Number(rawId), preference: value.preference, genreIds }];
  });
}

function sourceRecords(candidate, savedByKey) {
  if (!Array.isArray(candidate.recommendation_sources)) return [];
  return candidate.recommendation_sources.flatMap((source) => {
    if (source?.seed_media_type !== candidate.media_type || !Number.isInteger(source.seed_id)) return [];
    const seed = savedByKey.get(`${source.seed_media_type}:${source.seed_id}`);
    if (!seed || !Number.isInteger(source.rank) || source.rank < 1) return [];
    return [{ seed, rank: source.rank }];
  });
}

function genreMatches(candidate, savedTitles) {
  const candidateGenres = validGenreIds(candidate);
  return savedTitles.map((saved) => {
    const savedGenres = validGenreIds(saved);
    const ids = [...candidateGenres].filter((id) => savedGenres.has(id));
    const names = Array.isArray(saved.genres)
      ? [...new Set(saved.genres
        .filter((genre) => ids.includes(Number(genre?.id)) && typeof genre?.name === 'string')
        .map((genre) => genre.name))]
      : [];
    return { saved, ids, names };
  }).filter((match) => match.ids.length > 0)
    .sort((a, b) => b.ids.length - a.ids.length || titleOf(a.saved).localeCompare(titleOf(b.saved)));
}

function explanation(candidate, sources, savedMatches, feedbackMatches, isFallback) {
  if (savedMatches.length > 0) {
    const match = savedMatches[0];
    const genres = match.names.length ? match.names.join(' and ') : `${match.ids.length} TMDB genre${match.ids.length === 1 ? '' : 's'}`;
    return `Shares ${genres} with ${titleOf(match.saved)}, which you saved.`;
  }
  if (feedbackMatches.more > 0) {
    return 'Shares TMDB genres with a title you marked “More like this.”';
  }
  if (feedbackMatches.not > 0) {
    return 'Ranks lower because it shares TMDB genres with a title you marked “Not for me.”';
  }
  if (sources.length > 0) {
    const names = [...new Set(sources.map(({ seed }) => titleOf(seed)))].slice(0, 2);
    return `TMDB recommends this based on ${names.join(' and ')}.`;
  }
  if (isFallback && Number.isInteger(candidate.fallback_rank)) {
    return 'Trending on TMDB this week.';
  }
  return null;
}

export function rankRecommendations({ candidates = [], saved = [], feedback = {}, fallback = false, limit = 12 } = {}) {
  const validSaved = saved.filter(isValidTitle);
  const savedByKey = new Map(validSaved.map((item) => [recommendationKey(item), item]));
  const savedKeys = new Set(savedByKey.keys());
  const preferences = feedbackEntries(feedback);
  const seen = new Set();

  return candidates
    .filter(isValidTitle)
    .filter((candidate) => {
      const key = recommendationKey(candidate);
      if (savedKeys.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .flatMap((candidate) => {
      const key = recommendationKey(candidate);
      const exactFeedback = preferences.find((item) => item.key === key);
      if (exactFeedback?.preference === 'not') return [];

      const sources = sourceRecords(candidate, savedByKey);
      const sameTypeSaved = validSaved.filter((item) => item.media_type === candidate.media_type);
      const savedMatches = genreMatches(candidate, sameTypeSaved);
      const candidateGenres = validGenreIds(candidate);
      const feedbackMatches = preferences
        .filter((item) => item.media_type === candidate.media_type)
        .reduce((matches, item) => {
          const overlap = item.genreIds.filter((id) => candidateGenres.has(id)).length;
          if (item.preference === 'more') matches.more += overlap;
          else matches.not += overlap;
          return matches;
        }, { more: 0, not: 0 });

      const recommendationScore = sources.length > 0
        ? sources.reduce((score, source) => score + (100 / (source.rank + 1)), 0)
        : Number.isInteger(candidate.fallback_rank) && candidate.fallback_rank > 0
          ? 20 / candidate.fallback_rank
          : 0;
      const genreScore = savedMatches.reduce((score, match) => score + match.ids.length * 12, 0);
      const feedbackScore = (exactFeedback?.preference === 'more' ? 45 : 0)
        + feedbackMatches.more * 12
        - feedbackMatches.not * 20;
      const score = recommendationScore + genreScore + feedbackScore;
      const why = explanation(candidate, sources, savedMatches, feedbackMatches, fallback);
      if (!why) return [];
      return [{
        ...candidate,
        recommendation_score: score,
        recommendation_why: why,
      }];
    })
    .sort((a, b) => b.recommendation_score - a.recommendation_score
      || (a.recommendation_sources?.[0]?.rank || a.fallback_rank || Infinity)
        - (b.recommendation_sources?.[0]?.rank || b.fallback_rank || Infinity)
      || titleOf(a).localeCompare(titleOf(b))
      || Number(a.id) - Number(b.id))
    .slice(0, Math.max(0, limit));
}
