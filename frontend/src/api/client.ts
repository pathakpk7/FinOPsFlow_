const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  endpoint: string;

  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

export function buildUrl(
  path: string,
  params?: Record<string, string | undefined | null>
): string {
  const query = new URLSearchParams();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, value);
      }
    }
  }
  const qs = query.toString();
  const fullPath = qs ? `${path}?${qs}` : path;
  return API_BASE_URL ? `${API_BASE_URL}${fullPath}` : fullPath;
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | undefined | null>,
  signal?: AbortSignal
): Promise<T> {
  const url = buildUrl(path, params);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      `Unable to reach FinOpsFlow API (${API_BASE_URL || 'same-origin proxy'}). Ensure the API server is running.`,
      0,
      path
    );
  }

  if (!response.ok) {
    let message = `API request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string; message?: string };
      if (body.error || body.message) {
        message = body.error || body.message || message;
      }
    } catch {
      // Ignore JSON parse failures on error responses
    }
    throw new ApiError(message, response.status, path);
  }

  return (await response.json()) as T;
}
