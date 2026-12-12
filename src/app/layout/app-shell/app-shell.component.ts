import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { LoadingService } from '../../core/services/loading.service';
import { NotificationService } from '../../core/services/notification.service';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';

interface NavLinkItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col bg-[var(--app-bg)] text-[var(--app-text)]">
      <header
        class="sticky top-0 z-30 border-b border-[var(--app-border)] bg-[var(--app-surface)]/90 backdrop-blur-md"
      >
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div class="flex items-center gap-6">
            <a
              routerLink="/tracks"
              class="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[var(--app-text)] no-underline"
            >
              <span
                class="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--app-accent)]/15 text-[var(--app-accent)]"
              >
                <i class="pi pi-headphones text-sm" aria-hidden="true"></i>
              </span>
              <span class="hidden sm:inline">Takwene Track Distribution</span>
              <span class="sm:hidden">Takwene</span>
            </a>

            <nav aria-label="Main navigation" class="flex items-center gap-1">
              @for (item of navLinks; track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-[var(--app-surface-muted)] text-[var(--app-text)]"
                  class="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--app-text-muted)] no-underline transition-colors hover:bg-[var(--app-surface-muted)] hover:text-[var(--app-text)]"
                >
                  <i [class]="item.icon + ' text-xs'" aria-hidden="true"></i>
                  <span>{{ item.label }}</span>
                </a>
              }
            </nav>
          </div>

          <div class="flex items-center gap-2.5">
            @if (authService.isAuthenticated()) {
              <span
                class="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--app-text)]"
              >
                <i class="pi pi-user text-[11px] text-[var(--app-accent)]" aria-hidden="true"></i>
                <span>{{ authService.username() }}</span>
              </span>
              <app-generic-button
                label="Logout"
                icon="pi pi-sign-out"
                size="small"
                variant="outlined"
                severity="secondary"
                (clicked)="onLogout()"
              />
            } @else {
              <app-generic-button
                label="Login"
                icon="pi pi-sign-in"
                size="small"
                variant="outlined"
                (clicked)="onLogin()"
              />
            }
          </div>
        </div>

        <div class="relative h-0.5 w-full overflow-hidden bg-transparent" aria-hidden="true">
          @if (loadingService.isLoading()) {
            <div class="app-loading-bar h-full w-1/3 bg-[var(--app-accent)]"></div>
          }
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <router-outlet />
      </main>

      <footer class="border-t border-[var(--app-border)] bg-[var(--app-surface)]">
        <div
          class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-xs text-[var(--app-text-muted)] sm:px-6"
        >
          <span>Takwene Track Distribution</span>
          <span>Track Catalog &amp; DSP Statuses</span>
        </div>
      </footer>
    </div>
  `,
  styles: `
    .app-loading-bar {
      animation: app-indeterminate 1.2s ease-in-out infinite;
    }

    @keyframes app-indeterminate {
      0% {
        transform: translateX(-100%);
      }
      50% {
        transform: translateX(120%);
      }
      100% {
        transform: translateX(320%);
      }
    }
  `,
})
export class AppShellComponent {
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  protected readonly authService = inject(AuthService);
  protected readonly loadingService = inject(LoadingService);

  // Ready to receive Artists and DSPs / Enums navigation links in subsequent steps.
  protected readonly navLinks: readonly NavLinkItem[] = [
    { label: 'Tracks', route: '/tracks', icon: 'pi pi-list' },
  ];

  protected onLogin(): void {
    const currentUrl = this.router.url;
    const queryParams =
      currentUrl && !currentUrl.startsWith('/login') ? { returnUrl: currentUrl } : undefined;
    void this.router.navigate(['/login'], { queryParams });
  }

  protected onLogout(): void {
    this.authService.logout();
    this.notifications.info('You have been signed out.', 'Signed out');
  }
}
