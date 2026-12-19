export function parseRecommendationFeedback(raw) {
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  return Object.entries(parsed).reduce((feedback, [key, value]) => {
    if (!/^(movie|tv):[1-9]\d{0,9}$/.test(key)) return feedback;
    if (!value || !['more', 'not'].includes(value.preference)) return feedback;
    const genreIds = Array.isArray(value.genreIds)
      ? [...new Set(value.genreIds.map(Number)
        .filter((id) => Number.isInteger(id) && id > 0))].slice(0, 30)
      : [];
    feedback[key] = { preference: value.preference, genreIds };
    return feedback;
  }, {});
}
