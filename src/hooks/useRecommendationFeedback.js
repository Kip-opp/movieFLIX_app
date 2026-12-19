import { useEffect, useState } from 'react';
import { recommendationKey } from '../utils/recommendations';
import { parseRecommendationFeedback } from '../utils/recommendationFeedback';

const STORAGE_KEY = 'movieflix.recommendation-feedback.v1';

function readFeedback() {
  try {
    return parseRecommendationFeedback(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function useRecommendationFeedback() {
  const [feedback, setFeedback] = useState(readFeedback);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(feedback));
    } catch {
      // Feedback remains usable for this session if browser storage is unavailable.
    }
  }, [feedback]);

  const setPreference = (item, preference) => {
    if (!item || !['movie', 'tv'].includes(item.media_type)
      || !/^[1-9]\d{0,9}$/.test(String(item.id))
      || !['more', 'not'].includes(preference)) return;
    const key = recommendationKey(item);
    setFeedback((current) => {
      if (current[key]?.preference === preference) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      const genreIds = Array.isArray(item.genre_ids)
        ? [...new Set(item.genre_ids.map(Number)
          .filter((id) => Number.isInteger(id) && id > 0))].slice(0, 30)
        : [];
      return { ...current, [key]: { preference, genreIds } };
    });
  };

  const clearFeedback = () => setFeedback({});

  return { feedback, setPreference, clearFeedback, hasFeedback: Object.keys(feedback).length > 0 };
}

export default useRecommendationFeedback;
