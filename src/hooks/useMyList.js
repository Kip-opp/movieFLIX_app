import { useState, useEffect } from 'react';

function useMyList() {
  const [myList, setMyList] = useState(() => {
    try {
      const saved = localStorage.getItem('myList');
      const records = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(records)) return [];
      return records.flatMap((item) => {
        if (!item || typeof item !== 'object' || !/^\d+$/.test(String(item.id))) return [];
        if (!['movie', 'tv'].includes(item.media_type)) return [];
        return [{ ...item, id: Number(item.id) }];
      });
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('myList', JSON.stringify(myList));
    } catch {
      // Keep the in-memory list usable when browser storage is unavailable.
    }
  }, [myList]);

  const addToList = (item) => {
    if (!item || !['movie', 'tv'].includes(item.media_type) || !/^\d+$/.test(String(item.id))) return;
    setMyList((prev) => {
      if (prev.find((saved) => saved.id === Number(item.id) && saved.media_type === item.media_type)) {
        return prev; // Already in list
      }
      return [...prev, { ...item, id: Number(item.id) }];
    });
  };

  const removeFromList = (mediaType, id) => {
    setMyList((prev) => prev.filter((item) => !(item.id === Number(id) && item.media_type === mediaType)));
  };

  const isInList = (mediaType, id) => {
    return myList.some((item) => item.id === Number(id) && item.media_type === mediaType);
  };

  return { myList, addToList, removeFromList, isInList };
}

export default useMyList;
