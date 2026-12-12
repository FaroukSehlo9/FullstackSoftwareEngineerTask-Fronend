import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { DspListResult } from '../models/dsp.model';
import { DspService } from './dsp.service';

describe('DspService', () => {
  let service: DspService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(DspService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should unwrap DSPs and pagination metadata from GeneralResponse', () => {
    let result: DspListResult | undefined;

    service.getDsps({ page: 1, pageSize: 10 }).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiBaseUrl}/api/Dsps` &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '10',
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'DSPs retrieved.',
      status: 200,
      resource: [
        { id: '30000000-0000-0000-0000-000000000001', name: 'Spotify' },
        { id: '30000000-0000-0000-0000-000000000002', name: null },
      ],
      resourceCount: 2,
      pagination: { page: 1, pageSize: 10, totalCount: 2, totalPages: 1 },
    });

    expect(result).toEqual({
      items: [
        { id: '30000000-0000-0000-0000-000000000001', name: 'Spotify' },
        { id: '30000000-0000-0000-0000-000000000002', name: 'Unnamed DSP' },
      ],
      pagination: { page: 1, pageSize: 10, totalCount: 2, totalPages: 1 },
      totalCount: 2,
    });
  });

  it('should throw when envelope success is false', () => {
    let errorMessage: string | undefined;

    service.getDsps().subscribe({
      error: (err: Error) => {
        errorMessage = err.message;
      },
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Dsps`);
    req.flush({
      success: false,
      message: 'DSP catalog unavailable',
      status: 500,
      resource: [],
      resourceCount: 0,
    });

    expect(errorMessage).toBe('DSP catalog unavailable');
  });
});
