import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { EnumDefinitionDto, EnumValueDto } from '../models/enum.model';
import { EnumService } from './enum.service';

describe('EnumService', () => {
  let service: EnumService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(EnumService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch and cache all enums, sorting values by numeric code', () => {
    let first: EnumDefinitionDto[] | undefined;
    let second: EnumDefinitionDto[] | undefined;

    service.getAllEnums().subscribe((res) => (first = res));
    service.getAllEnums().subscribe((res) => (second = res));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums`);
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Enums retrieved.',
      status: 200,
      resource: [
        {
          enumName: 'TrackStatus',
          values: [
            { name: 'Distributed', value: 2 },
            { name: 'Draft', value: 0 },
            { name: 'Submitted', value: 1 },
          ],
        },
      ],
      resourceCount: 1,
    });

    expect(first).toEqual([
      {
        enumName: 'TrackStatus',
        values: [
          { name: 'Draft', value: 0 },
          { name: 'Submitted', value: 1 },
          { name: 'Distributed', value: 2 },
        ],
      },
    ]);
    expect(second).toEqual(first);
  });

  it('should fetch TrackStatus values via GET /api/Enums/TrackStatus', () => {
    let values: EnumValueDto[] | undefined;

    service.getTrackStatuses().subscribe((res) => (values = res));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums/TrackStatus`);
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Enum retrieved.',
      status: 200,
      resource: {
        enumName: 'TrackStatus',
        values: [
          { name: 'Draft', value: 0 },
          { name: 'Submitted', value: 1 },
          { name: 'Distributed', value: 2 },
        ],
      },
      resourceCount: 1,
    });

    expect(values).toHaveLength(3);
    expect(values?.[0]).toEqual({ name: 'Draft', value: 0 });
  });
});
