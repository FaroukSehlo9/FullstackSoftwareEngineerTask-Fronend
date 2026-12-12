import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapGeneralResponse } from '../../../core/api/api-response.util';
import { GeneralResponse } from '../../../core/models/general-response.model';
import { DspDto, DspItem, DspListResult, DspQueryParams } from '../models/dsp.model';

@Injectable({ providedIn: 'root' })
export class DspService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/api/Dsps`;

  getDsps(query?: DspQueryParams): Observable<DspListResult> {
    let params = new HttpParams();

    if (query?.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query?.pageSize !== undefined) {
      params = params.set('pageSize', String(query.pageSize));
    }

    return this.http.get<GeneralResponse<DspDto[]>>(this.endpoint, { params }).pipe(
      map((response) => {
        const rawItems = unwrapGeneralResponse(response, 'Failed to load DSPs.') ?? [];
        const items: DspItem[] = rawItems.map((dto) => ({
          id: dto.id,
          name: dto.name?.trim() || 'Unnamed DSP',
        }));

        return {
          items,
          pagination: response.pagination ?? null,
          totalCount: response.pagination?.totalCount ?? response.resourceCount ?? items.length,
        };
      }),
    );
  }
}
