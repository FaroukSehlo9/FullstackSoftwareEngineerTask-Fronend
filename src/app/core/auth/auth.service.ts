import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GeneralResponse } from '../models/general-response.model';
import { AuthSessionDto, AuthTokenResponseDto, LoginRequestDto } from './auth.models';

const AUTH_STORAGE_KEY = 'takwene_auth_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthSessionDto | null>(this.restoreSession());

  readonly token = computed(() => {
    const current = this.session();
    if (!current || this.isExpired(current.expiresAtUtc)) {
      return null;
    }
    return current.accessToken;
  });

  readonly username = computed(() => {
    const current = this.session();
    if (!current || this.isExpired(current.expiresAtUtc)) {
      return null;
    }
    return current.username;
  });

  readonly isAuthenticated = computed(() => this.token() !== null);

  login(credentials: LoginRequestDto): Observable<AuthSessionDto> {
    const payload: LoginRequestDto = {
      username: credentials.username.trim(),
      password: credentials.password,
    };

    return this.http
      .post<GeneralResponse<AuthTokenResponseDto>>(
        `${environment.apiBaseUrl}/api/Auth/Login`,
        payload,
      )
      .pipe(
        map((response) => {
          if (!response.success || !response.resource?.accessToken) {
            throw new Error(response.message ?? 'Invalid username or password.');
          }

          return {
            accessToken: response.resource.accessToken,
            expiresAtUtc: response.resource.expiresAtUtc,
            tokenType: response.resource.tokenType ?? 'Bearer',
            username: payload.username,
          };
        }),
        tap((newSession) => {
          this.setSession(newSession);
        }),
      );
  }

  logout(): void {
    this.setSession(null);
  }

  private setSession(session: AuthSessionDto | null): void {
    this.session.set(session);

    try {
      if (session) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
  }

  private restoreSession(): AuthSessionDto | null {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as Partial<AuthSessionDto>;
      if (
        typeof parsed.accessToken !== 'string' ||
        parsed.accessToken.length === 0 ||
        typeof parsed.username !== 'string' ||
        typeof parsed.expiresAtUtc !== 'string' ||
        this.isExpired(parsed.expiresAtUtc)
      ) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }

      return {
        accessToken: parsed.accessToken,
        expiresAtUtc: parsed.expiresAtUtc,
        tokenType: typeof parsed.tokenType === 'string' ? parsed.tokenType : 'Bearer',
        username: parsed.username,
      };
    } catch {
      return null;
    }
  }

  private isExpired(expiresAtUtc: string): boolean {
    const timestamp = Date.parse(expiresAtUtc);
    return Number.isNaN(timestamp) || timestamp <= Date.now();
  }
}
