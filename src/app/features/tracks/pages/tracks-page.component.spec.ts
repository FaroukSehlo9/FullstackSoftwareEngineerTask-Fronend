import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TracksPageComponent } from './tracks-page.component';

describe('TracksPageComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let writeAccess: WriteAccessService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [TracksPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG({ theme: { preset: Aura } }),
        MessageService,
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    writeAccess = TestBed.inject(WriteAccessService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should render tracks without GUIDs or API paths and filter by search query', async () => {
    const fixture = TestBed.createComponent(TracksPageComponent);
    fixture.detectChanges();

    const enumReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums/TrackStatus`);
    enumReq.flush({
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

    const tracksReq = httpMock.expectOne(
      (request) => request.url === `${environment.apiBaseUrl}/api/Tracks`,
    );
    tracksReq.flush({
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
        {
          id: '20000000-0000-0000-0000-000000000005',
          title: 'Neon Courtyard',
          artistId: '10000000-0000-0000-0000-000000000002',
          artistName: 'Youssef Nassar',
          isrc: 'QZABC2600005',
          releaseDate: '0001-01-01',
          genre: 'Electronic',
          status: 'Submitted',
        },
      ],
      resourceCount: 2,
      pagination: { page: 1, pageSize: 20, totalCount: 2, totalPages: 1 },
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Cairo Afterglow');
    expect(text).toContain('Neon Courtyard');
    expect(text).toContain('Amal Al-Kuwari');
    expect(text).toContain('Draft');
    expect(text).toContain('Submitted');
    expect(text).toContain('Not set');
    expect(text).not.toContain('20000000-0000-0000-0000-000000000004');
    expect(text).not.toContain('10000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('/api/');

    const searchInput = el.querySelector('input[type="search"]') as HTMLInputElement;
    const searchIcon = el.querySelector('i.pi-search') as HTMLElement;
    expect(searchInput.classList.contains('!ps-10')).toBe(true);
    expect(searchInput.style.paddingInlineStart).toBe('2.5rem');
    expect(searchIcon.classList.contains('pointer-events-none')).toBe(true);
    expect(searchIcon.style.insetInlineStart).toBe('0.875rem');

    searchInput.value = 'neon';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.textContent).toContain('Neon Courtyard');
    expect(el.textContent).not.toContain('Cairo Afterglow');
  });

  it('should trigger WriteAccessService prompt on Add Track when unauthenticated', async () => {
    const fixture = TestBed.createComponent(TracksPageComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums/TrackStatus`).flush({
      success: true,
      message: null,
      status: 200,
      resource: { enumName: 'TrackStatus', values: [] },
      resourceCount: 1,
    });
    httpMock
      .expectOne((request) => request.url === `${environment.apiBaseUrl}/api/Tracks`)
      .flush({
        success: true,
        message: null,
        status: 200,
        resource: [],
        resourceCount: 0,
        pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 1 },
      });

    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      onAddTrackClick: () => Promise<void>;
      createDialogVisible: () => boolean;
    };

    expect(authService.isAuthenticated()).toBe(false);
    const pending = component.onAddTrackClick();
    expect(writeAccess.isPromptVisible()).toBe(true);
    expect(component.createDialogVisible()).toBe(false);

    writeAccess.cancel();
    await pending;
    expect(writeAccess.isPromptVisible()).toBe(false);
  });
});
