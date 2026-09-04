import useMyList from '../hooks/useMyList';
import { MyListContext } from './useMyListContext';

export function MyListProvider({ children }) {
  const value = useMyList();
  return (
    <MyListContext.Provider value={value}>
      {children}
    </MyListContext.Provider>
  );
}