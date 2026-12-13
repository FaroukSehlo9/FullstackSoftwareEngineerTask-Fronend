import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { environment } from '../environments/environment';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG({ theme: { preset: Aura } }),
        MessageService,
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render brand title, navigation, Login button, and developer footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';

    expect(text).toContain('Takwene Track Distribution');
    expect(text).toContain('Tracks');
    expect(text).toContain('Artists');
    expect(text).toContain('DSPs & Enums');
    expect(text).toContain('Login');
    expect(text).toContain('Developed by Farouk Abdelsamie');
  });

  it('should toggle language to Arabic RTL and update footer credit', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const toggleBtn = compiled.querySelector('[data-testid="language-toggle"]') as HTMLButtonElement;
    expect(toggleBtn).toBeTruthy();

    toggleBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem('takwene_lang')).toBe('ar');
    expect(compiled.textContent).toContain('تطوير فاروق عبد السميع');
    expect(compiled.textContent).toContain('تسجيل الدخول');
  });

  it('should route / and /tracks to TracksPageComponent instead of NotFoundComponent', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);

    await router.navigateByUrl('/tracks');
    fixture.detectChanges();

    const enumReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Enums/TrackStatus`);
    enumReq.flush({
      success: true,
      message: null,
      status: 200,
      resource: { enumName: 'TrackStatus', values: [] },
      resourceCount: 1,
    });

    const tracksReq = httpMock.expectOne(
      (request) => request.url === `${environment.apiBaseUrl}/api/Tracks`,
    );
    tracksReq.flush({
      success: true,
      message: null,
      status: 200,
      resource: [],
      resourceCount: 0,
      pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 1 },
    });

    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/tracks');
    expect(compiled.querySelector('app-tracks-page')).toBeTruthy();
    expect(compiled.querySelector('app-not-found')).toBeNull();
    httpMock.verify();
  });

  it('should redirect empty path / to /tracks and resolve /tracks/:id and ** fallback', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);

    await router.navigateByUrl('');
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
    expect(router.url).toBe('/tracks');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-tracks-page')).toBeTruthy();

    await router.navigateByUrl('/tracks/20000000-0000-0000-0000-000000000001');
    fixture.detectChanges();

    httpMock
      .expectOne(
        `${environment.apiBaseUrl}/api/Tracks/20000000-0000-0000-0000-000000000001/details`,
      )
      .flush({
        success: true,
        message: null,
        status: 200,
        resource: {
          id: '20000000-0000-0000-0000-000000000001',
          title: 'Desert Lights',
          isrc: 'QZABC2600001',
          releaseDate: '2026-01-15',
          genre: 'Pop',
          status: 'Distributed',
          artists: [],
          dsps: [],
        },
        resourceCount: 1,
      });

    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/tracks/20000000-0000-0000-0000-000000000001');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('app-track-detail-page'),
    ).toBeTruthy();

    await router.navigateByUrl('/unknown-route');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-not-found')).toBeTruthy();

    httpMock.verify();
  });
});
