import type { ApiErrorShape, ApiSuccess } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown[];

  constructor(status: number, code: string, message: string, details?: unknown[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (!response.ok) {
        throw new ApiError(response.status, 'HTTP_ERROR', `Request failed with status ${response.status}`);
      }
      return undefined as T;
    }

    const body = (await response.json()) as ApiSuccess<T> | ApiErrorShape;

    if (!response.ok || !body.success) {
      const errBody = body as ApiErrorShape;
      if (response.status === 401 && onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
      throw new ApiError(
        response.status,
        errBody?.error?.code || 'REQUEST_FAILED',
        errBody?.error?.message || `Request failed with status ${response.status}`,
        errBody?.error?.details,
      );
    }

    return body.data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(408, 'TIMEOUT', 'Request timed out. Please try again.');
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the server. Check your connection.');
  } finally {
    window.clearTimeout(timer);
  }
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
};

export function getExportUrl(examId: string, format: 'csv' | 'pdf'): string {
  return `${API_BASE_URL}/exams/${examId}/report?format=${format}`;
}
