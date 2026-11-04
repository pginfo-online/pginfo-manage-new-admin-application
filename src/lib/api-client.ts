import { env } from './env';
import { ApiError } from './errors';
import { authSession } from './auth-session';
import type { ProblemDetail } from '@/types/api';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, unknown>;
  body?: unknown;
  skipAuth?: boolean;
}

let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = authSession.getRefreshToken();
  if (!refreshToken) {
    authSession.clearSession();
    return null;
  }

  if (isRefreshing) {
    return new Promise((resolve) => {
      refreshQueue.push(resolve);
    });
  }

  isRefreshing = true;

  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      authSession.clearSession();
      refreshQueue.forEach((cb) => cb(null));
      refreshQueue = [];
      return null;
    }

    const data = await res.json();
    const newAccessToken = data.accessToken || data.tokens?.accessToken;
    const newRefreshToken = data.refreshToken || data.tokens?.refreshToken || refreshToken;

    if (newAccessToken) {
      authSession.setTokens({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: data.expiresIn || data.tokens?.expiresIn,
      });
      refreshQueue.forEach((cb) => cb(newAccessToken));
      refreshQueue = [];
      return newAccessToken;
    }

    authSession.clearSession();
    refreshQueue.forEach((cb) => cb(null));
    refreshQueue = [];
    return null;
  } catch {
    authSession.clearSession();
    refreshQueue.forEach((cb) => cb(null));
    refreshQueue = [];
    return null;
  } finally {
    isRefreshing = false;
  }
}

function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();

  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null || val === '') continue;
    if (val instanceof Date) {
      searchParams.set(key, val.toISOString());
    } else if (typeof val === 'boolean') {
      searchParams.set(key, val ? 'true' : 'false');
    } else {
      searchParams.set(key, String(val));
    }
  }

  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, body, skipAuth = false, headers: customHeaders, ...rest } = options;
  const baseUrl = env.NEXT_PUBLIC_API_URL.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const url = `${baseUrl}/${cleanEndpoint}${buildQueryString(params)}`;

  const headers = new Headers(customHeaders);
  headers.set('Accept', 'application/json');

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = authSession.getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch (err) {
    throw ApiError.fromNetwork(err);
  }

  // Handle 401 Unauthorized token refresh
  if (response.status === 401 && !skipAuth && !cleanEndpoint.startsWith('auth/')) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      try {
        response = await fetch(url, {
          ...rest,
          headers,
          body:
            body === undefined
              ? undefined
              : body instanceof FormData
                ? body
                : JSON.stringify(body),
        });
      } catch (retryErr) {
        throw ApiError.fromNetwork(retryErr);
      }
    } else {
      throw new ApiError({
        message: 'Your session has expired. Please sign in again.',
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }
  }

  if (!response.ok) {
    let problem: ProblemDetail | undefined;
    try {
      const text = await response.text();
      if (text) {
        problem = JSON.parse(text) as ProblemDetail;
      }
    } catch {
      // Body not JSON
    }

    if (problem && (problem.status || problem.title || problem.detail)) {
      throw ApiError.fromProblemDetail({
        ...problem,
        status: problem.status ?? response.status,
      });
    }

    throw new ApiError({
      message: `Request failed with HTTP status ${response.status}`,
      status: response.status,
      code: `HTTP_${response.status}`,
    });
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  try {
    const json = await response.json();
    return json as T;
  } catch {
    return undefined as unknown as T;
  }
}

export async function downloadCsv(
  endpoint: string,
  params?: Record<string, unknown>,
  defaultFilename = 'report.csv',
): Promise<void> {
  const baseUrl = env.NEXT_PUBLIC_API_URL.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const url = `${baseUrl}/${cleanEndpoint}${buildQueryString(params)}`;

  const headers = new Headers();
  const token = authSession.getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    let errorDetail = 'CSV export failed';
    try {
      const err = await response.json();
      errorDetail = err.detail || err.message || errorDetail;
    } catch {
      // Ignored
    }
    throw new ApiError({ message: errorDetail, status: response.status });
  }

  let filename = defaultFilename;
  const disposition = response.headers.get('Content-Disposition');
  if (disposition && disposition.includes('filename=')) {
    const match = disposition.match(/filename="?([^";]+)"?/);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(blobUrl);
}

