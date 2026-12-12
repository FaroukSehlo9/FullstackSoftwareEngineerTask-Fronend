import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LoadingService } from '../../core/services/loading.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col bg-[var(--app-bg)] text-[var(--app-text)]">
      <header
        class="sticky top-0 z-30 border-b border-[var(--app-border)] bg-[var(--app-surface)]/90 backdrop-blur-md"
      >
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a
            routerLink="/tracks"
            class="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[var(--app-text)] no-underline"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--app-accent)]/15 text-[var(--app-accent)]"
            >
              <i class="pi pi-headphones text-sm" aria-hidden="true"></i>
            </span>
            <span>Takwene Track Distribution</span>
          </a>

          <nav aria-label="Main navigation" class="flex items-center gap-2">
            <a
              routerLink="/tracks"
              routerLinkActive="bg-[var(--app-surface-muted)] text-[var(--app-text)]"
              class="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--app-text-muted)] no-underline transition-colors hover:bg-[var(--app-surface-muted)] hover:text-[var(--app-text)]"
            >
              <i class="pi pi-list text-xs" aria-hidden="true"></i>
              <span>Tracks</span>
            </a>
          </nav>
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
  protected readonly loadingService = inject(LoadingService);
}
