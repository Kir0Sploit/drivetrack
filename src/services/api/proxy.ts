/**
 * Thin client for the serverless backend proxies (Vercel functions under /api).
 * These keep the Google *server* key off the client and unlock server-only /
 * CORS-restricted APIs (Elevation, Roads, Routes, etc.). The browser-side Maps
 * JS + Places still use the referrer-restricted public key directly.
 */

import { env } from '@config/env';

export async function callApi<T>(
  path: string,
  params: Record<string, string>,
): Promise<T> {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${env.apiBase}/${path}?${query}`);
  if (!res.ok) {
    throw new Error(`Backend "${path}" failed: ${res.status}`);
  }
  return (await res.json()) as T;
}
