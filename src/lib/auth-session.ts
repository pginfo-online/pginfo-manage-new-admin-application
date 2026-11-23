import type { AuthUser, TokenPair } from '@/types/auth';

const ACCESS_TOKEN_KEY = 'pginfo_admin_access_token';
const REFRESH_TOKEN_KEY = 'pginfo_admin_refresh_token';
const USER_KEY = 'pginfo_admin_user';

type AuthListener = (isAuthenticated: boolean) => void;
const listeners = new Set<AuthListener>();

export const authSession = {
  getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getUser(): AuthUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(USER_KEY);
      return data ? (JSON.parse(data) as AuthUser) : null;
    } catch {
      return null;
    }
  },

  setTokens(tokens: TokenPair): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
      if (tokens.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
      }
      listeners.forEach((listener) => listener(true));
    } catch {
      // Ignored
    }
  },

  setSession(user: AuthUser, tokens: TokenPair): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      listeners.forEach((listener) => listener(true));
    } catch {
      // Ignored
    }
  },

  clearSession(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      listeners.forEach((listener) => listener(false));
    } catch {
      // Ignored
    }
  },

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  },

  subscribe(listener: AuthListener): () => void {
    listeners.add(listener);
    const notifyStorage = (event: StorageEvent) => {
      if (event.key === USER_KEY || event.key === null) listener(this.isAuthenticated());
    };
    if (typeof window !== 'undefined') window.addEventListener('storage', notifyStorage);
    return () => {
      listeners.delete(listener);
      if (typeof window !== 'undefined') window.removeEventListener('storage', notifyStorage);
    };
  },
};

