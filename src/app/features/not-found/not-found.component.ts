import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationService } from '../../core/i18n/translation.service';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';

@Component({
  selector: 'app-not-found',
  imports: [GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-6 py-14 text-center shadow-xs"
    >
      <span
        class="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]"
      >
        <i class="pi pi-compass text-2xl" aria-hidden="true"></i>
      </span>
      <p class="m-0 text-xs font-semibold uppercase tracking-widest text-[var(--app-accent)]">
        404
      </p>
      <h1 class="mt-2 mb-0 text-2xl font-bold tracking-tight text-[var(--app-text)]">
        {{ i18n.t('notFound.title') }}
      </h1>
      <p class="mt-3 mb-6 text-sm text-[var(--app-text-muted)]">
        {{ i18n.t('notFound.description') }}
      </p>
      <app-generic-button
        [label]="i18n.t('notFound.backToTracks')"
        icon="pi pi-arrow-left"
        (clicked)="goToTracks()"
      />
    </section>
  `,
})
export class NotFoundComponent {
  private readonly router = inject(Router);
  protected readonly i18n = inject(TranslationService);

  protected goToTracks(): void {
    void this.router.navigate(['/tracks']);
  }
}
