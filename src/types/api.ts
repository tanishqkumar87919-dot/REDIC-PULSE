export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'CONFIGURATION_ERROR'
  | 'UPSTREAM_ERROR'
  | 'TIMEOUT_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorPayload;
  timestamp: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface HealthCheckData {
  service: string;
  tagline: string;
  phase: string;
  runtime: 'nodejs' | 'edge';
  supabase: {
    status: 'connected' | 'unconfigured' | 'error';
    publicConfigured: boolean;
    adminConfigured: boolean;
    missingPublicKeys: readonly string[];
    authReachable: boolean;
    message: string;
  };
}
