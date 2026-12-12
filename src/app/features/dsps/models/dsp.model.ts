import { PaginationMeta } from '../../../core/models/general-response.model';

export interface DspDto {
  id: string;
  name: string | null;
}

export interface DspItem {
  id: string;
  name: string;
}

export interface DspQueryParams {
  page?: number;
  pageSize?: number;
}

export interface DspListResult {
  items: DspItem[];
  pagination: PaginationMeta | null;
  totalCount: number;
}
