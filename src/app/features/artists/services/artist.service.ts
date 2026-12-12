import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapGeneralResponse } from '../../../core/api/api-response.util';
import { GeneralResponse } from '../../../core/models/general-response.model';
import {
  ArtistDto,
  ArtistItem,
  ArtistListResult,
  ArtistQueryParams,
  CreateArtistInput,
} from '../models/artist.model';

@Injectable({ providedIn: 'root' })
export class ArtistService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/api/Artists`;

  getArtists(query?: ArtistQueryParams): Observable<ArtistListResult> {
    let params = new HttpParams();

    if (query?.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query?.pageSize !== undefined) {
      params = params.set('pageSize', String(query.pageSize));
    }

    return this.http.get<GeneralResponse<ArtistDto[]>>(this.endpoint, { params }).pipe(
      map((response) => {
        const rawItems = unwrapGeneralResponse(response, 'Failed to load artists.') ?? [];
        const items: ArtistItem[] = rawItems.map((dto) => ({
          id: dto.id,
          name: dto.name?.trim() || 'Unnamed Artist',
          email: dto.email?.trim() || '',
          country: dto.country?.trim() || '',
        }));

        return {
          items,
          pagination: response.pagination ?? null,
          totalCount: response.pagination?.totalCount ?? response.resourceCount ?? items.length,
        };
      }),
    );
  }

  createArtist(input: CreateArtistInput): Observable<string> {
    const payload: CreateArtistInput = {
      name: input.name.trim(),
      email: input.email.trim(),
      country: input.country.trim(),
    };

    return this.http
      .post<GeneralResponse<string>>(this.endpoint, payload)
      .pipe(map((response) => unwrapGeneralResponse(response, 'Failed to create artist.')));
  }
}
