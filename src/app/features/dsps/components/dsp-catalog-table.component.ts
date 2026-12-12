import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { InputText } from 'primeng/inputtext';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { TranslationService } from '../../../core/i18n/translation.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { DspItem } from '../models/dsp.model';

interface ProviderVisual {
  icon: string;
  accentClass: string;
}

const PROVIDER_VISUAL_MAP: Record<string, ProviderVisual> = {
  spotify: {
    icon: 'pi pi-volume-up',
    accentClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'apple music': {
    icon: 'pi pi-headphones',
    accentClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  },
  youtube: {
    icon: 'pi pi-play-circle',
    accentClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
};

const DEFAULT_PROVIDER_VISUAL: ProviderVisual = {
  icon: 'pi pi-globe',
  accentClass: 'bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]',
};

@Component({
  selector: 'app-dsp-catalog-table',
  imports: [TableModule, Skeleton, InputText, Tag, EmptyStateComponent, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
    >
      <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('dsps.tableTitle') }}
          </h2>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('dsps.tableSubtitle') }}
            @if (!loading() && !errorMessage()) {
              <span class="ms-1">{{ i18n.tf('dsps.totalCount', { count: totalCount() }) }}</span>
            }
          </p>
        </div>

        <div class="flex items-center gap-2">
          <div class="relative w-full sm:w-72">
            <i
              class="pi pi-search pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-xs text-[var(--app-text-muted)]"
              style="inset-inline-start: 0.875rem;"
              aria-hidden="true"
            ></i>
            <input
              type="search"
              pInputText
              [value]="searchTerm()"
              (input)="onSearchInput($event)"
              [placeholder]="i18n.t('dsps.searchPlaceholder')"
              [attr.aria-label]="i18n.t('dsps.searchAria')"
              class="w-full !ps-10 text-sm"
              style="padding-inline-start: 2.5rem;"
            />
          </div>

          @if (searchTerm()) {
            <app-generic-button
              icon="pi pi-times"
              [ariaLabel]="i18n.t('dsps.clearSearchAria')"
              size="small"
              variant="outlined"
              severity="secondary"
              (clicked)="clearSearch()"
            />
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-3" [attr.aria-label]="i18n.t('dsps.tableTitle')">
          @for (row of skeletonRows; track row) {
            <div
              class="flex items-center justify-between rounded-xl border border-[var(--app-border)] px-4 py-3"
            >
              <div class="flex items-center gap-3">
                <p-skeleton shape="circle" size="2.25rem" />
                <p-skeleton width="9rem" height="1rem" />
              </div>
              <p-skeleton width="14rem" height="0.875rem" />
            </div>
          }
        </div>
      } @else if (errorMessage(); as error) {
        <div
          role="alert"
          class="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 sm:flex-row sm:items-center"
        >
          <div class="flex items-start gap-3">
            <i class="pi pi-exclamation-triangle mt-0.5 text-red-500" aria-hidden="true"></i>
            <div>
              <p class="m-0 text-sm font-semibold text-[var(--app-text)]">
                {{ i18n.t('dsps.errorTitle') }}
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
      } @else if (dsps().length === 0) {
        <app-empty-state
          icon="pi pi-server"
          [title]="i18n.t('dsps.emptyTitle')"
          [description]="i18n.t('dsps.emptyDescription')"
          [actionLabel]="i18n.t('common.refresh')"
          (action)="retry.emit()"
        />
      } @else if (filteredDsps().length === 0) {
        <app-empty-state
          icon="pi pi-filter-slash"
          [title]="i18n.t('dsps.noMatchTitle')"
          [description]="emptySearchDescription()"
          [actionLabel]="i18n.t('dsps.clearFilter')"
          actionIcon="pi pi-times"
          (action)="clearSearch()"
        />
      } @else {
        <p-table
          [value]="filteredDsps()"
          [tableStyle]="{ 'min-width': '24rem' }"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th scope="col">{{ i18n.t('dsps.colProvider') }}</th>
              <th scope="col" class="w-40 text-end">{{ i18n.t('dsps.colCatalogType') }}</th>
            </tr>
          </ng-template>
          <ng-template #body let-dsp>
            <tr>
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    [class]="getProviderVisual(dsp.name).accentClass"
                  >
                    <i [class]="getProviderVisual(dsp.name).icon + ' text-sm'" aria-hidden="true"></i>
                  </span>
                  <span class="font-medium text-[var(--app-text)]">{{ dsp.name }}</span>
                </div>
              </td>
              <td class="text-end">
                <p-tag
                  [value]="i18n.t('dsps.referenceBadge')"
                  severity="secondary"
                  icon="pi pi-lock"
                  [rounded]="true"
                />
              </td>
            </tr>
          </ng-template>
        </p-table>
      }
    </section>
  `,
})
export class DspCatalogTableComponent {
  protected readonly i18n = inject(TranslationService);

  readonly dsps = input.required<DspItem[]>();
  readonly totalCount = input<number>(0);
  readonly loading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly retry = output<void>();

  protected readonly searchTerm = signal('');
  protected readonly skeletonRows = [1, 2, 3];
  protected readonly emptySearchDescription = computed(() =>
    this.i18n.tf('dsps.noMatchDescription', { query: this.searchTerm() }),
  );

  protected readonly filteredDsps = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.dsps();
    }

    return this.dsps().filter((dsp) => dsp.name.toLowerCase().includes(query));
  });

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
  }

  protected getProviderVisual(name: string): ProviderVisual {
    return PROVIDER_VISUAL_MAP[name.trim().toLowerCase()] ?? DEFAULT_PROVIDER_VISUAL;
  }
}
