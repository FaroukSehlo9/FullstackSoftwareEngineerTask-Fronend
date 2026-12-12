import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { finalize } from 'rxjs';
import { extractApiError } from '../../../core/api/api-error.util';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DistributeTrackDialogComponent } from '../components/distribute-track-dialog.component';
import { UpdateTrackStatusDialogComponent } from '../components/update-track-status-dialog.component';
import { hasValidReleaseDate, TrackFullDetails } from '../models/track.model';
import { TrackService } from '../services/track.service';

@Component({
  selector: 'app-track-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    Skeleton,
    TableModule,
    EmptyStateComponent,
    GenericButtonComponent,
    StatusBadgeComponent,
    UpdateTrackStatusDialogComponent,
    DistributeTrackDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div>
        <a
          routerLink="/tracks"
          class="inline-flex items-center gap-2 text-sm font-medium text-[var(--app-text-muted)] no-underline transition-colors hover:text-[var(--app-text)]"
        >
          <i
            [class]="(i18n.isRtl() ? 'pi pi-arrow-right' : 'pi pi-arrow-left') + ' text-xs'"
            aria-hidden="true"
          ></i>
          <span>{{ i18n.t('tracks.detailBack') }}</span>
        </a>
      </div>

      @if (loading()) {
        <div
          class="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs"
          aria-label="Loading track details"
        >
          <div class="flex items-center justify-between">
            <p-skeleton width="14rem" height="1.75rem" />
            <p-skeleton width="6rem" height="1.5rem" borderRadius="9999px" />
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <p-skeleton width="100%" height="3.5rem" />
            <p-skeleton width="100%" height="3.5rem" />
            <p-skeleton width="100%" height="3.5rem" />
          </div>
        </div>
      } @else if (errorMessage(); as error) {
        <app-empty-state
          icon="pi pi-exclamation-triangle"
          [title]="i18n.t('tracks.detailErrorTitle')"
          [description]="error"
          [actionLabel]="i18n.t('common.retry')"
          (action)="reload()"
        />
      } @else if (track(); as details) {
        <section
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
        >
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center gap-3">
                <h1 class="m-0 text-2xl font-bold tracking-tight text-[var(--app-text)]">
                  {{ details.title }}
                </h1>
                <app-status-badge [status]="details.status" />
              </div>
              <p class="m-0 text-sm text-[var(--app-text-muted)]">
                {{ i18n.t('tracks.detailMetadataTitle') }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <app-generic-button
                [label]="i18n.t('tracks.updateStatus')"
                icon="pi pi-sync"
                variant="outlined"
                severity="secondary"
                (clicked)="onEditStatusClick()"
              />
              <app-generic-button
                [label]="i18n.t('tracks.distribute')"
                icon="pi pi-send"
                (clicked)="onDistributeClick()"
              />
            </div>
          </div>

          <div class="mt-6 grid gap-4 sm:grid-cols-3">
            <div
              class="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/40 p-4"
            >
              <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
                {{ i18n.t('tracks.colIsrc') }}
              </p>
              <p class="mt-1.5 mb-0 font-mono text-sm font-semibold text-[var(--app-text)]">
                {{ details.isrc }}
              </p>
            </div>

            <div
              class="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/40 p-4"
            >
              <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
                {{ i18n.t('tracks.colGenre') }}
              </p>
              <p class="mt-1.5 mb-0 text-sm font-semibold text-[var(--app-text)]">
                {{ details.genre }}
              </p>
            </div>

            <div
              class="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/40 p-4"
            >
              <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
                {{ i18n.t('tracks.colReleaseDate') }}
              </p>
              <p class="mt-1.5 mb-0 text-sm font-semibold text-[var(--app-text)]">
                {{ formatReleaseDate(details.releaseDate) }}
              </p>
            </div>
          </div>
        </section>

        <section
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
        >
          <h2 class="mt-0 mb-4 text-lg font-semibold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('tracks.detailArtistsTitle') }}
          </h2>

          @if (details.artists.length === 0) {
            <p class="m-0 text-sm text-[var(--app-text-muted)]">
              {{ i18n.t('tracks.detailNoArtists') }}
            </p>
          } @else {
            <div class="grid gap-3 sm:grid-cols-2">
              @for (artist of details.artists; track artist.id) {
                <div
                  class="flex items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/30 p-4"
                >
                  <div class="min-w-0">
                    <p class="m-0 truncate text-sm font-semibold text-[var(--app-text)]">
                      {{ artist.name }}
                    </p>
                    @if (artist.email) {
                      <p class="mt-0.5 mb-0 truncate text-xs text-[var(--app-text-muted)]">
                        {{ artist.email }}
                      </p>
                    }
                  </div>
                  @if (artist.country) {
                    <span
                      class="shrink-0 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-xs text-[var(--app-text-muted)]"
                    >
                      {{ artist.country }}
                    </span>
                  }
                </div>
              }
            </div>
          }
        </section>

        <section
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6"
        >
          <div class="mb-4">
            <h2 class="m-0 text-lg font-semibold tracking-tight text-[var(--app-text)]">
              {{ i18n.t('tracks.detailDistributionsTitle') }}
            </h2>
            <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
              {{ i18n.t('tracks.detailDistributionsSubtitle') }}
            </p>
          </div>

          @if (details.dsps.length === 0) {
            <app-empty-state
              icon="pi pi-send"
              [title]="i18n.t('tracks.detailNoDistributionsTitle')"
              [description]="i18n.t('tracks.detailNoDistributionsDescription')"
              [actionLabel]="i18n.t('tracks.distribute')"
              actionIcon="pi pi-send"
              (action)="onDistributeClick()"
            />
          } @else {
            <p-table
              [value]="details.dsps"
              [tableStyle]="{ 'min-width': '28rem' }"
              styleClass="p-datatable-sm"
            >
              <ng-template #header>
                <tr>
                  <th scope="col">{{ i18n.t('tracks.detailColDsp') }}</th>
                  <th scope="col">{{ i18n.t('tracks.detailColStatus') }}</th>
                  <th scope="col" class="text-end">{{ i18n.t('tracks.detailColSubmittedAt') }}</th>
                </tr>
              </ng-template>
              <ng-template #body let-dsp>
                <tr>
                  <td class="font-medium text-[var(--app-text)]">{{ dsp.dspName }}</td>
                  <td>
                    <app-status-badge [status]="dsp.status" />
                  </td>
                  <td class="text-end text-sm text-[var(--app-text-muted)]">
                    @if (dsp.submittedAt) {
                      {{ dsp.submittedAt | date: 'medium' }}
                    } @else {
                      {{ i18n.t('tracks.detailSubmittedNotAvailable') }}
                    }
                  </td>
                </tr>
              </ng-template>
            </p-table>
          }
        </section>

        <app-update-track-status-dialog
          [visible]="statusDialogVisible()"
          [track]="{ id: details.id, title: details.title, status: details.status }"
          (visibleChange)="statusDialogVisible.set($event)"
          (updated)="reload()"
        />

        <app-distribute-track-dialog
          [visible]="distributeDialogVisible()"
          [track]="{ id: details.id, title: details.title }"
          [existingDspIds]="existingDspIds()"
          (visibleChange)="distributeDialogVisible.set($event)"
          (distributed)="reload()"
        />
      }
    </div>
  `,
})
export class TrackDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly trackService = inject(TrackService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly i18n = inject(TranslationService);

  private readonly trackId = signal<string>('');
  protected readonly track = signal<TrackFullDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly statusDialogVisible = signal(false);
  protected readonly distributeDialogVisible = signal(false);

  protected readonly existingDspIds = computed(
    () => this.track()?.dsps.map((dsp) => dsp.dspId) ?? [],
  );

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id') ?? '';
      this.trackId.set(id);
      if (id) {
        this.loadTrackDetails(id);
      } else {
        this.loading.set(false);
        this.errorMessage.set(this.i18n.t('tracks.detailErrorFallback'));
      }
    });
  }

  protected reload(): void {
    const id = this.trackId();
    if (id) {
      this.loadTrackDetails(id);
    }
  }

  protected async onEditStatusClick(): Promise<void> {
    const id = this.trackId();
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('tracks.writeGuardStatus'),
      id ? `/tracks/${id}` : '/tracks',
    );
    if (allowed) {
      this.statusDialogVisible.set(true);
    }
  }

  protected async onDistributeClick(): Promise<void> {
    const id = this.trackId();
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('tracks.writeGuardDistribute'),
      id ? `/tracks/${id}` : '/tracks',
    );
    if (allowed) {
      this.distributeDialogVisible.set(true);
    }
  }

  protected formatReleaseDate(dateValue: string): string {
    return hasValidReleaseDate(dateValue) ? dateValue : this.i18n.t('tracks.noReleaseDate');
  }

  private loadTrackDetails(id: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.trackService
      .getTrackDetails(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (details) => {
          this.track.set(details);
        },
        error: (error: unknown) => {
          this.track.set(null);
          this.errorMessage.set(extractApiError(error, this.i18n.t('tracks.detailErrorFallback')));
        },
      });
  }
}
