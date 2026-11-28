import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Evaluator, Role } from '../types';

interface AuthContextType {
  user: User | null;
  evaluator: Evaluator | null;
  role: Role;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  quickSwitch: (target: 'admin' | string) => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  evaluator: null,
  role: 'admin',
  login: async () => false,
  logout: () => {},
  quickSwitch: async () => {},
  loading: true
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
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
        setUser(data.user);
        setEvaluator(data.evaluator || null);
      } else {
        localStorage.removeItem('losi_auth_token');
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
        setUser(data.user);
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

  return (
    <AuthContext.Provider value={{
      user,
      evaluator,
      role: user?.role || 'admin',
      login,
      logout,
      quickSwitch,
      loading
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
