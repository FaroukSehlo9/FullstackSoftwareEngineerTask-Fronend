import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        providePrimeNG({ theme: { preset: Aura } }),
        MessageService,
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ returnUrl: '/tracks/10' }),
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should render clean username and password fields without demo credentials', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Demo credentials');
    expect(text).not.toContain('Use demo');
  });

  it('should authenticate and redirect to returnUrl on valid submit', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const component = fixture.componentInstance as unknown as {
      form: { setValue: (v: { username: string; password: string }) => void };
      onSubmit: () => void;
    };

    component.form.setValue({ username: 'farouk', password: 'admin' });
    component.onSubmit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Auth/Login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'farouk', password: 'admin' });

    req.flush({
      success: true,
      message: 'OK',
      status: 200,
      resource: {
        accessToken: 'jwt-token',
        expiresAtUtc: new Date(Date.now() + 3600_000).toISOString(),
        tokenType: 'Bearer',
      },
      resourceCount: 1,
    });

    expect(navigateSpy).toHaveBeenCalledWith('/tracks/10');
  });
});
