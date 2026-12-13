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
import { Dialog } from 'primeng/dialog';
import { Select } from 'primeng/select';
import { finalize } from 'rxjs';
import { extractApiError, isHttpErrorHandled } from '../../../core/api/api-error.util';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { EnumValueDto, TrackStatusName } from '../../dsps/models/enum.model';
import { EnumService } from '../../dsps/services/enum.service';
import { TrackService } from '../services/track.service';

export interface TrackStatusTarget {
  id: string;
  title: string;
  status: TrackStatusName;
}

interface StatusOption {
  label: string;
  value: TrackStatusName;
}

@Component({
  selector: 'app-update-track-status-dialog',
  imports: [Dialog, FormsModule, Select, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="i18n.t('tracks.statusDialogTitle')"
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
          {{ i18n.tf('tracks.statusDialogSubtitle', { title: current.title }) }}
        </p>

        <div class="space-y-1.5">
          <label for="update-track-status" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('tracks.statusNewLabel') }}
          </label>
          <p-select
            inputId="update-track-status"
            [options]="statusOptions()"
            optionLabel="label"
            optionValue="value"
            [ngModel]="selectedStatus()"
            (ngModelChange)="selectedStatus.set($event)"
            [fluid]="true"
          />
        </div>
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
            [label]="i18n.t('tracks.statusSave')"
            icon="pi pi-check"
            [loading]="isSubmitting()"
            [disabled]="isSubmitting() || !track()"
            (clicked)="onSave()"
          />
        </div>
      </ng-template>
    </p-dialog>
  `,
})
export class UpdateTrackStatusDialogComponent {
  private readonly trackService = inject(TrackService);
  private readonly enumService = inject(EnumService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly i18n = inject(TranslationService);

  readonly visible = input<boolean>(false);
  readonly track = input<TrackStatusTarget | null>(null);
  readonly visibleChange = output<boolean>();
  readonly updated = output<void>();

  private readonly rawStatuses = signal<EnumValueDto[]>([
    { name: 'Draft', value: 0 },
    { name: 'Submitted', value: 1 },
    { name: 'Distributed', value: 2 },
  ]);
  protected readonly selectedStatus = signal<TrackStatusName>('Draft');
  protected readonly isSubmitting = signal(false);

  protected readonly statusOptions = computed<StatusOption[]>(() =>
    this.rawStatuses().map((item) => ({
      label: this.i18n.translateStatus(item.name),
      value: item.name as TrackStatusName,
    })),
  );

  constructor() {
    effect(() => {
      const current = this.track();
      if (this.visible() && current) {
        this.selectedStatus.set(current.status);
        this.loadStatuses();
      }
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

  protected onSave(): void {
    const current = this.track();
    if (!current || this.isSubmitting()) {
      return;
    }

    const status = this.selectedStatus();
    this.isSubmitting.set(true);

    this.writeAccess
      .guardWrite$(
        () => this.trackService.updateTrackStatus(current.id, { status }),
        this.i18n.t('tracks.writeGuardStatus'),
      )
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success(
            this.i18n.tf('tracks.statusSuccessMessage', {
              title: current.title,
              status: this.i18n.translateStatus(status),
            }),
            this.i18n.t('tracks.statusSuccessTitle'),
          );
          this.visibleChange.emit(false);
          this.updated.emit();
        },
        error: (error: unknown) => {
          if (!isHttpErrorHandled(error)) {
            this.notifications.error(
              extractApiError(error, this.i18n.t('tracks.statusErrorFallback')),
            );
          }
        },
      });
  }

  private loadStatuses(): void {
    this.enumService
      .getTrackStatuses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (statuses) => {
          if (statuses.length > 0) {
            this.rawStatuses.set(statuses);
          }
        },
        error: () => {
          // Fallback status list remains available.
        },
      });
  }
}
