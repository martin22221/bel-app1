import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

// Връща { user, loading, login, logout }
export function useAuth() {
  return useContext(AuthContext);
}
