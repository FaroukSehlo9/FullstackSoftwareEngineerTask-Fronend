import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ArtistListResult } from '../models/artist.model';
import { ArtistService } from './artist.service';

describe('ArtistService', () => {
  let service: ArtistService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ArtistService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should unwrap Artists list and pagination metadata from GeneralResponse', () => {
    let result: ArtistListResult | undefined;

    service.getArtists({ page: 1, pageSize: 20 }).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiBaseUrl}/api/Artists` &&
        request.params.get('page') === '1' &&
        request.params.get('pageSize') === '20',
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      success: true,
      message: 'Artists retrieved.',
      status: 200,
      resource: [
        {
          id: '10000000-0000-0000-0000-000000000001',
          name: 'Amal Al-Kuwari',
          email: 'amal@example.com',
          country: 'Qatar',
        },
        {
          id: '10000000-0000-0000-0000-000000000002',
          name: null,
          email: null,
          country: null,
        },
      ],
      resourceCount: 2,
      pagination: { page: 1, pageSize: 20, totalCount: 2, totalPages: 1 },
    });

    expect(result).toEqual({
      items: [
        {
          id: '10000000-0000-0000-0000-000000000001',
          name: 'Amal Al-Kuwari',
          email: 'amal@example.com',
          country: 'Qatar',
        },
        {
          id: '10000000-0000-0000-0000-000000000002',
          name: 'Unnamed Artist',
          email: '',
          country: '',
        },
      ],
      pagination: { page: 1, pageSize: 20, totalCount: 2, totalPages: 1 },
      totalCount: 2,
    });
  });

  it('should trim inputs and unwrap created artist ID on POST /api/Artists', () => {
    let createdId: string | undefined;

    service
      .createArtist({
        name: '  Youssef Nassar  ',
        email: '  youssef@example.com ',
        country: ' Egypt ',
      })
      .subscribe((id) => {
        createdId = id;
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Artists`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Youssef Nassar',
      email: 'youssef@example.com',
      country: 'Egypt',
    });

    req.flush({
      success: true,
      message: 'Artist created.',
      status: 201,
      resource: '10000000-0000-0000-0000-000000000099',
      resourceCount: 1,
    });

    expect(createdId).toBe('10000000-0000-0000-0000-000000000099');
  });
});
