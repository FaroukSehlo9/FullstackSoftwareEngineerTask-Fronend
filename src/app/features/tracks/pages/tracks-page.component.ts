import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { extractApiError } from '../../../core/api/api-error.util';
import { AuthService } from '../../../core/auth/auth.service';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { PaginationMeta } from '../../../core/models/general-response.model';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { EnumValueDto, TrackStatusName } from '../../dsps/models/enum.model';
import { EnumService } from '../../dsps/services/enum.service';
import { CreateTrackDialogComponent } from '../components/create-track-dialog.component';
import {
  DistributeTrackDialogComponent,
  DistributeTrackTarget,
} from '../components/distribute-track-dialog.component';
import { TracksTableComponent } from '../components/tracks-table.component';
import {
  TrackStatusTarget,
  UpdateTrackStatusDialogComponent,
} from '../components/update-track-status-dialog.component';
import { TrackItem } from '../models/track.model';
import { TrackService } from '../services/track.service';

const DEFAULT_PAGE_SIZE = 20;

@Component({
  selector: 'app-tracks-page',
  imports: [
    GenericButtonComponent,
    TracksTableComponent,
    CreateTrackDialogComponent,
    UpdateTrackStatusDialogComponent,
    DistributeTrackDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="m-0 text-2xl font-bold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('tracks.pageTitle') }}
          </h1>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('tracks.pageSubtitle') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <app-generic-button
            [label]="i18n.t('common.refresh')"
            icon="pi pi-refresh"
            variant="outlined"
            severity="secondary"
            [loading]="loading()"
            (clicked)="loadTracks(currentPage())"
          />
          <app-generic-button
            [label]="i18n.t('tracks.addTrack')"
            icon="pi pi-plus"
            (clicked)="onAddTrackClick()"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('tracks.metricTotal') }}
          </p>
          <p class="mt-2 mb-0 text-2xl font-bold text-[var(--app-text)]">
            {{ loading() ? '—' : totalCount() }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('tracks.metricFilter') }}
          </p>
          <p class="mt-2 mb-0 text-lg font-bold text-[var(--app-text)]">
            {{
              selectedStatus()
                ? i18n.translateStatus(selectedStatus()!)
                : i18n.t('tracks.metricAllStatuses')
            }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('tracks.metricAccess') }}
          </p>
          <div class="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <i
              [class]="
                (authService.isAuthenticated() ? 'pi pi-shield' : 'pi pi-eye') +
                ' text-[var(--app-accent)]'
              "
              aria-hidden="true"
            ></i>
            <span>
              {{
                authService.isAuthenticated()
                  ? i18n.t('tracks.accessReadWrite')
                  : i18n.t('tracks.accessPublicRead')
              }}
            </span>
          </div>
        </div>
      </div>

      <app-tracks-table
        [tracks]="tracks()"
        [statusOptions]="trackStatuses()"
        [selectedStatus]="selectedStatus()"
        [totalCount]="totalCount()"
        [pagination]="pagination()"
        [loading]="loading()"
        [errorMessage]="errorMessage()"
        (statusFilterChange)="onStatusFilterChange($event)"
        (retry)="loadTracks(currentPage())"
        (pageChange)="loadTracks($event)"
        (editStatus)="onEditStatusClick($event)"
        (distribute)="onDistributeClick($event)"
      />

      <app-create-track-dialog
        [visible]="createDialogVisible()"
        (visibleChange)="createDialogVisible.set($event)"
        (created)="onTrackMutated()"
      />

      <app-update-track-status-dialog
        [visible]="statusDialogVisible()"
        [track]="statusDialogTarget()"
        (visibleChange)="statusDialogVisible.set($event)"
        (updated)="onTrackMutated()"
      />

      <app-distribute-track-dialog
        [visible]="distributeDialogVisible()"
        [track]="distributeDialogTarget()"
        (visibleChange)="distributeDialogVisible.set($event)"
        (distributed)="onTrackMutated()"
      />
    </div>
  `,
})
export class TracksPageComponent implements OnInit {
  private readonly trackService = inject(TrackService);
  private readonly enumService = inject(EnumService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authService = inject(AuthService);
  protected readonly i18n = inject(TranslationService);

  protected readonly tracks = signal<TrackItem[]>([]);
  protected readonly trackStatuses = signal<EnumValueDto[]>([
    { name: 'Draft', value: 0 },
    { name: 'Submitted', value: 1 },
    { name: 'Distributed', value: 2 },
  ]);
  protected readonly selectedStatus = signal<TrackStatusName | null>(null);
  protected readonly totalCount = signal(0);
  protected readonly pagination = signal<PaginationMeta | null>(null);
  protected readonly currentPage = signal(1);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly createDialogVisible = signal(false);
  protected readonly statusDialogVisible = signal(false);
  protected readonly statusDialogTarget = signal<TrackStatusTarget | null>(null);
  protected readonly distributeDialogVisible = signal(false);
  protected readonly distributeDialogTarget = signal<DistributeTrackTarget | null>(null);

  ngOnInit(): void {
    this.loadStatusEnum();
    this.loadTracks(1);
  }

  protected loadTracks(page: number): void {
    this.currentPage.set(page);
    this.loading.set(true);
    this.errorMessage.set(null);

    this.trackService
      .getTracks({
        status: this.selectedStatus(),
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.tracks.set(result.items);
          this.totalCount.set(result.totalCount);
          this.pagination.set(result.pagination);
        },
        error: (error: unknown) => {
          this.errorMessage.set(extractApiError(error, this.i18n.t('tracks.errorFallback')));
        },
      });
  }

  protected onStatusFilterChange(status: TrackStatusName | null): void {
    this.selectedStatus.set(status);
    this.loadTracks(1);
  }

  protected async onAddTrackClick(): Promise<void> {
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('tracks.writeGuardCreate'),
      '/tracks',
    );
    if (allowed) {
      this.createDialogVisible.set(true);
    }
  }

  protected async onEditStatusClick(track: TrackItem): Promise<void> {
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('tracks.writeGuardStatus'),
      '/tracks',
    );
    if (allowed) {
      this.statusDialogTarget.set({
        id: track.id,
        title: track.title,
        status: track.status,
      });
      this.statusDialogVisible.set(true);
    }
  }

  protected async onDistributeClick(track: TrackItem): Promise<void> {
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('tracks.writeGuardDistribute'),
      '/tracks',
    );
    if (allowed) {
      this.distributeDialogTarget.set({
        id: track.id,
        title: track.title,
      });
      this.distributeDialogVisible.set(true);
    }
  }

  protected onTrackMutated(): void {
    this.loadTracks(this.currentPage());
  }

  private loadStatusEnum(): void {
    this.enumService
      .getTrackStatuses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statuses) => {
          if (statuses.length > 0) {
            this.trackStatuses.set(statuses);
          }
        },
        error: () => {
          // Fallback status values remain available.
        },
      });
  }
}
