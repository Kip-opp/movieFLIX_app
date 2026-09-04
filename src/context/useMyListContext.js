import { createContext, useContext } from 'react';

export const MyListContext = createContext(null);

export function useMyListContext() {
  const ctx = useContext(MyListContext);
  if (!ctx) {
    throw new Error('useMyListContext must be used within a MyListProvider');
  }
  return ctx;
}