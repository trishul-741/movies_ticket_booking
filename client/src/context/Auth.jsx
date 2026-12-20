import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, bootstrap } from '../services/api';
const Auth = createContext();
export const useAuth = () => useContext(Auth);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  useEffect(() => {
    bootstrap()
      .then(() =>
        api
          .get('/auth/me')
          .then((r) => setUser(r.data.data))
          .catch((e) => {
            if (e.response?.status !== 401) throw e;
          }),
      )
      .catch(() =>
        setError(
          'Cannot reach CineSeat. Check that the API is running, then reload.',
        ),
      )
      .finally(() => setLoading(false));
  }, []);
  return (
    <Auth.Provider value={{ user, setUser, loading, error }}>
      {children}
    </Auth.Provider>
  );
}
