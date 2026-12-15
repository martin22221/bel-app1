import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { AuthContext } from '../hooks/useAuth.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => localStorage.getItem('token') !== null);

  // При зареждане проверява дали запазеният токен още е валиден
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Ако междувременно някой е влязъл или излязъл, отговорът вече не важи
    const isCurrent = () => localStorage.getItem('token') === token;

    api
      .me()
      .then((data) => {
        if (isCurrent()) setUser(data.user);
      })
      .catch(() => {
        if (isCurrent()) localStorage.removeItem('token');
      })
      .finally(() => setLoading(false));
  }, []);

  function login(token, newUser) {
    localStorage.setItem('token', token);
    setUser(newUser);
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  return <AuthContext value={{ user, loading, login, logout }}>{children}</AuthContext>;
}
