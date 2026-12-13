import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapGeneralResponse } from '../../../core/api/api-response.util';
import { GeneralResponse } from '../../../core/models/general-response.model';
import { ArtistItem } from '../../artists/models/artist.model';
import {
  CreateTrackInput,
  DistributeTrackInput,
  TrackDistributionDto,
  TrackDto,
  TrackDspDistributionItem,
  TrackFullDetails,
  TrackFullDetailsDto,
  TrackItem,
  TrackListResult,
  TrackQueryParams,
  UpdateTrackStatusInput,
} from '../models/track.model';

@Injectable({ providedIn: 'root' })
export class TrackService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/api/Tracks`;

  getTracks(query?: TrackQueryParams): Observable<TrackListResult> {
    let params = new HttpParams();

    if (query?.status) {
      params = params.set('status', query.status);
    }
    if (query?.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query?.pageSize !== undefined) {
      params = params.set('pageSize', String(query.pageSize));
    }

    return this.http.get<GeneralResponse<TrackDto[]>>(this.endpoint, { params }).pipe(
      map((response) => {
        const rawItems = unwrapGeneralResponse(response, 'Failed to load tracks.') ?? [];
        const items: TrackItem[] = rawItems.map((dto) => ({
          id: dto.id,
          title: dto.title?.trim() || 'Untitled Track',
          artistId: dto.artistId,
          artistName: dto.artistName?.trim() || 'Unknown Artist',
          isrc: dto.isrc?.trim() || '',
          releaseDate: dto.releaseDate,
          genre: dto.genre?.trim() || '',
          status: dto.status,
        }));

        return {
          items,
          pagination: response.pagination ?? null,
          totalCount: response.pagination?.totalCount ?? response.resourceCount ?? items.length,
        };
      }),
    );
  }

  getTrackDetails(trackId: string): Observable<TrackFullDetails> {
    return this.http
      .get<GeneralResponse<TrackFullDetailsDto>>(
        `${this.endpoint}/${encodeURIComponent(trackId)}/details`,
      )
      .pipe(
        map((response) => {
          const dto = unwrapGeneralResponse(response, 'Failed to load track details.');
          const artists: ArtistItem[] = (dto.artists ?? []).map((artist) => ({
            id: artist.id,
            name: artist.name?.trim() || 'Unknown Artist',
            email: artist.email?.trim() || '',
            country: artist.country?.trim() || '',
          }));
          const dsps: TrackDspDistributionItem[] = (dto.dsps ?? []).map((dsp) => ({
            dspId: dsp.dspId,
            dspName: dsp.dspName?.trim() || 'Unknown DSP',
            distributionId: dsp.distributionId,
            status: dsp.status,
            submittedAt: dsp.submittedAt,
          }));

          return {
            id: dto.id,
            title: dto.title?.trim() || 'Untitled Track',
            isrc: dto.isrc?.trim() || '',
            releaseDate: dto.releaseDate,
            genre: dto.genre?.trim() || '',
            status: dto.status,
            artists,
            dsps,
          };
        }),
      );
  }

  createTrack(input: CreateTrackInput): Observable<string> {
    const payload: CreateTrackInput = {
      title: input.title.trim(),
      artistId: input.artistId,
      isrc: input.isrc.trim().toUpperCase(),
      genre: input.genre.trim(),
      ...(input.releaseDate?.trim() ? { releaseDate: input.releaseDate.trim() } : {}),
      ...(input.status ? { status: input.status } : {}),
    };

    return this.http
      .post<GeneralResponse<string>>(this.endpoint, payload)
      .pipe(map((response) => unwrapGeneralResponse(response, 'Failed to create track.')));
  }

  updateTrackStatus(trackId: string, input: UpdateTrackStatusInput): Observable<unknown> {
    return this.http
      .patch<GeneralResponse<unknown>>(
        `${this.endpoint}/${encodeURIComponent(trackId)}/status`,
        input,
      )
      .pipe(map((response) => unwrapGeneralResponse(response, 'Failed to update track status.')));
  }

  distributeTrack(
    trackId: string,
    input: DistributeTrackInput,
  ): Observable<TrackDistributionDto[]> {
    return this.http
      .post<GeneralResponse<TrackDistributionDto[]>>(
        `${this.endpoint}/${encodeURIComponent(trackId)}/distribute`,
        input,
      )
      .pipe(
        map(
          (response) =>
            unwrapGeneralResponse(response, 'Failed to distribute track.') ?? [],
        ),
      );
  }
}
