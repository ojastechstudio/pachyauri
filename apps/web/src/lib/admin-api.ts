'use client';

import { getPublicApiBase } from '@/lib/api';

export const ADMIN_TOKEN_KEY = 'pachyauri_admin_token';
export const ADMIN_USER_KEY = 'pachyauri_admin_user';

const ADMIN_GET_CACHE = new Map<string, { data: unknown; ts: number }>();
const ADMIN_INFLIGHT = new Map<string, Promise<unknown>>();
const ADMIN_CACHE_TTL_MS = 30_000;

export function clearAdminCache() {
  ADMIN_GET_CACHE.clear();
  ADMIN_INFLIGHT.clear();
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAdminToken();
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${token || 'anon'}:${path}`;

  if (method === 'GET') {
    const cached = ADMIN_GET_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < ADMIN_CACHE_TTL_MS) {
      return cached.data as T;
    }
    const inflight = ADMIN_INFLIGHT.get(cacheKey);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const requestPromise = (async () => {
    const res = await fetch(`${getPublicApiBase()}${path}`, {
      ...options,
      method,
      headers,
    });

    if (res.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(ADMIN_USER_KEY);
      clearAdminCache();
      throw new Error('UNAUTHORIZED');
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(
        (errBody as { message?: string }).message ||
          `Request failed (${res.status})`,
      );
    }

    const data = (await res.json()) as T;

    if (method === 'GET') {
      ADMIN_GET_CACHE.set(cacheKey, { data, ts: Date.now() });
    } else {
      clearAdminCache();
      if (path !== '/auth/login' && typeof window !== 'undefined') {
        fetch('/api/revalidate', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }).catch(() => undefined);
      }
    }

    return data;
  })();

  if (method === 'GET') {
    ADMIN_INFLIGHT.set(cacheKey, requestPromise);
    requestPromise.finally(() => {
      if (ADMIN_INFLIGHT.get(cacheKey) === requestPromise) {
        ADMIN_INFLIGHT.delete(cacheKey);
      }
    });
  }

  return requestPromise;
}
