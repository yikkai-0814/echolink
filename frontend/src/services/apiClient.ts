/**
 * The only place the frontend talks to the REST API.
 *
 * - Adds the JWT to every request.
 * - Turns error responses into ApiError (with the HTTP status).
 * - On 401 (expired token / deactivated account) clears the stored login and
 *   fires `echolink:auth-expired`, which AuthProvider listens for.
 */
import { authStorage } from './authStorage';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const AUTH_EXPIRED_EVENT = 'echolink:auth-expired';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const auth = authStorage.load();
  const headers: Record<string, string> = {};
  if (auth) headers.Authorization = `Bearer ${auth.token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // browser sets the multipart boundary itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  const data = res.status === 204 ? null : await res.json().catch(() => undefined);

  if (!res.ok) {
    if (res.status === 401 && auth) {
      authStorage.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(res.status, data?.error ?? `Request failed (${res.status})`);
  }
  // "OK" without JSON is not from our API (e.g. the host's page while the server starts).
  if (data === undefined) throw new ApiError(502, 'The server is not ready yet');
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
