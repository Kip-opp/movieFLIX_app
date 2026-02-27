import { createContext, useContext } from 'react';
import useMyList from '../hooks/useMyList';

const MyListContext = createContext();

export const MyListProvider = ({ children }) => {
  const listData = useMyList();

  return (
    <MyListContext.Provider value={listData}>
      {children}
    </MyListContext.Provider>
  );
};

export const useMyListContext = () => {
  const context = useContext(MyListContext);
  if (!context) {
    throw new Error('useMyListContext must be used within MyListProvider');
  }
  return context;
};
