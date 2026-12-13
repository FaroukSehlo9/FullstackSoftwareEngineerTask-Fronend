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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { finalize } from 'rxjs';
import { extractApiError, isHttpErrorHandled } from '../../../core/api/api-error.util';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { ArtistItem } from '../../artists/models/artist.model';
import { ArtistService } from '../../artists/services/artist.service';
import { EnumValueDto, TrackStatusName } from '../../dsps/models/enum.model';
import { EnumService } from '../../dsps/services/enum.service';
import { TrackService } from '../services/track.service';

interface StatusOption {
  label: string;
  value: TrackStatusName;
}

@Component({
  selector: 'app-create-track-dialog',
  imports: [Dialog, ReactiveFormsModule, InputText, Select, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="i18n.t('tracks.createDialogTitle')"
      [modal]="true"
      [closable]="!isSubmitting()"
      [dismissableMask]="!isSubmitting()"
      [draggable]="false"
      [resizable]="false"
      [visible]="visible()"
      (visibleChange)="onVisibleChange($event)"
      styleClass="w-full max-w-lg mx-4"
    >
      <p class="mt-0 mb-4 text-sm text-[var(--app-text-muted)]">
        {{ i18n.t('tracks.createDialogSubtitle') }}
      </p>

      <form
        id="create-track-form"
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
        class="space-y-4"
        novalidate
      >
        <div class="space-y-1.5">
          <label for="track-title" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('tracks.titleLabel') }}
          </label>
          <input
            id="track-title"
            type="text"
            pInputText
            formControlName="title"
            [placeholder]="i18n.t('tracks.titlePlaceholder')"
            class="w-full"
            [class.ng-invalid]="isControlInvalid('title')"
            [class.ng-dirty]="isControlInvalid('title')"
          />
          @if (getFieldError('title'); as errorText) {
            <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
          }
        </div>

        <div class="space-y-1.5">
          <label for="track-artist" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('tracks.artistLabel') }}
          </label>
          <p-select
            inputId="track-artist"
            formControlName="artistId"
            [options]="artists()"
            optionLabel="name"
            optionValue="id"
            [filter]="true"
            [loading]="optionsLoading()"
            [placeholder]="i18n.t('tracks.artistPlaceholder')"
            [fluid]="true"
          />
          @if (getFieldError('artistId'); as errorText) {
            <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
          }
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="track-isrc" class="block text-sm font-medium text-[var(--app-text)]">
              {{ i18n.t('tracks.isrcLabel') }}
            </label>
            <input
              id="track-isrc"
              type="text"
              pInputText
              formControlName="isrc"
              maxlength="12"
              [placeholder]="i18n.t('tracks.isrcPlaceholder')"
              class="w-full font-mono uppercase"
              [class.ng-invalid]="isControlInvalid('isrc')"
              [class.ng-dirty]="isControlInvalid('isrc')"
            />
            <p class="m-0 text-[11px] text-[var(--app-text-muted)]">
              {{ i18n.t('tracks.isrcHint') }}
            </p>
            @if (getFieldError('isrc'); as errorText) {
              <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
            }
          </div>

          <div class="space-y-1.5">
            <label for="track-genre" class="block text-sm font-medium text-[var(--app-text)]">
              {{ i18n.t('tracks.genreLabel') }}
            </label>
            <input
              id="track-genre"
              type="text"
              pInputText
              formControlName="genre"
              [placeholder]="i18n.t('tracks.genrePlaceholder')"
              class="w-full"
              [class.ng-invalid]="isControlInvalid('genre')"
              [class.ng-dirty]="isControlInvalid('genre')"
            />
            @if (getFieldError('genre'); as errorText) {
              <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
            }
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <label for="track-release-date" class="block text-sm font-medium text-[var(--app-text)]">
              {{ i18n.t('tracks.releaseDateLabel') }}
            </label>
            <input
              id="track-release-date"
              type="date"
              pInputText
              formControlName="releaseDate"
              class="w-full"
            />
          </div>

          <div class="space-y-1.5">
            <label for="track-status" class="block text-sm font-medium text-[var(--app-text)]">
              {{ i18n.t('tracks.statusLabel') }}
            </label>
            <p-select
              inputId="track-status"
              formControlName="status"
              [options]="statusOptions()"
              optionLabel="label"
              optionValue="value"
              [fluid]="true"
            />
          </div>
        </div>
      </form>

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
            type="submit"
            [label]="i18n.t('tracks.createSubmit')"
            icon="pi pi-check"
            [loading]="isSubmitting()"
            [disabled]="isSubmitting()"
            (clicked)="onSubmit()"
          />
        </div>
      </ng-template>
    </p-dialog>
  `,
})
export class CreateTrackDialogComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly trackService = inject(TrackService);
  private readonly artistService = inject(ArtistService);
  private readonly enumService = inject(EnumService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly i18n = inject(TranslationService);

  readonly visible = input<boolean>(false);
  readonly visibleChange = output<boolean>();
  readonly created = output<void>();

  protected readonly artists = signal<ArtistItem[]>([]);
  private readonly rawStatuses = signal<EnumValueDto[]>([
    { name: 'Draft', value: 0 },
    { name: 'Submitted', value: 1 },
    { name: 'Distributed', value: 2 },
  ]);
  protected readonly optionsLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);

  protected readonly statusOptions = computed<StatusOption[]>(() =>
    this.rawStatuses().map((item) => ({
      label: this.i18n.translateStatus(item.name),
      value: item.name as TrackStatusName,
    })),
  );

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    artistId: ['', [Validators.required]],
    isrc: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(12)]],
    genre: ['', [Validators.required, Validators.maxLength(100)]],
    releaseDate: [''],
    status: ['Draft' as TrackStatusName],
  });

  constructor() {
    effect(() => {
      if (this.visible()) {
        this.loadReferenceOptions();
      }
    });
  }

  protected onVisibleChange(nextVisible: boolean): void {
    if (!nextVisible && !this.isSubmitting()) {
      this.resetForm();
      this.visibleChange.emit(false);
    }
  }

  protected closeDialog(): void {
    if (this.isSubmitting()) {
      return;
    }
    this.resetForm();
    this.visibleChange.emit(false);
  }

  protected isControlInvalid(controlName: 'title' | 'artistId' | 'isrc' | 'genre'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || this.submitted());
  }

  protected getFieldError(controlName: 'title' | 'artistId' | 'isrc' | 'genre'): string | null {
    if (!this.isControlInvalid(controlName)) {
      return null;
    }

    const errors = this.form.controls[controlName].errors;
    if (!errors) {
      return null;
    }

    if (controlName === 'title') {
      if (errors['required']) return this.i18n.t('tracks.titleRequired');
      if (errors['maxlength']) return this.i18n.t('tracks.titleMaxLength');
    }

    if (controlName === 'artistId') {
      if (errors['required']) return this.i18n.t('tracks.artistRequired');
    }

    if (controlName === 'isrc') {
      if (errors['required']) return this.i18n.t('tracks.isrcRequired');
      if (errors['minlength'] || errors['maxlength']) return this.i18n.t('tracks.isrcLength');
    }

    if (controlName === 'genre') {
      if (errors['required']) return this.i18n.t('tracks.genreRequired');
      if (errors['maxlength']) return this.i18n.t('tracks.genreMaxLength');
    }

    return null;
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValues = this.form.getRawValue();
    this.isSubmitting.set(true);

    this.writeAccess
      .guardWrite$(
        () => this.trackService.createTrack(rawValues),
        this.i18n.t('tracks.writeGuardCreate'),
      )
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success(
            this.i18n.tf('tracks.createSuccessMessage', { title: rawValues.title.trim() }),
            this.i18n.t('tracks.createSuccessTitle'),
          );
          this.resetForm();
          this.visibleChange.emit(false);
          this.created.emit();
        },
        error: (error: unknown) => {
          if (!isHttpErrorHandled(error)) {
            this.notifications.error(
              extractApiError(error, this.i18n.t('tracks.createErrorFallback')),
            );
          }
        },
      });
  }

  private loadReferenceOptions(): void {
    this.optionsLoading.set(true);

    this.artistService
      .getArtists({ page: 1, pageSize: 100 })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.optionsLoading.set(false)),
      )
      .subscribe({
        next: (result) => this.artists.set(result.items),
        error: () => {
          // Global error interceptor notifies user if loading fails.
        },
      });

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

  private resetForm(): void {
    this.submitted.set(false);
    this.form.reset({
      title: '',
      artistId: '',
      isrc: '',
      genre: '',
      releaseDate: '',
      status: 'Draft',
    });
  }
}
