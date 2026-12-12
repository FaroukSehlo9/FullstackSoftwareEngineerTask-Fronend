import { PaginationMeta } from '../../../core/models/general-response.model';
import { ArtistDto, ArtistItem } from '../../artists/models/artist.model';
import { DistributionStatusName, TrackStatusName } from '../../dsps/models/enum.model';

export interface TrackDto {
  id: string;
  title: string | null;
  artistId: string;
  artistName: string | null;
  isrc: string | null;
  releaseDate: string;
  genre: string | null;
  status: TrackStatusName;
}

export interface TrackItem {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  isrc: string;
  releaseDate: string;
  genre: string;
  status: TrackStatusName;
}

export interface TrackDspInfoDto {
  dspId: string;
  dspName: string | null;
  distributionId: string;
  status: DistributionStatusName;
  submittedAt: string;
}

export interface TrackDspDistributionItem {
  dspId: string;
  dspName: string;
  distributionId: string;
  status: DistributionStatusName;
  submittedAt: string;
}

export interface TrackDistributionDto {
  id: string;
  dspId: string;
  dspName: string | null;
  submittedAt: string;
  status: DistributionStatusName;
}

export interface TrackFullDetailsDto {
  id: string;
  title: string | null;
  isrc: string | null;
  releaseDate: string;
  genre: string | null;
  status: TrackStatusName;
  artists: ArtistDto[] | null;
  dsps: TrackDspInfoDto[] | null;
}

export interface TrackFullDetails {
  id: string;
  title: string;
  isrc: string;
  releaseDate: string;
  genre: string;
  status: TrackStatusName;
  artists: ArtistItem[];
  dsps: TrackDspDistributionItem[];
}

export interface CreateTrackInput {
  title: string;
  artistId: string;
  isrc: string;
  releaseDate?: string;
  genre: string;
  status?: TrackStatusName;
}

export interface UpdateTrackStatusInput {
  status: TrackStatusName;
}

export interface DistributeTrackInput {
  dspIds: string[];
}

export interface TrackQueryParams {
  status?: TrackStatusName | null;
  page?: number;
  pageSize?: number;
}

export interface TrackListResult {
  items: TrackItem[];
  pagination: PaginationMeta | null;
  totalCount: number;
}

export function hasValidReleaseDate(dateValue: string | null | undefined): boolean {
  if (!dateValue) {
    return false;
  }
  const trimmed = dateValue.trim();
  return trimmed.length > 0 && !trimmed.startsWith('0001-01-01');
}
