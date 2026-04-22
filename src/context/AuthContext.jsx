import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'gohelp_token';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [booting, setBooting] = useState(Boolean(getStoredToken()));
  const [savingLocation, setSavingLocation] = useState(false);

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setNotifications([]);
    setBooting(false);
  }

  async function refreshNotifications(activeToken = token) {
    if (!activeToken) {
      setNotifications([]);
      return [];
    }

    const data = await apiFetch('/notifications', activeToken);
    setNotifications(data.notifications || []);
    return data.notifications || [];
  }

  async function authenticate(endpoint, payload) {
    const data = await apiFetch(endpoint, undefined, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    await refreshNotifications(data.token);
    return data.user;
  }

  async function login(payload) {
    return authenticate('/auth/login', payload);
  }

  async function signup(payload) {
    return authenticate('/auth/signup', payload);
  }

  async function updateLocation(payload) {
    if (!token) return null;
    setSavingLocation(true);
    try {
      const data = await apiFetch('/auth/me/location', token, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setUser(data.user);
      return data.user;
    } finally {
      setSavingLocation(false);
    }
  }

  async function markNotificationRead(notificationId) {
    if (!token) return null;
    const data = await apiFetch(`/notifications/${notificationId}/read`, token, {
      method: 'PATCH',
    });
    setNotifications((current) =>
      current.map((item) => (item.id === data.notification.id ? data.notification : item))
    );
    return data.notification;
  }

  async function logout() {
    clearSession();
  }

  useEffect(() => {
    const hydrate = async () => {
      const storedToken = getStoredToken();
      if (!storedToken) {
        setBooting(false);
        return;
      }

      try {
        const data = await apiFetch('/auth/me', storedToken);
        setToken(storedToken);
        setUser(data.user);
        await refreshNotifications(storedToken);
      } catch {
        clearSession();
      } finally {
        setBooting(false);
      }
    };

    hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    const tick = async () => {
      try {
        const data = await apiFetch('/notifications', token);
        if (active) {
          setNotifications(data.notifications || []);
        }
      } catch {
        // polling is best-effort
      }
    };

    tick();
    const interval = setInterval(tick, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        notifications,
        unreadCount,
        booting,
        savingLocation,
        login,
        signup,
        logout,
        updateLocation,
        refreshNotifications,
        markNotificationRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}

