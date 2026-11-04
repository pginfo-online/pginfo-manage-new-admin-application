export interface PaginatedMeta {
  total: number;
  limit: number;
  hasMore: boolean;
  page?: number;
  totalPages?: number;
  nextCursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  traceId?: string;
  timestamp: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface BaseListQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

