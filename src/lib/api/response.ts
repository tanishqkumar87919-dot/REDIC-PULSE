import { NextResponse } from 'next/server';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/api';
import { RateLimitError, normalizeAppError, toApiErrorPayload } from '@/lib/api/errors';

export function apiSuccess<T>(
  data: T,
  status = 200,
  headers?: HeadersInit
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json<ApiSuccessResponse<T>>(
    {
      ok: true,
      data,
      timestamp: new Date().toISOString(),
    },
    { status, headers }
  );
}

export function apiError(
  error: unknown,
  requestId?: string
): NextResponse<ApiErrorResponse> {
  const normalized = normalizeAppError(error);
  if (!normalized.isOperational) {
    console.error('[REDIC PULSE API Error]', {
      name: normalized.name,
      code: normalized.code,
      message: normalized.message,
      requestId,
    });
  }

  const { statusCode, payload } = toApiErrorPayload(normalized, requestId);
  const headers = normalized instanceof RateLimitError ? normalized.headers : undefined;

  return NextResponse.json<ApiErrorResponse>(
    {
      ok: false,
      error: payload,
      timestamp: new Date().toISOString(),
    },
    { status: statusCode, headers }
  );
}
