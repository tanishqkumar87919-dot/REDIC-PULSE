import type { ApiErrorCode, ApiErrorPayload } from '@/types/api';

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode: number;
  readonly details?: Record<string, unknown>;
  readonly isOperational: boolean;

  constructor(
    message: string,
    options: {
      code: ApiErrorCode;
      statusCode: number;
      details?: Record<string, unknown>;
      isOperational?: boolean;
      cause?: unknown;
    }
  ) {
    super(message, { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request payload.', details?: Record<string, unknown>) {
    super(message, { code: 'BAD_REQUEST', statusCode: 400, details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.') {
    super(message, { code: 'UNAUTHORIZED', statusCode: 401 });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super(message, { code: 'FORBIDDEN', statusCode: 403 });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.') {
    super(message, { code: 'NOT_FOUND', statusCode: 404 });
  }
}

export class ConfigurationError extends AppError {
  constructor(message = 'Server integration is not configured.', details?: Record<string, unknown>) {
    super(message, { code: 'CONFIGURATION_ERROR', statusCode: 503, details });
  }
}

export class UpstreamError extends AppError {
  constructor(message = 'Upstream service request failed.', cause?: unknown) {
    super(message, { code: 'UPSTREAM_ERROR', statusCode: 502, cause });
  }
}

export class TimeoutError extends AppError {
  constructor(message = 'Request timed out.') {
    super(message, { code: 'TIMEOUT_ERROR', statusCode: 504 });
  }
}

export interface RateLimitMeta {
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

export class RateLimitError extends AppError {
  readonly retryAfterSeconds: number;
  readonly headers: Record<string, string>;

  constructor(
    meta: RateLimitMeta,
    message = 'Too many requests. Please wait before trying again.'
  ) {
    super(message, {
      code: 'RATE_LIMITED',
      statusCode: 429,
      details: {
        retryAfterSeconds: meta.retryAfterSeconds,
        limit: meta.limit,
        remaining: meta.remaining,
      },
    });
    this.retryAfterSeconds = meta.retryAfterSeconds;
    this.headers = {
      'Retry-After': String(meta.retryAfterSeconds),
      'X-RateLimit-Limit': String(meta.limit),
      'X-RateLimit-Remaining': String(meta.remaining),
      'X-RateLimit-Reset': String(Math.ceil(meta.resetAtMs / 1000)),
    };
  }
}

export function normalizeAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new TimeoutError();
  }
  if (error instanceof Error) {
    return new AppError(error.message || 'Unexpected internal error.', {
      code: 'INTERNAL_ERROR',
      statusCode: 500,
      isOperational: false,
      cause: error,
    });
  }
  return new AppError('An unexpected error occurred.', {
    code: 'INTERNAL_ERROR',
    statusCode: 500,
    isOperational: false,
  });
}

export function toApiErrorPayload(error: unknown, requestId?: string): {
  statusCode: number;
  payload: ApiErrorPayload;
} {
  const appError = normalizeAppError(error);
  const safeMessage = appError.isOperational
    ? appError.message
    : 'An unexpected server error occurred.';

  return {
    statusCode: appError.statusCode,
    payload: {
      code: appError.code,
      message: safeMessage,
      ...(appError.isOperational && appError.details ? { details: appError.details } : {}),
      ...(requestId ? { requestId } : {}),
    },
  };
}
