'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { authSession } from './auth-session';
import { queryKeys } from './query-client';
import type { AdminMeResponse, AuthResult, PlatformPermission, PlatformRole } from '@/types/auth';
import { useRouter, usePathname } from 'next/navigation';

interface AuthContextType {
  admin: AdminMeResponse | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasPermission: (permission: PlatformPermission) => boolean;
  hasAnyPermission: (permissions: PlatformPermission[]) => boolean;
  role: PlatformRole | null;
  login: (result: AuthResult) => void;
  logout: () => Promise<void>;
  refetchMe: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    authSession.isAuthenticated(),
  );

  useEffect(() => {
    const unsubscribe = authSession.subscribe((authed) => {
      setIsAuthenticated(authed);
      if (!authed && !pathname.startsWith('/login')) {
        queryClient.clear();
        router.push('/login');
      }
    });
    return unsubscribe;
  }, [pathname, queryClient, router]);

  const {
    data: admin,
    isLoading,
    refetch: refetchMe,
  } = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: async () => {
      if (!authSession.isAuthenticated()) return null;
      return apiClient<AdminMeResponse>('admin/me');
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: false,
  });

  const hasPermission = (permission: PlatformPermission): boolean => {
    if (!admin) return false;
    if (admin.role === 'SUPER_ADMIN') return true;
    return admin.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: PlatformPermission[]): boolean => {
    if (!admin) return false;
    if (admin.role === 'SUPER_ADMIN') return true;
    return permissions.some((p) => admin.permissions.includes(p));
  };

  const login = (result: AuthResult) => {
    authSession.setSession(result.user, result.tokens);
    setIsAuthenticated(true);
    queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
    router.push('/');
  };

  const logout = async () => {
    const refreshToken = authSession.getRefreshToken();
    if (refreshToken) {
      try {
        await apiClient('auth/logout', {
          method: 'POST',
          body: { refreshToken },
        });
      } catch {
        // Silently continue local logout
      }
    }
    authSession.clearSession();
    setIsAuthenticated(false);
    queryClient.clear();
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        admin: admin ?? null,
        isLoading,
        isAuthenticated,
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

