import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Evaluator, Role } from '../types';

interface AuthContextType {
  user: User | null;
  evaluator: Evaluator | null;
  role: Role;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  quickSwitch: (target: 'admin' | string) => Promise<void>;
  updateProfile: (profileData: any) => Promise<{ success: boolean; error?: string; user?: User }>;
  refreshUser: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  evaluator: null,
  role: 'admin',
  login: async () => false,
  logout: () => {},
  quickSwitch: async () => {},
  updateProfile: async () => ({ success: false, error: 'Not implemented' }),
  refreshUser: async () => {},
  loading: true
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('losi_user_cache');
      if (!cached) return null;
      const u = JSON.parse(cached);
      if (u?.email) {
        const savedAvatar = localStorage.getItem(`losi_avatar_${u.email.toLowerCase()}`);
        if (savedAvatar) {
          u.avatar = savedAvatar;
        }
      }
      return u;
    } catch {
      return null;
    }
  });
  const [evaluator, setEvaluator] = useState<Evaluator | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSession = async () => {
    try {
      const token = localStorage.getItem('losi_auth_token');
      if (!token) {
        setUser(null);
        setEvaluator(null);
        setLoading(false);
        return;
      }
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        let activeUser = data.user;
        if (activeUser?.email) {
          const emailKey = activeUser.email.toLowerCase();
          const savedAvatar = localStorage.getItem(`losi_avatar_${emailKey}`);
          if (!activeUser.avatar && savedAvatar) {
            activeUser = { ...activeUser, avatar: savedAvatar };
            // Sync saved avatar back to server
            fetch('/api/profile', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({ avatar: savedAvatar })
            }).catch(() => {});
          } else if (activeUser.avatar) {
            localStorage.setItem(`losi_avatar_${emailKey}`, activeUser.avatar);
          }
          localStorage.setItem('losi_user_cache', JSON.stringify(activeUser));
        }
        setUser(activeUser);
        setEvaluator(data.evaluator || null);
      } else {
        localStorage.removeItem('losi_auth_token');
        localStorage.removeItem('losi_user_cache');
        setUser(null);
        setEvaluator(null);
      }
    } catch (err) {
      console.error('Session load error:', err);
      setUser(null);
      setEvaluator(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const login = async (email: string, password?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('losi_auth_token', data.token);
        let activeUser = data.user;
        if (activeUser?.email) {
          const emailKey = activeUser.email.toLowerCase();
          const savedAvatar = localStorage.getItem(`losi_avatar_${emailKey}`);
          if (!activeUser.avatar && savedAvatar) {
            activeUser = { ...activeUser, avatar: savedAvatar };
            // Sync avatar back to server
            fetch('/api/profile', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${data.token}`
              },
              body: JSON.stringify({ avatar: savedAvatar })
            }).catch(() => {});
          } else if (activeUser.avatar) {
            localStorage.setItem(`losi_avatar_${emailKey}`, activeUser.avatar);
          }
          localStorage.setItem('losi_user_cache', JSON.stringify(activeUser));
        }
        setUser(activeUser);
        setEvaluator(data.evaluator || null);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Login error:', err);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('losi_auth_token');
    localStorage.removeItem('losi_user_cache');
    // Note: Retain user's custom avatar in localStorage (`losi_avatar_${email}`) so it survives logout and relogin
    setUser(null);
    setEvaluator(null);
  };

  const quickSwitch = async (target: 'admin' | string) => {
    // Security Guard: Only administrator can simulate or switch roles
    if (user?.role !== 'admin') {
      console.warn('Access denied: Evaluators cannot switch accounts or toggle between users.');
      return;
    }
    if (target === 'admin') {
      const adminEmail = localStorage.getItem('losi_admin_email') || 'admin@losijordan.gov.jo';
      await login(adminEmail, 'Admin@2026');
    } else {
      if (user?.email) {
        localStorage.setItem('losi_admin_email', user.email);
      }
      await login(target, 'Evaluator@2026');
    }
  };

  const updateProfile = async (profileData: any): Promise<{ success: boolean; error?: string; user?: User }> => {
    try {
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(profileData)
      });

      const contentType = res.headers.get('content-type') || '';
      let data: any = {};
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        return {
          success: false,
          error: `Server error (${res.status}): ${text.replace(/<[^>]+>/g, '').trim().slice(0, 120) || 'Internal server error'}`
        };
      }

      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to update profile' };
      }
      if (data.user) {
        let activeUser = data.user;
        if (activeUser?.email) {
          const emailKey = activeUser.email.toLowerCase();
          if (activeUser.avatar) {
            localStorage.setItem(`losi_avatar_${emailKey}`, activeUser.avatar);
          } else if (profileData.avatar === '') {
            localStorage.removeItem(`losi_avatar_${emailKey}`);
          }
          localStorage.setItem('losi_user_cache', JSON.stringify(activeUser));
        }
        setUser(activeUser);
      }
      if (data.evaluator) {
        setEvaluator(data.evaluator);
      }
      window.dispatchEvent(new CustomEvent('losi-data-changed'));
      return { success: true, user: data.user };
    } catch (err: any) {
      console.error('Update profile error:', err);
      return { success: false, error: err.message || 'Network error occurred while updating profile' };
    }
  };

  const refreshUser = async () => {
    await fetchSession();
  };

  return (
    <AuthContext.Provider value={{
      user,
      evaluator,
      role: user?.role || 'admin',
      login,
      logout,
      quickSwitch,
      updateProfile,
      refreshUser,
      loading
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
