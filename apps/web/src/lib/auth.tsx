import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthResponse, LoginInput, Me, RegisterInput } from '@medistore/shared';
import { api, onLostSession, refreshSession, setAccessToken } from './api';

interface AuthState {
  user: Me | null;
  status: 'loading' | 'signed-in' | 'signed-out';
  signIn: (input: LoginInput) => Promise<Me>;
  register: (input: RegisterInput) => Promise<Me>;
  signOut: () => Promise<void>;
  setUser: (user: Me) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<Me | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const queryClient = useQueryClient();

  const accept = useCallback((res: AuthResponse) => {
    setAccessToken(res.accessToken);
    setUserState(res.user);
    setStatus('signed-in');
    return res.user;
  }, []);

  const clear = useCallback(() => {
    setAccessToken(null);
    setUserState(null);
    setStatus('signed-out');
    queryClient.clear();
  }, [queryClient]);

  // Restore the session from the refresh cookie on first load.
  useEffect(() => {
    onLostSession(clear);
    refreshSession().then((res) => (res ? accept(res) : clear()));
  }, [accept, clear]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      status,
      signIn: async (input) => accept(await api.post<AuthResponse>('/auth/login', input)),
      register: async (input) => accept(await api.post<AuthResponse>('/auth/register', input)),
      signOut: async () => {
        await api.post('/auth/logout').catch(() => undefined);
        clear();
      },
      setUser: setUserState,
    }),
    [user, status, accept, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** For pages that only render once signed in. */
export function useMe(): Me {
  const { user } = useAuth();
  if (!user) throw new Error('useMe called while signed out');
  return user;
}

export const homeFor = (role: Me['role']) =>
  ({ patient: '/me', doctor: '/doctor', pharmacist: '/pharmacy', admin: '/admin' })[role];
