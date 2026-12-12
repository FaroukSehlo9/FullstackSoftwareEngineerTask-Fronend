import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, shareReplay, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapGeneralResponse } from '../../../core/api/api-response.util';
import { GeneralResponse } from '../../../core/models/general-response.model';
import { EnumDefinitionDto, EnumValueDto, KnownEnumName } from '../models/enum.model';

@Injectable({ providedIn: 'root' })
export class EnumService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/api/Enums`;

  private allEnumsCache$: Observable<EnumDefinitionDto[]> | null = null;
  private readonly enumByNameCache = new Map<string, Observable<EnumDefinitionDto>>();

  getAllEnums(forceRefresh = false): Observable<EnumDefinitionDto[]> {
    if (forceRefresh || !this.allEnumsCache$) {
      this.allEnumsCache$ = this.http
        .get<GeneralResponse<EnumDefinitionDto[]>>(this.endpoint)
        .pipe(
          map((response) => {
            const items = unwrapGeneralResponse(response, 'Failed to load reference enums.') ?? [];
            return items.map((item) => this.normalizeEnumDefinition(item));
          }),
          catchError((error: unknown) => {
            this.allEnumsCache$ = null;
            return throwError(() => error);
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }

    return this.allEnumsCache$;
  }

  getEnumByName(enumName: KnownEnumName, forceRefresh = false): Observable<EnumDefinitionDto> {
    const key = enumName.trim();
    const cached = this.enumByNameCache.get(key);

    if (forceRefresh || !cached) {
      const request$ = this.http
        .get<GeneralResponse<EnumDefinitionDto>>(`${this.endpoint}/${encodeURIComponent(key)}`)
        .pipe(
          map((response) =>
            this.normalizeEnumDefinition(
              unwrapGeneralResponse(response, `Failed to load enum "${key}".`),
            ),
          ),
          catchError((error: unknown) => {
            this.enumByNameCache.delete(key);
            return throwError(() => error);
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );

      this.enumByNameCache.set(key, request$);
      return request$;
    }

    return cached;
  }

  getTrackStatuses(forceRefresh = false): Observable<EnumValueDto[]> {
    return this.getEnumByName('TrackStatus', forceRefresh).pipe(map((def) => def.values));
  }

  getDistributionStatuses(forceRefresh = false): Observable<EnumValueDto[]> {
    return this.getEnumByName('DistributionStatus', forceRefresh).pipe(map((def) => def.values));
  }

  clearCache(): void {
    this.allEnumsCache$ = null;
    this.enumByNameCache.clear();
  }

  private normalizeEnumDefinition(definition: EnumDefinitionDto): EnumDefinitionDto {
    return {
      enumName: definition.enumName,
      values: [...(definition.values ?? [])].sort((a, b) => a.value - b.value),
    };
  }
}
