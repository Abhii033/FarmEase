import { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser as loginRequest,
  registerUser as registerRequest,
} from '../services/authService';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'farmease_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [loading, setLoading] = useState(Boolean(token));
  const [sessionRetryCount, setSessionRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      if (!token) {
        setUser(null);
        setAuthError('');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const data = await fetchCurrentUser();
        if (isMounted) {
          setUser(data.user);
          setAuthError('');
        }
      } catch (err) {
        if (isMounted && err.status === 401) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
          setAuthError('');
        } else if (isMounted) {
          setAuthError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      isMounted = false;
    };
  }, [token, sessionRetryCount]);

  function retrySession() {
    setAuthError('');
    setLoading(true);
    setSessionRetryCount((count) => count + 1);
  }

  async function login(credentials) {
    const data = await loginRequest(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthError('');
    return data.user;
  }

  async function register(formData) {
    const data = await registerRequest(formData);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthError('');
    return data.user;
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setAuthError('');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authError,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        retrySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
