import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { TranslationService } from '../../../core/i18n/translation.service';
import { PaginationMeta } from '../../../core/models/general-response.model';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { ArtistItem } from '../models/artist.model';

interface CountryOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-artists-table',
  imports: [
    FormsModule,
    TableModule,
    Skeleton,
    InputText,
    Select,
    Tag,
    EmptyStateComponent,
    GenericButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
    >
      <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('artists.tableTitle') }}
          </h2>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('artists.tableSubtitle') }}
            @if (!loading() && !errorMessage()) {
              <span class="ms-1">{{ i18n.tf('artists.totalCount', { count: totalCount() }) }}</span>
            }
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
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
              [placeholder]="i18n.t('artists.searchPlaceholder')"
              [attr.aria-label]="i18n.t('artists.searchAria')"
              class="w-full !ps-10 text-sm"
              style="padding-inline-start: 2.5rem;"
            />
          </div>

          <p-select
            [options]="countryOptions()"
            [ngModel]="selectedCountry()"
            (ngModelChange)="onCountryChange($event)"
            optionLabel="label"
            optionValue="value"
            [placeholder]="i18n.t('artists.allCountries')"
            [showClear]="true"
            [ariaLabel]="i18n.t('artists.countryFilterAria')"
            class="w-full sm:w-44"
          />

          @if (hasActiveFilters()) {
            <app-generic-button
              icon="pi pi-times"
              [ariaLabel]="i18n.t('artists.clearSearchAria')"
              size="small"
              variant="outlined"
              severity="secondary"
              (clicked)="clearFilters()"
            />
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-3" [attr.aria-label]="i18n.t('artists.tableTitle')">
          @for (row of skeletonRows; track row) {
            <div
              class="flex items-center justify-between rounded-xl border border-[var(--app-border)] px-4 py-3"
            >
              <div class="flex items-center gap-3">
                <p-skeleton shape="circle" size="2.25rem" />
                <div class="space-y-1.5">
                  <p-skeleton width="9rem" height="1rem" />
                  <p-skeleton width="12rem" height="0.75rem" />
                </div>
              </div>
              <p-skeleton width="5rem" height="1.5rem" borderRadius="9999px" />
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
                {{ i18n.t('artists.errorTitle') }}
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
      } @else if (artists().length === 0) {
        <app-empty-state
          icon="pi pi-users"
          [title]="i18n.t('artists.emptyTitle')"
          [description]="i18n.t('artists.emptyDescription')"
          [actionLabel]="i18n.t('common.refresh')"
          (action)="retry.emit()"
        />
      } @else if (filteredArtists().length === 0) {
        <app-empty-state
          icon="pi pi-filter-slash"
          [title]="i18n.t('artists.noMatchTitle')"
          [description]="i18n.t('artists.noMatchDescription')"
          [actionLabel]="i18n.t('artists.clearFilter')"
          actionIcon="pi pi-times"
          (action)="clearFilters()"
        />
      } @else {
        <p-table
          [value]="filteredArtists()"
          [tableStyle]="{ 'min-width': '34rem' }"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th scope="col">{{ i18n.t('artists.colArtist') }}</th>
              <th scope="col">{{ i18n.t('artists.colEmail') }}</th>
              <th scope="col" class="w-40 text-end">{{ i18n.t('artists.colCountry') }}</th>
            </tr>
          </ng-template>
          <ng-template #body let-artist>
            <tr>
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--app-accent)]/15 text-xs font-bold text-[var(--app-accent)]"
                  >
                    {{ getInitials(artist.name) }}
                  </span>
                  <span class="font-medium text-[var(--app-text)]">
                    {{ artist.name || i18n.t('artists.unnamedArtist') }}
                  </span>
                </div>
              </td>
              <td>
                @if (artist.email) {
                  <a
                    [href]="'mailto:' + artist.email"
                    class="inline-flex items-center gap-1.5 text-sm text-[var(--app-text-muted)] no-underline hover:text-[var(--app-text)]"
                  >
                    <i class="pi pi-envelope text-xs" aria-hidden="true"></i>
                    <span>{{ artist.email }}</span>
                  </a>
                } @else {
                  <span class="text-sm text-[var(--app-text-muted)]">
                    {{ i18n.t('artists.noEmail') }}
                  </span>
                }
              </td>
              <td class="text-end">
                <p-tag
                  [value]="artist.country || i18n.t('artists.noCountry')"
                  severity="secondary"
                  icon="pi pi-map-marker"
                  [rounded]="true"
                />
              </td>
            </tr>
          </ng-template>
        </p-table>

        @if (pagination(); as pageMeta) {
          @if (pageMeta.totalPages > 1) {
            <div
              class="mt-4 flex items-center justify-between border-t border-[var(--app-border)] pt-4 text-xs text-[var(--app-text-muted)]"
            >
              <span>
                {{
                  i18n.tf('artists.pageInfo', {
                    page: pageMeta.page,
                    totalPages: pageMeta.totalPages,
                  })
                }}
              </span>
              <div class="flex items-center gap-2">
                <app-generic-button
                  [label]="i18n.t('artists.previousPage')"
                  icon="pi pi-chevron-left"
                  size="small"
                  variant="outlined"
                  severity="secondary"
                  [disabled]="pageMeta.page <= 1"
                  (clicked)="pageChange.emit(pageMeta.page - 1)"
                />
                <app-generic-button
                  [label]="i18n.t('artists.nextPage')"
                  icon="pi pi-chevron-right"
                  iconPos="right"
                  size="small"
                  variant="outlined"
                  severity="secondary"
                  [disabled]="pageMeta.page >= pageMeta.totalPages"
                  (clicked)="pageChange.emit(pageMeta.page + 1)"
                />
              </div>
            </div>
          }
        }
      }
    </section>
  `,
})
export class ArtistsTableComponent {
  protected readonly i18n = inject(TranslationService);

  readonly artists = input.required<ArtistItem[]>();
  readonly totalCount = input<number>(0);
  readonly pagination = input<PaginationMeta | null>(null);
  readonly loading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly retry = output<void>();
  readonly pageChange = output<number>();

  protected readonly searchTerm = signal('');
  protected readonly selectedCountry = signal<string | null>(null);
  protected readonly skeletonRows = [1, 2, 3];

  protected readonly countryOptions = computed<CountryOption[]>(() => {
    const unique = Array.from(
      new Set(
        this.artists()
          .map((artist) => artist.country.trim())
          .filter((country) => country.length > 0),
      ),
    ).sort((a, b) => a.localeCompare(b));

    return unique.map((country) => ({ label: country, value: country }));
  });

  protected readonly hasActiveFilters = computed(
    () => this.searchTerm().trim().length > 0 || this.selectedCountry() !== null,
  );

  protected readonly filteredArtists = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const countryFilter = this.selectedCountry();

    return this.artists().filter((artist) => {
      if (countryFilter && artist.country !== countryFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        artist.name.toLowerCase().includes(query) ||
        artist.email.toLowerCase().includes(query) ||
        artist.country.toLowerCase().includes(query)
      );
    });
  });

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  protected onCountryChange(value: string | null | undefined): void {
    this.selectedCountry.set(value && value.length > 0 ? value : null);
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.selectedCountry.set(null);
  }

  protected getInitials(name: string): string {
    const parts = name
      .trim()
      .split(/\s+/)
      .filter((part) => part.length > 0);
    if (parts.length === 0) {
      return 'A';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
}
