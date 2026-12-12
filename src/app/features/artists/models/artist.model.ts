import { PaginationMeta } from '../../../core/models/general-response.model';

export interface ArtistDto {
  id: string;
  name: string | null;
  email: string | null;
  country: string | null;
}

export interface ArtistItem {
  id: string;
  name: string;
  email: string;
  country: string;
}

export interface CreateArtistInput {
  name: string;
  email: string;
  country: string;
}

export interface ArtistQueryParams {
  page?: number;
  pageSize?: number;
}

export interface ArtistListResult {
  items: ArtistItem[];
  pagination: PaginationMeta | null;
  totalCount: number;
}
