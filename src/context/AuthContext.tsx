import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient, { ACTIVITY_KEY, IDLE_TIMEOUT_MS, markSessionActivity } from '../lib/client';
import { getErrorMessage } from '../lib/errorMessage';
import type { AppRole } from '../types';

interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  department_id: string | null;
  company_id: string | null;
  created_at: string;
  roles?: AppRole[];
}

interface AuthState {
  user: Profile | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  loadError: string | null;
  companyId: string | null;
  isAdmin: boolean;
  hasRole: (r: AppRole) => boolean;
  hasAny: (r: AppRole[]) => boolean;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  profile: null,
  roles: [],
  loading: true,
  loadError: null,
  companyId: null,
  isAdmin: false,
  hasRole: () => false,
  hasAny: () => false,
  signOut: async () => {},
  refresh: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const clearAuthState = useCallback(() => {
    localStorage.removeItem(ACTIVITY_KEY);
    setProfile(null);
    setRoles([]);
    setLoading(false);
  }, []);

  const loadProfile = useCallback(async () => {
    setLoadError(null);
    try {
      const { data } = await apiClient.get('/users/me');
      const normalizedProfile: Profile = {
        id: data.id,
        full_name: data.full_name ?? null,
        email: data.email ?? null,
        department_id: data.department_id ?? null,
        company_id: data.company_id ?? null,
        created_at: data.created_at,
        roles: Array.isArray(data.roles) ? data.roles : [],
      };

      markSessionActivity();
      setProfile(normalizedProfile);
      setRoles(normalizedProfile.roles ?? []);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthState();
      } else {
        setLoadError(getErrorMessage(error, 'Profilni yuklab boʻlmadi'));
      }
    } finally {
      setLoading(false);
    }
  }, [clearAuthState]);

  const signOut = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
      clearAuthState();
    } catch (error: unknown) {
      // Server sessiyasi yopilmagan boʻlsa, "chiqdingiz" deb koʻrsatilmaydi.
      toast.error(getErrorMessage(error, 'Tizimdan chiqib boʻlmadi'));
    }
  }, [clearAuthState]);

  useEffect(() => {
    // Oldingi versiyadan qolgan tokenlar brauzerdan oʻchiriladi.
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    void loadProfile();
  }, [loadProfile]);

  // Istalgan soʻrov 401 olsa, kirish sahifasiga qaytiladi.
  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearAuthState);
    return () => window.removeEventListener('auth:unauthorized', clearAuthState);
  }, [clearAuthState]);

  useEffect(() => {
    if (!profile) {
      return;
    }

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'scroll'];
    for (const event of events) {
      window.addEventListener(event, markSessionActivity, { passive: true });
    }

    const timer = window.setInterval(() => {
      const lastActivityAt = Number(localStorage.getItem(ACTIVITY_KEY) ?? 0);
      if (!lastActivityAt || Date.now() - lastActivityAt >= IDLE_TIMEOUT_MS) {
        void signOut();
      }
    }, 30_000);

    return () => {
      for (const event of events) {
        window.removeEventListener(event, markSessionActivity);
      }
      window.clearInterval(timer);
    };
  }, [profile, signOut]);

  const value: AuthState = {
    user: profile,
    profile,
    roles,
    loading,
    loadError,
    companyId: profile?.company_id ?? null,
    isAdmin: roles.includes('admin'),
    hasRole: (r) => roles.includes(r),
    hasAny: (rs) => rs.some((r) => roles.includes(r)),
    signOut,
    refresh: async () => {
      await loadProfile();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
