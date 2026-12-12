export interface GeneralResponse<T> {
  success: boolean;
  message: string | null;
  status: number;
  resource: T;
  resourceCount: number;
}
