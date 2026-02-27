import { useState, useEffect } from 'react';

function useMyList() {
  const [myList, setMyList] = useState(() => {
    const saved = localStorage.getItem('myList');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('myList', JSON.stringify(myList));
  }, [myList]);

  const addToList = (movie) => {
    setMyList((prev) => {
      if (prev.find((item) => item.id === movie.id)) {
        return prev; // Already in list
      }
      return [...prev, movie];
    });
  };

  const removeFromList = (id) => {
    setMyList((prev) => prev.filter((item) => item.id !== id));
  };

  const isInList = (id) => {
    return myList.some((item) => item.id === id);
  };

  return { myList, addToList, removeFromList, isInList };
}

export default useMyList;
