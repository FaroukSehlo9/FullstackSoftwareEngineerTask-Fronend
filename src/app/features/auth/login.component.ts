import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { finalize } from 'rxjs';
import { extractApiError, isHttpErrorHandled } from '../../core/api/api-error.util';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, InputText, Password, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-md py-4 sm:py-8">
      <div
        class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs sm:p-8"
      >
        <div class="mb-6 flex items-center gap-3">
          <span
            class="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--app-accent)]/15 text-[var(--app-accent)]"
          >
            <i class="pi pi-sign-in text-lg" aria-hidden="true"></i>
          </span>
          <div>
            <h1 class="m-0 text-xl font-bold tracking-tight text-[var(--app-text)]">Sign in</h1>
            <p class="mt-0.5 mb-0 text-sm text-[var(--app-text-muted)]">
              Authenticate to enable track and distribution updates
            </p>
          </div>
        </div>

        @if (authService.isAuthenticated()) {
          <div
            class="mb-6 flex items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)] px-4 py-3 text-sm"
          >
            <div class="flex items-center gap-2 text-[var(--app-text)]">
              <i class="pi pi-check-circle text-[var(--app-accent)]" aria-hidden="true"></i>
              <span>
                Signed in as <strong>{{ authService.username() }}</strong>
              </span>
            </div>
            <app-generic-button
              label="Continue"
              size="small"
              variant="text"
              (clicked)="navigateToReturnUrl()"
            />
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
          <div class="space-y-1.5">
            <label for="login-username" class="block text-sm font-medium text-[var(--app-text)]">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              pInputText
              formControlName="username"
              autocomplete="username"
              placeholder="Enter username"
              class="w-full"
              [class.ng-invalid]="showFieldError('username')"
              [class.ng-dirty]="showFieldError('username')"
            />
            @if (showFieldError('username')) {
              <p class="m-0 text-xs text-red-500">Username is required.</p>
            }
          </div>

          <div class="space-y-1.5">
            <label for="login-password" class="block text-sm font-medium text-[var(--app-text)]">
              Password
            </label>
            <p-password
              inputId="login-password"
              formControlName="password"
              [feedback]="false"
              [toggleMask]="true"
              [fluid]="true"
              autocomplete="current-password"
              placeholder="Enter password"
            />
            @if (showFieldError('password')) {
              <p class="m-0 text-xs text-red-500">Password is required.</p>
            }
          </div>

          <div class="pt-2">
            <app-generic-button
              type="submit"
              label="Sign in"
              icon="pi pi-sign-in"
              [fluid]="true"
              [loading]="isSubmitting()"
              [disabled]="isSubmitting()"
            />
          </div>
        </form>
      </div>
    </section>
  `,
})
export class LoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  protected readonly authService = inject(AuthService);

  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);

  protected readonly returnUrl = computed(() => {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl');
    if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) {
      return '/tracks';
    }
    return raw;
  });

  protected readonly form = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected showFieldError(controlName: 'username' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || this.submitted());
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.authService
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (session) => {
          this.notifications.success(`Welcome back, ${session.username}.`, 'Signed in');
          this.navigateToReturnUrl();
        },
        error: (error: unknown) => {
          if (!isHttpErrorHandled(error)) {
            this.notifications.error(extractApiError(error, 'Unable to sign in.'));
          }
        },
      });
  }

  protected navigateToReturnUrl(): void {
    void this.router.navigateByUrl(this.returnUrl());
  }
}
