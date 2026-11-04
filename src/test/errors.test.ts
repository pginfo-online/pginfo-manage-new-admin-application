import { describe, it, expect } from 'vitest';
import { ApiError, formatErrorMessage } from '@/lib/errors';
import type { ProblemDetail } from '@/types/api';

describe('errors', () => {
  it('converts RFC 9457 ProblemDetail into an ApiError with field errors', () => {
    const problem: ProblemDetail = {
      type: 'https://pginfo.dev/errors/validation-error',
      title: 'Validation Error',
      status: 400,
      detail: 'Request validation failed',
      instance: '/api/v1/admin/cases',
      traceId: 'trace-test-123',
      timestamp: '2026-11-04T05:00:00Z',
      errors: [
        { field: 'title', message: 'Title is too short' },
        { field: 'priority', message: 'Invalid priority enum' },
      ],
    };

    const apiErr = ApiError.fromProblemDetail(problem);
    expect(apiErr.status).toBe(400);
    expect(apiErr.message).toBe('Request validation failed');
    expect(apiErr.traceId).toBe('trace-test-123');
    expect(apiErr.fieldErrors).toEqual({
      title: 'Title is too short',
      priority: 'Invalid priority enum',
    });
  });

  it('formats appropriate contextual messages by HTTP status code', () => {
    const err401 = new ApiError({ message: 'Unauthorized', status: 401 });
    expect(formatErrorMessage(err401)).toContain('session has expired');

    const err403 = new ApiError({ message: 'Forbidden', status: 403 });
    expect(formatErrorMessage(err403)).toContain('permission to perform');

    const err409 = new ApiError({ message: 'Resource version conflict', status: 409 });
    expect(formatErrorMessage(err409)).toBe('Resource version conflict');

    const err429 = new ApiError({ message: 'Too many requests', status: 429 });
    expect(formatErrorMessage(err429)).toContain('Rate limit exceeded');
  });
});

