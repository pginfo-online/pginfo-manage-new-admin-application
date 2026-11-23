import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors';

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 30, // 30 seconds
        gcTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError) {
            // Do not retry 4xx errors
            if (error.status >= 400 && error.status < 500) {
              return false;
            }
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  dashboard: (params?: Record<string, unknown>) =>
    ['admin', 'dashboard', params] as const,
  admins: {
    all: () => ['admin', 'admins'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'admins', 'list', params] as const,
  },
  users: {
    all: () => ['admin', 'users'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'users', 'list', params] as const,
    detail: (id: string) => ['admin', 'users', 'detail', id] as const,
  },
  organizations: {
    all: () => ['admin', 'organizations'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'organizations', 'list', params] as const,
    detail: (id: string) =>
      ['admin', 'organizations', 'detail', id] as const,
  },
  properties: {
    all: () => ['admin', 'properties'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'properties', 'list', params] as const,
    detail: (id: string) => ['admin', 'properties', 'detail', id] as const,
  },
  inventory: {
    rooms: (params?: Record<string, unknown>) =>
      ['admin', 'inventory', 'rooms', params] as const,
    beds: (params?: Record<string, unknown>) =>
      ['admin', 'inventory', 'beds', params] as const,
  },
  residents: {
    all: () => ['admin', 'residents'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'residents', 'list', params] as const,
  },
  bookings: {
    all: () => ['admin', 'bookings'] as const,
    list: (params?: Record<string, unknown>) =>
      ['admin', 'bookings', 'list', params] as const,
  },
  support: {
    complaints: (params?: Record<string, unknown>) =>
      ['admin', 'support', 'complaints', params] as const,
    complaint: (id: string) =>
      ['admin', 'support', 'complaints', 'detail', id] as const,
    announcements: (params?: Record<string, unknown>) =>
      ['admin', 'support', 'announcements', params] as const,
  },
  finance: {
    payments: (params?: Record<string, unknown>) =>
      ['admin', 'finance', 'payments', params] as const,
    payment: (id: string) =>
      ['admin', 'finance', 'payments', 'detail', id] as const,
    ledger: (params?: Record<string, unknown>) =>
      ['admin', 'finance', 'ledger', params] as const,
    pending: (organizationId?: string) =>
      ['admin', 'finance', 'pending', organizationId] as const,
    payoutAccounts: (params?: Record<string, unknown>) =>
      [...['admin', 'finance', 'payout-accounts'], ...(params ? [params] : [])] as const,
  },
  reports: {
    portfolio: (params?: Record<string, unknown>) =>
      ['admin', 'reports', 'portfolio', params] as const,
  },
  governance: {
    auditLogs: (params?: Record<string, unknown>) =>
      ['admin', 'governance', 'audit-logs', params] as const,
    cases: (params?: Record<string, unknown>) =>
      [...['admin', 'governance', 'cases'], ...(params ? [params] : [])] as const,
    settings: (params?: Record<string, unknown>) =>
      [...['admin', 'governance', 'settings'], ...(params ? [params] : [])] as const,
  },
};

