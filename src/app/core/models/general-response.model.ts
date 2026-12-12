export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface GeneralResponse<T> {
  success: boolean;
  message: string | null;
  status: number;
  resource: T;
  resourceCount: number;
  pagination?: PaginationMeta | null;
}
