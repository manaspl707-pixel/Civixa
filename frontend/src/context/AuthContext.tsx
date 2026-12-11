import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import type { CitizenProfile, User, UserPreferences } from '../types';
import type { Lang } from '../i18n/translations';

interface AuthContextValue {
  user: User | null;
  profile: CitizenProfile | null;
  preferences: UserPreferences | null;
  lang: Lang;
  loading: boolean;
  setLang: (lang: Lang) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    full_name: string;
    state?: string;
    occupation?: string;
    language?: Lang;
  }) => Promise<void>;
  enterDemo: (persona?: 'student' | 'farmer' | 'professional') => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [lang, setLangState] = useState<Lang>(
    () => (localStorage.getItem('civixa_lang') as Lang) || 'en'
  );
  const [loading, setLoading] = useState(true);

  const applyBundle = useCallback(
    (data: { user: User | null; profile: CitizenProfile | null; preferences: UserPreferences | null }) => {
      setUser(data.user);
      setProfile(data.profile);
      setPreferences(data.preferences);
      const serverLang = data.preferences?.language || data.profile?.language;
      if (serverLang === 'en' || serverLang === 'hi') {
        setLangState(serverLang);
        localStorage.setItem('civixa_lang', serverLang);
      }
    },
    []
  );

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{
        user: User;
        profile: CitizenProfile;
        preferences: UserPreferences;
      }>('/api/auth/me');
      applyBundle(data);
    } catch {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
      setPreferences(null);
    } finally {
      setLoading(false);
    }
  }, [applyBundle]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{
      token: string;
      user: User;
      profile: CitizenProfile;
      preferences: UserPreferences;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    applyBundle(data);
  };

  const register = async (payload: {
    email: string;
    password: string;
    full_name: string;
    state?: string;
    occupation?: string;
    language?: Lang;
  }) => {
    const data = await apiFetch<{
      token: string;
      user: User;
      profile: CitizenProfile;
      preferences: UserPreferences;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    applyBundle(data);
  };

  const enterDemo = async (persona: 'student' | 'farmer' | 'professional' = 'student') => {
    const data = await apiFetch<{
      token: string;
      user: User;
      profile: CitizenProfile;
      preferences: UserPreferences;
    }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ persona }),
    });
    setAuthToken(data.token);
    applyBundle(data);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setPreferences(null);
  };

  const setLang = async (nextLang: Lang) => {
    setLangState(nextLang);
    localStorage.setItem('civixa_lang', nextLang);
    if (getAuthToken()) {
      try {
        const data = await apiFetch<{
          user: User;
          profile: CitizenProfile;
          preferences: UserPreferences;
        }>('/api/auth/preferences', {
          method: 'PUT',
          body: JSON.stringify({ language: nextLang }),
        });
        applyBundle(data);
      } catch {
        // Ignore preference sync error if offline
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, preferences, lang, loading, setLang, login, register, enterDemo, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
