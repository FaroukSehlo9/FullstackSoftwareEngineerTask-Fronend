import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { LoadingService } from '../../core/services/loading.service';
import { NotificationService } from '../../core/services/notification.service';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';

interface NavLinkItem {
  labelKey: 'nav.tracks' | 'nav.artists' | 'nav.dsps';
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
        <div
          class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6"
        >
          <div class="flex min-w-0 items-center gap-4 sm:gap-6">
            <a
              routerLink="/tracks"
              class="flex shrink-0 items-center gap-2.5 text-base font-semibold tracking-tight text-[var(--app-text)] no-underline"
            >
              <span
                class="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--app-accent)]/15 text-[var(--app-accent)]"
              >
                <i class="pi pi-headphones text-sm" aria-hidden="true"></i>
              </span>
              <span class="hidden md:inline">{{ i18n.t('app.brand') }}</span>
              <span class="md:hidden">{{ i18n.t('app.brandShort') }}</span>
            </a>

            <nav aria-label="Main navigation" class="flex items-center gap-1 sm:gap-2">
              @for (item of navLinks; track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-[var(--app-surface-muted)] text-[var(--app-text)]"
                  class="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap text-[var(--app-text-muted)] no-underline transition-colors hover:bg-[var(--app-surface-muted)] hover:text-[var(--app-text)] sm:px-3"
                >
                  <i [class]="item.icon + ' text-xs'" aria-hidden="true"></i>
                  <span>{{ i18n.t(item.labelKey) }}</span>
                </a>
              }
            </nav>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              (click)="i18n.toggleLanguage()"
              [attr.aria-label]="i18n.t('nav.languageSwitchAria')"
              data-testid="language-toggle"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--app-text-muted)] transition-colors hover:bg-[var(--app-surface-muted)] hover:text-[var(--app-text)]"
            >
              <i class="pi pi-globe text-xs text-[var(--app-accent)]" aria-hidden="true"></i>
              <span [class.font-bold]="i18n.language() === 'en'" [class.text-[var(--app-text)]]="i18n.language() === 'en'">
                EN
              </span>
              <span class="opacity-40">/</span>
              <span [class.font-bold]="i18n.language() === 'ar'" [class.text-[var(--app-text)]]="i18n.language() === 'ar'">
                AR
              </span>
            </button>

            @if (authService.isAuthenticated()) {
              <span
                class="hidden items-center gap-1.5 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--app-text)] sm:inline-flex"
              >
                <i class="pi pi-user text-[11px] text-[var(--app-accent)]" aria-hidden="true"></i>
                <span>{{ authService.username() }}</span>
              </span>
              <app-generic-button
                [label]="i18n.t('nav.logout')"
                icon="pi pi-sign-out"
                size="small"
                variant="outlined"
                severity="secondary"
                (clicked)="onLogout()"
              />
            } @else {
              <app-generic-button
                [label]="i18n.t('nav.login')"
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
          class="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-[var(--app-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <span class="font-medium text-[var(--app-text)]">{{ i18n.t('footer.credit') }}</span>
          <span>{{ i18n.t('footer.subtitle') }}</span>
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
  protected readonly i18n = inject(TranslationService);

  protected readonly navLinks: readonly NavLinkItem[] = [
    { labelKey: 'nav.tracks', route: '/tracks', icon: 'pi pi-list' },
    { labelKey: 'nav.artists', route: '/artists', icon: 'pi pi-users' },
    { labelKey: 'nav.dsps', route: '/dsps', icon: 'pi pi-server' },
  ];

  protected onLogin(): void {
    const currentUrl = this.router.url;
    const queryParams =
      currentUrl && !currentUrl.startsWith('/login') ? { returnUrl: currentUrl } : undefined;
    void this.router.navigate(['/login'], { queryParams });
  }

  protected onLogout(): void {
    this.authService.logout();
    this.notifications.info(
      this.i18n.t('auth.signedOutMessage'),
      this.i18n.t('auth.signedOutTitle'),
    );
  }
}
