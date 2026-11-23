import { env } from './env';
import { ApiError } from './errors';
import { authSession } from './auth-session';
import type { ProblemDetail } from '@/types/api';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, unknown>;
  body?: unknown;
  skipAuth?: boolean;
}

let refreshInFlight: Promise<string | null> | undefined;

async function refreshAccessToken(previous: string, userId: string | undefined): Promise<string | null> {
  const rotate = async () => {
    const token = authSession.getAccessToken();
    if (!token || authSession.getUser()?.id !== userId) return null;
    if (token !== previous) return token;

    const refreshToken = authSession.getRefreshToken();
    if (!refreshToken) {
      authSession.clearSession();
      return null;
    }

    const response = await fetchRequest(`${baseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    const unchanged = () => authSession.getAccessToken() === previous &&
      authSession.getRefreshToken() === refreshToken && authSession.getUser()?.id === userId;
    if (!unchanged()) return null;
    if (response.status === 401) {
      authSession.clearSession();
      return null;
    }
    if (!response.ok) throw await responseError(response);

    const data = await response.json();
    const tokens = data.tokens ?? data;
    if (typeof tokens.accessToken !== 'string' || typeof tokens.refreshToken !== 'string') {
      throw new ApiError({ status: 502, message: 'Invalid session refresh response.' });
    }
    if (!unchanged()) return null;
    authSession.setTokens(tokens);
    return tokens.accessToken;
  };

  if (!refreshInFlight) {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    const refresh = locks ? locks.request('pginfo-admin-refresh', rotate) : rotate();
    refreshInFlight = refresh.finally(() => { refreshInFlight = undefined; });
  }
  return refreshInFlight;
}

const baseUrl = () => env.NEXT_PUBLIC_API_URL.replace(/\/+$/, '');

async function fetchRequest(url: string, init: RequestInit) {
  const timeout = AbortSignal.timeout(30_000);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  try {
    return await fetch(url, { ...init, signal, cache: 'no-store' });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    if (timeout.aborted) throw new ApiError({ status: 0, message: 'The API request timed out.', isTimeout: true });
    throw ApiError.fromNetwork(error);
  }
}

async function responseError(response: Response) {
  const problem = await response.json().catch(() => undefined) as ProblemDetail | undefined;
  if (problem && (problem.title || problem.detail)) {
    return ApiError.fromProblemDetail({ ...problem, status: response.status });
  }
  return new ApiError({ message: `Request failed with HTTP status ${response.status}`, status: response.status });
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

async function request(endpoint: string, options: RequestOptions = {}) {
  const { params, body, skipAuth = false, headers: customHeaders, ...rest } = options;
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  const url = `${baseUrl()}/${cleanEndpoint}${buildQueryString(params)}`;
  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (body !== undefined && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const token = !skipAuth ? authSession.getAccessToken() : null;
  const userId = authSession.getUser()?.id;
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const init = {
    ...rest, headers, body: body instanceof FormData ? body : JSON.stringify(body),
  };

  let response = await fetchRequest(url, init);
  if (response.status === 401 && token && !cleanEndpoint.startsWith('auth/')) {
    const next = await refreshAccessToken(token, userId);
    if (next && next === authSession.getAccessToken() && userId === authSession.getUser()?.id && !rest.signal?.aborted) {
      headers.set('Authorization', `Bearer ${next}`);
      response = await fetchRequest(url, init);
      if (response.status === 401 && next === authSession.getAccessToken()) authSession.clearSession();
    }
  }
  if (!response.ok) throw await responseError(response);
  return response;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const response = await request(endpoint, options);
  if (response.status === 204) return undefined as T;
  try {
    return await response.json() as T;
  } catch {
    throw new ApiError({ message: 'The API returned an invalid response.', status: 502 });
  }
}

export async function downloadCsv(
  endpoint: string,
  params?: Record<string, unknown>,
  defaultFilename = 'report.csv',
): Promise<void> {
  const response = await request(endpoint, { params, headers: { Accept: 'text/csv' } });
  if (!response.headers.get('Content-Type')?.toLowerCase().startsWith('text/csv')) {
    throw new ApiError({ status: 502, message: 'The API did not return a CSV file.' });
  }
  const disposition = response.headers.get('Content-Disposition');
  const filename = disposition?.match(/filename="?([^";]+)"?/)?.[1] ?? defaultFilename;
  const blobUrl = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
