import type { ProblemDetail } from '@/types/api';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId?: string;
  readonly fieldErrors?: Record<string, string>;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;
  readonly rawProblem?: ProblemDetail;

  constructor(options: {
    message: string;
    status: number;
    code?: string;
    traceId?: string;
    fieldErrors?: Record<string, string>;
    isNetworkError?: boolean;
    isTimeout?: boolean;
    rawProblem?: ProblemDetail;
  }) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code ?? `HTTP_${options.status}`;
    this.traceId = options.traceId;
    this.fieldErrors = options.fieldErrors;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isTimeout = options.isTimeout ?? false;
    this.rawProblem = options.rawProblem;
  }

  static fromProblemDetail(problem: ProblemDetail): ApiError {
    const fieldErrors: Record<string, string> = {};
    if (Array.isArray(problem.errors)) {
      for (const err of problem.errors) {
        if (err.field && err.message) {
          fieldErrors[err.field] = err.message;
        }
      }
    }

    return new ApiError({
      message: problem.detail || problem.title || 'An unexpected error occurred',
      status: problem.status,
      code: problem.title?.toUpperCase().replace(/\s+/g, '_'),
      traceId: problem.traceId,
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      rawProblem: problem,
    });
  }

  static fromNetwork(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    const isAbort = error instanceof DOMException && error.name === 'AbortError';
    return new ApiError({
      message: isAbort
        ? 'Request was cancelled'
        : 'Network connection failed. Please check your internet connection.',
      status: 0,
      code: isAbort ? 'REQUEST_ABORTED' : 'NETWORK_ERROR',
      isNetworkError: !isAbort,
      isTimeout: false,
    });
  }
}

export function formatErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Your session has expired or you are not authenticated. Please log in.';
    }
    if (error.status === 403) {
      return 'Access denied. You do not have permission to perform this administrative action.';
    }
    if (error.status === 404) {
      return error.message || 'The requested resource was not found.';
    }
    if (error.status === 409) {
      return error.message || 'A conflict occurred. The resource state may have changed.';
    }
    if (error.status === 429) {
      return 'Rate limit exceeded. Please wait a moment before trying again.';
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
}

