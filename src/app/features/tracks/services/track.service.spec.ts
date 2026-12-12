import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { TrackFullDetails, TrackListResult } from '../models/track.model';
import { TrackService } from './track.service';

describe('TrackService', () => {
  let service: TrackService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(TrackService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch tracks with status and pagination params and unwrap GeneralResponse', () => {
    let result: TrackListResult | undefined;

    service.getTracks({ status: 'Draft', page: 1, pageSize: 20 }).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiBaseUrl}/api/Tracks` &&
        request.params.get('status') === 'Draft' &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '20',
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Tracks retrieved.',
      status: 200,
      resource: [
        {
          id: '20000000-0000-0000-0000-000000000004',
          title: 'Cairo Afterglow',
          artistId: '10000000-0000-0000-0000-000000000001',
          artistName: 'Amal Al-Kuwari',
          isrc: 'QZABC2600004',
          releaseDate: '2026-04-12',
          genre: 'Arabic Pop',
          status: 'Draft',
        },
      ],
      resourceCount: 1,
      pagination: { page: 1, pageSize: 20, totalCount: 1, totalPages: 1 },
    });

    expect(result?.items).toHaveLength(1);
    expect(result?.items[0].title).toBe('Cairo Afterglow');
    expect(result?.totalCount).toBe(1);
  });

  it('should unwrap track full details including artists and DSP distributions', () => {
    let details: TrackFullDetails | undefined;

    service.getTrackDetails('track-123').subscribe((res) => {
      details = res;
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Tracks/track-123/details`);
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Track details retrieved.',
      status: 200,
      resource: {
        id: 'track-123',
        title: 'Desert Lights',
        isrc: 'QZABC2600001',
        releaseDate: '2026-01-15',
        genre: 'Pop',
        status: 'Distributed',
        artists: [
          {
            id: 'artist-1',
            name: 'Amal Al-Kuwari',
            email: 'amal@example.com',
            country: 'Qatar',
          },
        ],
        dsps: [
          {
            dspId: 'dsp-1',
            dspName: 'Spotify',
            distributionId: 'dist-1',
            status: 'Live',
            submittedAt: '2026-12-12T16:05:17Z',
          },
        ],
      },
      resourceCount: 1,
    });

    expect(details?.title).toBe('Desert Lights');
    expect(details?.artists[0].name).toBe('Amal Al-Kuwari');
    expect(details?.dsps[0].dspName).toBe('Spotify');
    expect(details?.dsps[0].status).toBe('Live');
  });

  it('should send create, status update, and distribute requests', () => {
    let createdId = '';
    service
      .createTrack({
        title: '  Nile Breeze  ',
        artistId: 'artist-1',
        isrc: 'qzabc2600099',
        genre: ' Pop ',
      })
      .subscribe((id) => (createdId = id));

    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Tracks`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({
      title: 'Nile Breeze',
      artistId: 'artist-1',
      isrc: 'QZABC2600099',
      genre: 'Pop',
    });
    createReq.flush({
      success: true,
      message: 'Created',
      status: 201,
      resource: 'new-track-id',
      resourceCount: 1,
    });
    expect(createdId).toBe('new-track-id');

    service.updateTrackStatus('new-track-id', { status: 'Submitted' }).subscribe();
    const statusReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Tracks/new-track-id/status`);
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ status: 'Submitted' });
    statusReq.flush({ success: true, message: 'Updated', status: 200, resource: null, resourceCount: 0 });

    service.distributeTrack('new-track-id', { dspIds: ['dsp-1', 'dsp-2'] }).subscribe();
    const distReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/api/Tracks/new-track-id/distribute`,
    );
    expect(distReq.request.method).toBe('POST');
    expect(distReq.request.body).toEqual({ dspIds: ['dsp-1', 'dsp-2'] });
    distReq.flush({ success: true, message: 'Distributed', status: 200, resource: [], resourceCount: 0 });
  });
});
