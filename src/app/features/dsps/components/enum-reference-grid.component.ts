import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { Skeleton } from 'primeng/skeleton';
import { Tag } from 'primeng/tag';
import { TranslationService } from '../../../core/i18n/translation.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EnumDefinitionDto } from '../models/enum.model';

@Component({
  selector: 'app-enum-reference-grid',
  imports: [Skeleton, Tag, EmptyStateComponent, GenericButtonComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <div>
        <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text)]">
          {{ i18n.t('enums.title') }}
        </h2>
        <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
          {{ i18n.t('enums.subtitle') }}
        </p>
      </div>

      @if (loading()) {
        <div class="grid gap-4 md:grid-cols-2" [attr.aria-label]="i18n.t('enums.title')">
          @for (card of skeletonCards; track card) {
            <div
              class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs"
            >
              <div class="mb-4 flex items-center justify-between">
                <p-skeleton width="8rem" height="1.25rem" />
                <p-skeleton width="4rem" height="1.5rem" borderRadius="9999px" />
              </div>
              <div class="space-y-2.5">
                <p-skeleton width="100%" height="2.25rem" />
                <p-skeleton width="100%" height="2.25rem" />
                <p-skeleton width="100%" height="2.25rem" />
              </div>
            </div>
          }
        </div>
      } @else if (errorMessage(); as error) {
        <div
          role="alert"
          class="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 sm:flex-row sm:items-center"
        >
          <div class="flex items-start gap-3">
            <i class="pi pi-exclamation-triangle mt-0.5 text-red-500" aria-hidden="true"></i>
            <div>
              <p class="m-0 text-sm font-semibold text-[var(--app-text)]">
                {{ i18n.t('enums.errorTitle') }}
              </p>
              <p class="mt-0.5 mb-0 text-xs text-[var(--app-text-muted)]">{{ error }}</p>
            </div>
          </div>
          <app-generic-button
            [label]="i18n.t('common.retry')"
            icon="pi pi-refresh"
            size="small"
            severity="danger"
            variant="outlined"
            (clicked)="retry.emit()"
          />
        </div>
      } @else if (enums().length === 0) {
        <app-empty-state
          icon="pi pi-tags"
          [title]="i18n.t('enums.emptyTitle')"
          [description]="i18n.t('enums.emptyDescription')"
          [actionLabel]="i18n.t('common.refresh')"
          (action)="retry.emit()"
        />
      } @else {
        <div class="grid gap-4 md:grid-cols-2">
          @for (enumDef of enums(); track enumDef.enumName) {
            <article
              class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs"
            >
              <div class="mb-4 flex items-center justify-between gap-3">
                <h3 class="m-0 text-base font-semibold text-[var(--app-text)]">
                  {{ i18n.translateEnumTitle(enumDef.enumName) }}
                </h3>
                <p-tag
                  [value]="i18n.tf('enums.valuesCount', { count: enumDef.values.length })"
                  severity="info"
                  [rounded]="true"
                />
              </div>

              <ul class="m-0 list-none space-y-2 p-0">
                @for (item of enumDef.values; track item.value) {
                  <li
                    class="flex items-center justify-between rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/40 px-3.5 py-2.5"
                  >
                    <app-status-badge [status]="item.name" />
                    <span class="font-mono text-xs text-[var(--app-text-muted)]">
                      {{ i18n.t('enums.codePrefix') }} {{ item.value }}
                    </span>
                  </li>
                }
              </ul>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class EnumReferenceGridComponent {
  protected readonly i18n = inject(TranslationService);

  readonly enums = input.required<EnumDefinitionDto[]>();
  readonly loading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly retry = output<void>();

  protected readonly skeletonCards = [1, 2];
}
