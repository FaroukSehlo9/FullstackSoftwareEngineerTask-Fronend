import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should start unauthenticated when no session is stored', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.username()).toBeNull();
  });

  it('should store session signals and persist on login', () => {
    const futureExpiry = new Date(Date.now() + 3600_000).toISOString();
    let loggedInUsername: string | undefined;

    service.login({ username: 'farouk', password: 'admin' }).subscribe((session) => {
      loggedInUsername = session.username;
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/Auth/Login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'farouk', password: 'admin' });

    req.flush({
      success: true,
      message: 'Login successful',
      status: 200,
      resource: {
        accessToken: 'jwt-token-123',
        expiresAtUtc: futureExpiry,
        tokenType: 'Bearer',
      },
      resourceCount: 1,
    });

    expect(loggedInUsername).toBe('farouk');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe('jwt-token-123');
    expect(service.username()).toBe('farouk');

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.username()).toBeNull();
  });
});
