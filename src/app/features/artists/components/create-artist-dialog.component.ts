import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { finalize } from 'rxjs';
import { extractApiError, isHttpErrorHandled } from '../../../core/api/api-error.util';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { ArtistService } from '../services/artist.service';

@Component({
  selector: 'app-create-artist-dialog',
  imports: [Dialog, ReactiveFormsModule, InputText, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="i18n.t('artists.createDialogTitle')"
      [modal]="true"
      [closable]="!isSubmitting()"
      [dismissableMask]="!isSubmitting()"
      [draggable]="false"
      [resizable]="false"
      [visible]="visible()"
      (visibleChange)="onVisibleChange($event)"
      styleClass="w-full max-w-md mx-4"
    >
      <p class="mt-0 mb-4 text-sm text-[var(--app-text-muted)]">
        {{ i18n.t('artists.createDialogSubtitle') }}
      </p>

      <form
        id="create-artist-form"
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
        class="space-y-4"
        novalidate
      >
        <div class="space-y-1.5">
          <label for="artist-name" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('artists.nameLabel') }}
          </label>
          <input
            id="artist-name"
            type="text"
            pInputText
            formControlName="name"
            [placeholder]="i18n.t('artists.namePlaceholder')"
            class="w-full"
            [class.ng-invalid]="isControlInvalid('name')"
            [class.ng-dirty]="isControlInvalid('name')"
          />
          @if (getFieldError('name'); as errorText) {
            <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
          }
        </div>

        <div class="space-y-1.5">
          <label for="artist-email" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('artists.emailLabel') }}
          </label>
          <input
            id="artist-email"
            type="email"
            pInputText
            formControlName="email"
            [placeholder]="i18n.t('artists.emailPlaceholder')"
            class="w-full"
            [class.ng-invalid]="isControlInvalid('email')"
            [class.ng-dirty]="isControlInvalid('email')"
          />
          @if (getFieldError('email'); as errorText) {
            <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
          }
        </div>

        <div class="space-y-1.5">
          <label for="artist-country" class="block text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('artists.countryLabel') }}
          </label>
          <input
            id="artist-country"
            type="text"
            pInputText
            formControlName="country"
            [placeholder]="i18n.t('artists.countryPlaceholder')"
            class="w-full"
            [class.ng-invalid]="isControlInvalid('country')"
            [class.ng-dirty]="isControlInvalid('country')"
          />
          @if (getFieldError('country'); as errorText) {
            <p class="m-0 text-xs text-red-500">{{ errorText }}</p>
          }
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
            [label]="i18n.t('artists.createSubmit')"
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
export class CreateArtistDialogComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly artistService = inject(ArtistService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly notifications = inject(NotificationService);
  protected readonly i18n = inject(TranslationService);

  readonly visible = input<boolean>(false);
  readonly visibleChange = output<boolean>();
  readonly created = output<void>();

  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(320)]],
    country: ['', [Validators.required, Validators.maxLength(100)]],
  });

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

  protected isControlInvalid(controlName: 'name' | 'email' | 'country'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || this.submitted());
  }

  protected getFieldError(controlName: 'name' | 'email' | 'country'): string | null {
    if (!this.isControlInvalid(controlName)) {
      return null;
    }

    const errors = this.form.controls[controlName].errors;
    if (!errors) {
      return null;
    }

    if (controlName === 'name') {
      if (errors['required']) return this.i18n.t('artists.nameRequired');
      if (errors['maxlength']) return this.i18n.t('artists.nameMaxLength');
    }

    if (controlName === 'email') {
      if (errors['required']) return this.i18n.t('artists.emailRequired');
      if (errors['email']) return this.i18n.t('artists.emailInvalid');
      if (errors['maxlength']) return this.i18n.t('artists.emailMaxLength');
    }

    if (controlName === 'country') {
      if (errors['required']) return this.i18n.t('artists.countryRequired');
      if (errors['maxlength']) return this.i18n.t('artists.countryMaxLength');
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
        () => this.artistService.createArtist(rawValues),
        this.i18n.t('artists.writeGuardDescription'),
      )
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.notifications.success(
            this.i18n.tf('artists.createSuccessMessage', { name: rawValues.name.trim() }),
            this.i18n.t('artists.createSuccessTitle'),
          );
          this.resetForm();
          this.visibleChange.emit(false);
          this.created.emit();
        },
        error: (error: unknown) => {
          if (!isHttpErrorHandled(error)) {
            this.notifications.error(
              extractApiError(error, this.i18n.t('artists.createErrorFallback')),
            );
          }
        },
      });
  }

  private resetForm(): void {
    this.submitted.set(false);
    this.form.reset({ name: '', email: '', country: '' });
  }
}
