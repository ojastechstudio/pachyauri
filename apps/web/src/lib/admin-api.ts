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

const CLOUDINARY_IMAGE_UPLOAD_RE =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

export function toCloudinaryThumb(
  url: string,
  width: number,
  height?: number,
): string {
  if (!url) return url;
  const match = url.match(CLOUDINARY_IMAGE_UPLOAD_RE);
  if (!match) return url;
  const [, prefix, rest] = match;
  const firstSegment = rest.split('/', 1)[0] || '';
  if (
    !/^v\d+$/.test(firstSegment) &&
    (firstSegment.includes(',') || /(^|[,_])(w_|f_|q_|c_)/.test(firstSegment))
  ) {
    return url;
  }
  const transform = `f_auto,q_auto,w_${width}${
    height ? `,h_${height},c_fill` : ',c_limit'
  }`;
  return `${prefix}${transform}/${rest}`;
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
      if (
        path !== '/auth/login' &&
        !path.startsWith('/media/') &&
        typeof window !== 'undefined'
      ) {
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

type UploadSignatureResponse =
  | { mode: 'backend' }
  | {
      mode: 'cloudinary';
      cloudName: string;
      apiKey: string;
      folder: string;
      timestamp: number;
      signature: string;
      resourceType: 'image' | 'video';
    };

export async function uploadAdminMedia(file: File): Promise<{
  url: string;
  publicId?: string | null;
  storage: 'cloudinary' | 'local';
  resourceType: 'image' | 'video';
}> {
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isImage && !isVideo) {
    throw new Error('Only image or video uploads are allowed.');
  }

  const resourceType: 'image' | 'video' = isVideo ? 'video' : 'image';
  const sig = await adminFetch<UploadSignatureResponse>('/media/signature', {
    method: 'POST',
    body: JSON.stringify({ resourceType }),
  });

  if (sig.mode === 'cloudinary') {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', sig.apiKey);
    fd.append('timestamp', String(sig.timestamp));
    fd.append('signature', sig.signature);
    fd.append('folder', sig.folder);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`,
      {
        method: 'POST',
        body: fd,
      },
    );

    const data = (await res.json().catch(() => ({}))) as {
      secure_url?: string;
      public_id?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.secure_url) {
      throw new Error(
        data.error?.message || `Cloudinary upload failed (${res.status})`,
      );
    }

    return {
      url: data.secure_url,
      publicId: data.public_id ?? null,
      storage: 'cloudinary',
      resourceType,
    };
  }

  const fd = new FormData();
  fd.append('file', file);
  return adminFetch<{
    url: string;
    publicId?: string | null;
    storage: 'cloudinary' | 'local';
    resourceType: 'image' | 'video';
  }>('/media/upload', {
    method: 'POST',
    body: fd,
  });
}
