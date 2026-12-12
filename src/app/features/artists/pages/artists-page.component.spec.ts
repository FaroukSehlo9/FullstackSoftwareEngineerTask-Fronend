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
import { ArtistsPageComponent } from './artists-page.component';

describe('ArtistsPageComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let writeAccess: WriteAccessService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [ArtistsPageComponent],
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

  it('should render artists without GUIDs or API paths and filter by name/email/country', async () => {
    const fixture = TestBed.createComponent(ArtistsPageComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (request) => request.url === `${environment.apiBaseUrl}/api/Artists`,
    );
    req.flush({
      success: true,
      message: 'Artists retrieved.',
      status: 200,
      resource: [
        {
          id: '10000000-0000-0000-0000-000000000001',
          name: 'Amal Al-Kuwari',
          email: 'amal.alkuwari@example.com',
          country: 'Qatar',
        },
        {
          id: '10000000-0000-0000-0000-000000000002',
          name: 'Youssef Nassar',
          email: 'youssef.nassar@example.com',
          country: 'Egypt',
        },
      ],
      resourceCount: 2,
      pagination: { page: 1, pageSize: 20, totalCount: 2, totalPages: 1 },
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Amal Al-Kuwari');
    expect(text).toContain('Youssef Nassar');
    expect(text).toContain('Qatar');
    expect(text).toContain('Egypt');
    expect(text).not.toContain('10000000-0000-0000-0000-000000000001');
    expect(text).not.toContain('/api/');

    const searchInput = el.querySelector('input[type="search"]') as HTMLInputElement;
    const searchIcon = el.querySelector('i.pi-search') as HTMLElement;
    expect(searchInput).toBeTruthy();
    expect(searchInput.classList.contains('!ps-10')).toBe(true);
    expect(searchInput.style.paddingInlineStart).toBe('2.5rem');
    expect(searchIcon.classList.contains('pointer-events-none')).toBe(true);
    expect(searchIcon.style.insetInlineStart).toBe('0.875rem');

    searchInput.value = 'qatar';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.textContent).toContain('Amal Al-Kuwari');
    expect(el.textContent).not.toContain('Youssef Nassar');
  });

  it('should trigger WriteAccessService prompt when Add Artist is clicked while unauthenticated', async () => {
    const fixture = TestBed.createComponent(ArtistsPageComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (request) => request.url === `${environment.apiBaseUrl}/api/Artists`,
    );
    req.flush({
      success: true,
      message: 'Artists retrieved.',
      status: 200,
      resource: [],
      resourceCount: 0,
      pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 1 },
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      onAddArtistClick: () => Promise<void>;
      createDialogVisible: () => boolean;
    };

    expect(authService.isAuthenticated()).toBe(false);
    const clickPromise = component.onAddArtistClick();
    expect(writeAccess.isPromptVisible()).toBe(true);
    expect(component.createDialogVisible()).toBe(false);

    writeAccess.cancel();
    await clickPromise;
    expect(writeAccess.isPromptVisible()).toBe(false);
    expect(component.createDialogVisible()).toBe(false);
  });
});
