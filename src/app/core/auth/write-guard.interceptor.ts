import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { WriteAccessService } from './write-access.service';

const PROTECTED_WRITE_METHODS = new Set(['POST', 'PATCH']);

export const writeGuardInterceptor: HttpInterceptorFn = (req, next) => {
  if (!PROTECTED_WRITE_METHODS.has(req.method.toUpperCase())) {
    return next(req);
  }

  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }

  if (req.url.toLowerCase().includes('/api/auth/login')) {
    return next(req);
  }

  const authService = inject(AuthService);
  if (authService.isAuthenticated()) {
    return next(req);
  }

  const writeAccess = inject(WriteAccessService);
  writeAccess.promptLogin('Sign in is required before submitting changes.');

  return EMPTY;
};
