// The Fetch API example. Everything else in the app uses Axios (see lib/http.ts).
//
// Differences worth knowing:
//  - fetch() does NOT reject on 4xx/5xx, so we check `res.ok` ourselves.
//  - We parse JSON manually with res.json().
//  - Headers (like the JWT) are added by hand; there are no interceptors.
import { API_URL, ApiError, TOKEN_KEY } from '../lib/http';
import type { ApiErrorBody, ApiSuccess, DashboardStats } from '../types/api';

export async function getDashboardStats(signal?: AbortSignal): Promise<DashboardStats> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/dashboard/stats`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` },
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check that the API is running.');
  }
  const body = (await res.json().catch(() => null)) as ApiSuccess<DashboardStats> | ApiErrorBody | null;
  if (!res.ok || !body || !body.success) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:expired'));
    const err = body && !body.success ? body.error : undefined;
    throw new ApiError(res.status, err?.code ?? 'UNEXPECTED', err?.message ?? res.statusText, err?.details);
  }
  return body.data;
}
