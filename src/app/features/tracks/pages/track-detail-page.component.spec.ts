import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TrackDetailPageComponent } from './track-detail-page.component';

describe('TrackDetailPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [TrackDetailPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG({ theme: { preset: Aura } }),
        MessageService,
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '20000000-0000-0000-0000-000000000001' })),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should render track metadata, credited artists, and DSP distribution statuses without GUIDs', async () => {
    const fixture = TestBed.createComponent(TrackDetailPageComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/api/Tracks/20000000-0000-0000-0000-000000000001/details`,
    );
    req.flush({
      success: true,
      message: 'Track details retrieved.',
      status: 200,
      resource: {
        id: '20000000-0000-0000-0000-000000000001',
        title: 'Desert Lights',
        isrc: 'QZABC2600001',
        releaseDate: '2026-01-15',
        genre: 'Pop',
        status: 'Distributed',
        artists: [
          {
            id: '10000000-0000-0000-0000-000000000001',
            name: 'Amal Al-Kuwari',
            email: 'amal.alkuwari@example.com',
            country: 'Qatar',
          },
        ],
        dsps: [
          {
            dspId: '30000000-0000-0000-0000-000000000001',
            dspName: 'Spotify',
            distributionId: '90000000-0000-0000-0000-000000000001',
            status: 'Live',
            submittedAt: '2026-12-12T16:05:17.874309Z',
          },
          {
            dspId: '30000000-0000-0000-0000-000000000002',
            dspName: 'Apple Music',
            distributionId: '90000000-0000-0000-0000-000000000002',
            status: 'Pending',
            submittedAt: '2026-12-12T16:05:17.874309Z',
          },
        ],
      },
      resourceCount: 1,
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Desert Lights');
    expect(text).toContain('QZABC2600001');
    expect(text).toContain('Amal Al-Kuwari');
    expect(text).toContain('Spotify');
    expect(text).toContain('Apple Music');
    expect(text).toContain('Live');
    expect(text).toContain('Pending');
    expect(text).not.toContain('20000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('30000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('90000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('/api/');
  });
});
