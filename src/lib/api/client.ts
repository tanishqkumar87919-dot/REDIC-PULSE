import type { ApiResponse } from '@/types/api';
import { AppError, TimeoutError, UpstreamError } from '@/lib/api/errors';

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  input: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, timeoutMs = 10_000, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(input, {
      ...rest,
      signal: options.signal ?? controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    let parsed: ApiResponse<T> | null = null;
    try {
      parsed = (await response.json()) as ApiResponse<T>;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      if (parsed && !parsed.ok) {
        throw new AppError(parsed.error.message, {
          code: parsed.error.code,
          statusCode: response.status,
          details: parsed.error.details,
        });
      }
      throw new UpstreamError(`Request failed with HTTP ${response.status}.`);
    }

    if (!parsed) {
      throw new UpstreamError('Expected JSON response from API endpoint.');
    }

    if (!parsed.ok) {
      throw new AppError(parsed.error.message, {
        code: parsed.error.code,
        statusCode: response.status,
        details: parsed.error.details,
      });
    }

    return parsed.data;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new TimeoutError(`Request to ${input} timed out after ${timeoutMs}ms.`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutHandle);
  }
}
