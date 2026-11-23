'use client';

import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { ApiError } from './errors';
import { authSession } from './auth-session';
import { queryKeys } from './query-client';
import type { AdminMeResponse, AuthResult, PlatformPermission, PlatformRole } from '@/types/auth';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  admin: AdminMeResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasPermission: (permission: PlatformPermission) => boolean;
  hasAnyPermission: (permissions: PlatformPermission[]) => boolean;
  role: PlatformRole | null;
  login: (result: AuthResult) => Promise<void>;
  error: Error | null;
  logout: () => Promise<void>;
  refetchMe: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readIdentity() {
  return authSession.isAuthenticated() ? authSession.getUser()?.id ?? null : null;
}

function subscribeIdentity(notify: () => void) {
  let previous = readIdentity();
  return authSession.subscribe(() => {
    const current = readIdentity();
    // Reload on an account switch in another tab so no prior query cache survives.
    if (previous && current && current !== previous) {
      window.location.reload();
      return;
    }
    previous = current;
    notify();
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const userId = useSyncExternalStore(subscribeIdentity, readIdentity, () => undefined);
  useEffect(() => authSession.subscribe((authenticated) => {
    if (!authenticated) queryClient.clear();
  }), [queryClient]);

  const { data: admin, error, isPending, refetch: refetchMe } = useQuery({
    queryKey: [...queryKeys.auth.me(), userId],
    queryFn: ({ signal }) => apiClient<AdminMeResponse>('admin/me', { signal }),
    enabled: !!userId,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    retry: false,
  });

  const hasPermission = (permission: PlatformPermission): boolean => {
    if (!admin) return false;
    return admin.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: PlatformPermission[]): boolean => {
    if (!admin) return false;
    return permissions.some((p) => admin.permissions.includes(p));
  };

  const login = async (result: AuthResult) => {
    const headers = { Authorization: `Bearer ${result.tokens.accessToken}` };
    const verified = await apiClient<AdminMeResponse>('admin/me', { skipAuth: true, headers }).catch((error) => {
      if (error instanceof ApiError && error.status === 403) {
        void apiClient('auth/logout', { method: 'POST', skipAuth: true, headers, body: {
          refreshToken: result.tokens.refreshToken,
        } }).catch(() => undefined);
      }
      throw error;
    });
    queryClient.clear();
    queryClient.setQueryData([...queryKeys.auth.me(), result.user.id], verified);
    authSession.setSession(result.user, result.tokens);
    router.replace('/');
  };

  const logout = async () => {
    const refreshToken = authSession.getRefreshToken();
    const accessToken = authSession.getAccessToken();
    authSession.clearSession();
    queryClient.clear();
    router.replace('/login');
    if (refreshToken && accessToken) {
      await apiClient('auth/logout', {
        method: 'POST', skipAuth: true,
        headers: { Authorization: `Bearer ${accessToken}` },
        body: { refreshToken },
      }).catch(() => undefined);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin: admin ?? null,
        isLoading: userId === undefined || (!!userId && isPending),
        isAuthenticated: !!userId,
        error,
        hasPermission,
        hasAnyPermission,
        role: admin?.role ?? null,
        login,
        logout,
        refetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

