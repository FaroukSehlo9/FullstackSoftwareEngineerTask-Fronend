import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TranslationService } from '../../../core/i18n/translation.service';
import { PaginationMeta } from '../../../core/models/general-response.model';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EnumValueDto, TrackStatusName } from '../../dsps/models/enum.model';
import { hasValidReleaseDate, TrackItem } from '../models/track.model';

interface StatusSelectOption {
  label: string;
  value: TrackStatusName;
}

@Component({
  selector: 'app-tracks-table',
  imports: [
    FormsModule,
    RouterLink,
    TableModule,
    Skeleton,
    InputText,
    Select,
    EmptyStateComponent,
    GenericButtonComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
    >
      <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('tracks.tableTitle') }}
          </h2>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('tracks.tableSubtitle') }}
            @if (!loading() && !errorMessage()) {
              <span class="ms-1">{{ i18n.tf('tracks.totalCount', { count: totalCount() }) }}</span>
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
              [placeholder]="i18n.t('tracks.searchPlaceholder')"
              [attr.aria-label]="i18n.t('tracks.searchAria')"
              class="w-full !ps-10 text-sm"
              style="padding-inline-start: 2.5rem;"
            />
          </div>

          <p-select
            [options]="statusSelectOptions()"
            [ngModel]="selectedStatus()"
            (ngModelChange)="onStatusChange($event)"
            optionLabel="label"
            optionValue="value"
            [placeholder]="i18n.t('tracks.allStatuses')"
            [showClear]="true"
            [ariaLabel]="i18n.t('tracks.statusFilterLabel')"
            class="w-full sm:w-44"
          />

          @if (searchTerm() || selectedStatus()) {
            <app-generic-button
              icon="pi pi-times"
              [ariaLabel]="i18n.t('tracks.clearSearchAria')"
              size="small"
              variant="outlined"
              severity="secondary"
              (clicked)="clearFilters()"
            />
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-3" [attr.aria-label]="i18n.t('tracks.tableTitle')">
          @for (row of skeletonRows; track row) {
            <div
              class="flex items-center justify-between rounded-xl border border-[var(--app-border)] px-4 py-3"
            >
              <div class="space-y-1.5">
                <p-skeleton width="11rem" height="1rem" />
                <p-skeleton width="15rem" height="0.75rem" />
              </div>
              <p-skeleton width="5.5rem" height="1.5rem" borderRadius="9999px" />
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
                {{ i18n.t('tracks.errorTitle') }}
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
      } @else if (tracks().length === 0) {
        <app-empty-state
          icon="pi pi-music"
          [title]="i18n.t('tracks.emptyTitle')"
          [description]="i18n.t('tracks.emptyDescription')"
          [actionLabel]="selectedStatus() ? i18n.t('tracks.clearFilter') : i18n.t('common.refresh')"
          [actionIcon]="selectedStatus() ? 'pi pi-times' : 'pi pi-refresh'"
          (action)="selectedStatus() ? clearFilters() : retry.emit()"
        />
      } @else if (filteredTracks().length === 0) {
        <app-empty-state
          icon="pi pi-filter-slash"
          [title]="i18n.t('tracks.noMatchTitle')"
          [description]="i18n.t('tracks.noMatchDescription')"
          [actionLabel]="i18n.t('tracks.clearFilter')"
          actionIcon="pi pi-times"
          (action)="clearFilters()"
        />
      } @else {
        <p-table
          [value]="filteredTracks()"
          [tableStyle]="{ 'min-width': '48rem' }"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th scope="col">{{ i18n.t('tracks.colTrack') }}</th>
              <th scope="col">{{ i18n.t('tracks.colArtist') }}</th>
              <th scope="col">{{ i18n.t('tracks.colGenre') }}</th>
              <th scope="col">{{ i18n.t('tracks.colIsrc') }}</th>
              <th scope="col">{{ i18n.t('tracks.colReleaseDate') }}</th>
              <th scope="col">{{ i18n.t('tracks.colStatus') }}</th>
              <th scope="col" class="text-end">{{ i18n.t('tracks.colActions') }}</th>
            </tr>
          </ng-template>
          <ng-template #body let-track>
            <tr>
              <td>
                <a
                  [routerLink]="['/tracks', track.id]"
                  class="font-semibold text-[var(--app-text)] no-underline hover:text-[var(--app-accent)] hover:underline"
                >
                  {{ track.title }}
                </a>
              </td>
              <td class="text-sm text-[var(--app-text-muted)]">{{ track.artistName }}</td>
              <td class="text-sm text-[var(--app-text-muted)]">{{ track.genre }}</td>
              <td>
                <code
                  class="rounded bg-[var(--app-surface-muted)] px-2 py-0.5 font-mono text-xs text-[var(--app-text)]"
                >
                  {{ track.isrc }}
                </code>
              </td>
              <td class="text-sm text-[var(--app-text-muted)]">
                {{ formatReleaseDate(track.releaseDate) }}
              </td>
              <td>
                <app-status-badge [status]="track.status" />
              </td>
              <td>
                <div class="flex items-center justify-end gap-1.5">
                  <a
                    [routerLink]="['/tracks', track.id]"
                    class="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-xs font-medium text-[var(--app-text)] no-underline transition-colors hover:bg-[var(--app-surface-muted)]"
                  >
                    <i class="pi pi-eye text-[11px]" aria-hidden="true"></i>
                    <span>{{ i18n.t('tracks.viewDetails') }}</span>
                  </a>
                  <app-generic-button
                    [label]="i18n.t('tracks.updateStatus')"
                    icon="pi pi-sync"
                    size="small"
                    variant="outlined"
                    severity="secondary"
                    (clicked)="editStatus.emit(track)"
                  />
                  <app-generic-button
                    [label]="i18n.t('tracks.distribute')"
                    icon="pi pi-send"
                    size="small"
                    variant="outlined"
                    (clicked)="distribute.emit(track)"
                  />
                </div>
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
                  i18n.tf('tracks.pageInfo', {
                    page: pageMeta.page,
                    totalPages: pageMeta.totalPages,
                  })
                }}
              </span>
              <div class="flex items-center gap-2">
                <app-generic-button
                  [label]="i18n.t('tracks.previousPage')"
                  icon="pi pi-chevron-left"
                  size="small"
                  variant="outlined"
                  severity="secondary"
                  [disabled]="pageMeta.page <= 1"
                  (clicked)="pageChange.emit(pageMeta.page - 1)"
                />
                <app-generic-button
                  [label]="i18n.t('tracks.nextPage')"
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
export class TracksTableComponent {
  protected readonly i18n = inject(TranslationService);

  readonly tracks = input.required<TrackItem[]>();
  readonly statusOptions = input<EnumValueDto[]>([]);
  readonly selectedStatus = input<TrackStatusName | null>(null);
  readonly totalCount = input<number>(0);
  readonly pagination = input<PaginationMeta | null>(null);
  readonly loading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly statusFilterChange = output<TrackStatusName | null>();
  readonly retry = output<void>();
  readonly pageChange = output<number>();
  readonly editStatus = output<TrackItem>();
  readonly distribute = output<TrackItem>();

  protected readonly searchTerm = signal('');
  protected readonly skeletonRows = [1, 2, 3, 4];

  protected readonly statusSelectOptions = computed<StatusSelectOption[]>(() =>
    this.statusOptions().map((status) => ({
      label: this.i18n.translateStatus(status.name),
      value: status.name as TrackStatusName,
    })),
  );

  protected readonly filteredTracks = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.tracks();
    }

    return this.tracks().filter(
      (track) =>
        track.title.toLowerCase().includes(query) ||
        track.artistName.toLowerCase().includes(query) ||
        track.genre.toLowerCase().includes(query) ||
        track.isrc.toLowerCase().includes(query),
    );
  });

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  protected onStatusChange(nextStatus: TrackStatusName | null | undefined): void {
    this.statusFilterChange.emit(nextStatus ?? null);
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    if (this.selectedStatus() !== null) {
      this.statusFilterChange.emit(null);
    }
  }

  protected formatReleaseDate(dateValue: string): string {
    return hasValidReleaseDate(dateValue) ? dateValue : this.i18n.t('tracks.noReleaseDate');
  }
}
