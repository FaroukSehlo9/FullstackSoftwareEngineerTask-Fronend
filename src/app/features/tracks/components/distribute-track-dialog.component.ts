import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Checkbox } from 'primeng/checkbox';
import { Dialog } from 'primeng/dialog';
import { Skeleton } from 'primeng/skeleton';
import { Tag } from 'primeng/tag';
import { finalize } from 'rxjs';
import { extractApiError, isHttpErrorHandled } from '../../../core/api/api-error.util';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { DspItem } from '../../dsps/models/dsp.model';
import { DspService } from '../../dsps/services/dsp.service';
import { TrackService } from '../services/track.service';

export interface DistributeTrackTarget {
  id: string;
  title: string;
}

@Component({
  selector: 'app-distribute-track-dialog',
  imports: [Dialog, FormsModule, Checkbox, Skeleton, Tag, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="i18n.t('tracks.distributeDialogTitle')"
      [modal]="true"
      [closable]="!isSubmitting()"
      [dismissableMask]="!isSubmitting()"
      [draggable]="false"
      [resizable]="false"
      [visible]="visible()"
      (visibleChange)="onVisibleChange($event)"
      styleClass="w-full max-w-md mx-4"
    >
      @if (track(); as current) {
        <p class="mt-0 mb-4 text-sm text-[var(--app-text-muted)]">
          {{ i18n.tf('tracks.distributeDialogSubtitle', { title: current.title }) }}
        </p>

        @if (dspsLoading()) {
          <div class="space-y-2.5">
            <p-skeleton width="100%" height="2.75rem" />
            <p-skeleton width="100%" height="2.75rem" />
            <p-skeleton width="100%" height="2.75rem" />
          </div>
        } @else {
          <div class="space-y-2">
            @for (dsp of dsps(); track dsp.id) {
              <label
                class="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-muted)]/40 px-3.5 py-2.5 transition-colors hover:bg-[var(--app-surface-muted)]"
              >
                <div class="flex items-center gap-3">
                  <p-checkbox
                    [binary]="true"
                    [ngModel]="isSelected(dsp.id)"
                    (ngModelChange)="toggleDsp(dsp.id, $event)"
                  />
                  <span class="text-sm font-medium text-[var(--app-text)]">{{ dsp.name }}</span>
                </div>

                @if (existingSet().has(dsp.id)) {
                  <p-tag
                    [value]="i18n.t('tracks.distributeAlreadyAssigned')"
                    severity="info"
                    [rounded]="true"
                  />
                }
              </label>
            }
          </div>

          @if (attemptedSubmit() && selectedDspIds().length === 0) {
            <p class="mt-2 mb-0 text-xs text-red-500">
              {{ i18n.t('tracks.distributeSelectionRequired') }}
            </p>
          }
        }
      }

      <ng-template #footer>
        <div class="flex w-full items-center justify-end gap-2 pt-2">
          <app-generic-button
            [label]="i18n.t('auth.dialogCancel')"
            variant="outlined"
            severity="secondary"
            [disabled]="isSubmitting()"
            (clicked)="closeDialog()"
          />
          <app-generic-button
            [label]="i18n.t('tracks.distributeSubmit')"
            icon="pi pi-send"
            [loading]="isSubmitting()"
            [disabled]="isSubmitting() || dspsLoading() || !track()"
            (clicked)="onDistribute()"
          />
        </div>
      </ng-template>
    </p-dialog>
  `,
})
export class DistributeTrackDialogComponent {
  private readonly trackService = inject(TrackService);
  private readonly dspService = inject(DspService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly i18n = inject(TranslationService);

  readonly visible = input<boolean>(false);
  readonly track = input<DistributeTrackTarget | null>(null);
  readonly existingDspIds = input<string[]>([]);
  readonly visibleChange = output<boolean>();
  readonly distributed = output<void>();

  protected readonly dsps = signal<DspItem[]>([]);
  protected readonly dspsLoading = signal(false);
  protected readonly selectedDspIds = signal<string[]>([]);
  protected readonly isSubmitting = signal(false);
  protected readonly attemptedSubmit = signal(false);

  protected readonly existingSet = computed(() => new Set(this.existingDspIds()));

  constructor() {
    effect(() => {
      if (this.visible()) {
        this.attemptedSubmit.set(false);
        this.selectedDspIds.set([]);
        this.loadDsps();
      }
    });
  }

  protected isSelected(dspId: string): boolean {
    return this.selectedDspIds().includes(dspId);
  }

  protected toggleDsp(dspId: string, checked: boolean): void {
    this.selectedDspIds.update((current) => {
      if (checked) {
        return current.includes(dspId) ? current : [...current, dspId];
      }
      return current.filter((id) => id !== dspId);
    });
  }

  protected onVisibleChange(nextVisible: boolean): void {
    if (!nextVisible && !this.isSubmitting()) {
      this.visibleChange.emit(false);
    }
  }

  protected closeDialog(): void {
    if (!this.isSubmitting()) {
      this.visibleChange.emit(false);
    }
  }

  protected onDistribute(): void {
    const current = this.track();
    this.attemptedSubmit.set(true);

    if (!current || this.selectedDspIds().length === 0 || this.isSubmitting()) {
      return;
    }

    const dspIds = this.selectedDspIds();
    this.isSubmitting.set(true);

    this.writeAccess
      .guardWrite$(
        () => this.trackService.distributeTrack(current.id, { dspIds }),
        this.i18n.t('tracks.writeGuardDistribute'),
      )
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success(
            this.i18n.tf('tracks.distributeSuccessMessage', {
              title: current.title,
              count: dspIds.length,
            }),
            this.i18n.t('tracks.distributeSuccessTitle'),
          );
          this.visibleChange.emit(false);
          this.distributed.emit();
        },
        error: (error: unknown) => {
          if (!isHttpErrorHandled(error)) {
            this.notifications.error(
              extractApiError(error, this.i18n.t('tracks.distributeErrorFallback')),
            );
          }
        },
      });
  }

  private loadDsps(): void {
    this.dspsLoading.set(true);

    this.dspService
      .getDsps({ page: 1, pageSize: 50 })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.dspsLoading.set(false)),
      )
      .subscribe({
        next: (result) => this.dsps.set(result.items),
        error: () => {
          // Global error interceptor notifies user if loading fails.
        },
      });
  }
}
