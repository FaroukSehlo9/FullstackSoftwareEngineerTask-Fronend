import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { writeGuardInterceptor } from './write-guard.interceptor';
import { WriteAccessService } from './write-access.service';

describe('Auth & Write Guard Interceptors', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let writeAccess: WriteAccessService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([writeGuardInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    writeAccess = TestBed.inject(WriteAccessService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should block unauthenticated POST/PATCH to API and open login prompt', () => {
    let emitted = false;
    http.post(`${environment.apiBaseUrl}/api/Tracks`, { title: 'Test' }).subscribe({
      next: () => {
        emitted = true;
      },
    });

    httpMock.expectNone(`${environment.apiBaseUrl}/api/Tracks`);
    expect(emitted).toBe(false);
    expect(writeAccess.isPromptVisible()).toBe(true);
  });

  it('should attach Bearer token when authenticated', () => {
    const futureExpiry = new Date(Date.now() + 3600_000).toISOString();

    authService.login({ username: 'farouk', password: 'admin' }).subscribe();
    const loginReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Auth/Login`);
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush({
      success: true,
      message: null,
      status: 200,
      resource: {
        accessToken: 'jwt-abc',
        expiresAtUtc: futureExpiry,
        tokenType: 'Bearer',
      },
      resourceCount: 1,
    });

    http.patch(`${environment.apiBaseUrl}/api/Tracks/1/status`, { status: 'Submitted' }).subscribe();
    const patchReq = httpMock.expectOne(`${environment.apiBaseUrl}/api/Tracks/1/status`);
    expect(patchReq.request.headers.get('Authorization')).toBe('Bearer jwt-abc');
    patchReq.flush({ success: true, message: null, status: 200, resource: null, resourceCount: 0 });
  });
});
