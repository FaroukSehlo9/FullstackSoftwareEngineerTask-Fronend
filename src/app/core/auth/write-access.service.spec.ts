import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { WriteAccessService } from './write-access.service';

describe('WriteAccessService', () => {
  let service: WriteAccessService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(WriteAccessService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should open prompt when unauthenticated and resolve false on cancel', async () => {
    const allowedPromise = service.ensureAuthenticated('Create a new track', '/tracks');
    expect(service.isPromptVisible()).toBe(true);
    expect(service.pendingActionDescription()).toBe('Create a new track');

    service.cancel();

    const allowed = await allowedPromise;
    expect(allowed).toBe(false);
    expect(service.isPromptVisible()).toBe(false);
  });

  it('should navigate to /login with returnUrl when Go to Login is clicked', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const allowedPromise = service.ensureAuthenticated('Update track status', '/tracks/42');
    expect(service.isPromptVisible()).toBe(true);

    service.goToLogin();

    const allowed = await allowedPromise;
    expect(allowed).toBe(false);
    expect(service.isPromptVisible()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/tracks/42' },
    });
  });
});
