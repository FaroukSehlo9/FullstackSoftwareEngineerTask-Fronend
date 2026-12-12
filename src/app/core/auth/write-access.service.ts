import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { defer, EMPTY, from, Observable, switchMap } from 'rxjs';
import { AuthService } from './auth.service';

const DEFAULT_RETURN_URL = '/tracks';
const DEFAULT_ACTION_DESCRIPTION = 'You need to sign in to create or modify records.';

@Injectable({ providedIn: 'root' })
export class WriteAccessService {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isPromptVisible = signal(false);
  readonly pendingActionDescription = signal<string>(DEFAULT_ACTION_DESCRIPTION);
  readonly returnUrl = signal<string>(DEFAULT_RETURN_URL);

  private pendingResolver: ((allowed: boolean) => void) | null = null;

  canExecuteWrite(): boolean {
    return this.authService.isAuthenticated();
  }

  ensureAuthenticated(actionDescription?: string, targetReturnUrl?: string): Promise<boolean> {
    if (this.authService.isAuthenticated()) {
      return Promise.resolve(true);
    }

    this.resolvePending(false);
    this.configurePrompt(actionDescription, targetReturnUrl);
    this.isPromptVisible.set(true);

    return new Promise<boolean>((resolve) => {
      this.pendingResolver = resolve;
    });
  }

  guardWrite$<T>(
    execute: () => Observable<T>,
    actionDescription?: string,
    targetReturnUrl?: string,
  ): Observable<T> {
    return defer(() => from(this.ensureAuthenticated(actionDescription, targetReturnUrl))).pipe(
      switchMap((allowed) => (allowed ? execute() : EMPTY)),
    );
  }

  promptLogin(actionDescription?: string, targetReturnUrl?: string): void {
    if (this.authService.isAuthenticated()) {
      return;
    }

    this.configurePrompt(actionDescription, targetReturnUrl);
    this.isPromptVisible.set(true);
  }

  goToLogin(): void {
    const targetReturnUrl = this.returnUrl();
    this.isPromptVisible.set(false);
    this.resolvePending(false);

    void this.router.navigate(['/login'], {
      queryParams: { returnUrl: targetReturnUrl },
    });
  }

  cancel(): void {
    this.isPromptVisible.set(false);
    this.resolvePending(false);
  }

  private configurePrompt(actionDescription?: string, targetReturnUrl?: string): void {
    const description = actionDescription?.trim();
    this.pendingActionDescription.set(
      description && description.length > 0 ? description : DEFAULT_ACTION_DESCRIPTION,
    );

    const candidateUrl = targetReturnUrl ?? this.router.url;
    this.returnUrl.set(this.normalizeReturnUrl(candidateUrl));
  }

  private normalizeReturnUrl(url: string | null | undefined): string {
    if (!url || !url.startsWith('/') || url.startsWith('//') || url.startsWith('/login')) {
      return DEFAULT_RETURN_URL;
    }
    return url;
  }

  private resolvePending(allowed: boolean): void {
    if (this.pendingResolver) {
      const resolve = this.pendingResolver;
      this.pendingResolver = null;
      resolve(allowed);
    }
  }
}
