import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Dialog } from 'primeng/dialog';
import { TranslationService } from '../../core/i18n/translation.service';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';
import { WriteAccessService } from './write-access.service';

const DEFAULT_EN_DESCRIPTION = 'You need to sign in to create or modify records.';

@Component({
  selector: 'app-auth-required-dialog',
  imports: [Dialog, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="i18n.t('auth.dialogHeader')"
      [modal]="true"
      [closable]="true"
      [dismissableMask]="true"
      [draggable]="false"
      [resizable]="false"
      [visible]="writeAccess.isPromptVisible()"
      (visibleChange)="onVisibleChange($event)"
      styleClass="w-full max-w-md mx-4"
    >
      <div class="flex items-start gap-3.5 pt-1">
        <span
          class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
        >
          <i class="pi pi-lock text-base" aria-hidden="true"></i>
        </span>

        <div class="space-y-1.5">
          <p class="m-0 text-sm font-medium text-[var(--app-text)]">
            {{ i18n.t('auth.dialogTitle') }}
          </p>
          <p class="m-0 text-sm text-[var(--app-text-muted)]">
            {{ dialogDescription() }}
          </p>
        </div>
      </div>

      <ng-template #footer>
        <div class="flex w-full items-center justify-end gap-2 pt-2">
          <app-generic-button
            [label]="i18n.t('auth.dialogCancel')"
            variant="outlined"
            severity="secondary"
            (clicked)="writeAccess.cancel()"
          />
          <app-generic-button
            [label]="i18n.t('auth.dialogGoToLogin')"
            icon="pi pi-sign-in"
            (clicked)="writeAccess.goToLogin()"
          />
        </div>
      </ng-template>
    </p-dialog>
  `,
})
export class AuthRequiredDialogComponent {
  protected readonly writeAccess = inject(WriteAccessService);
  protected readonly i18n = inject(TranslationService);

  protected readonly dialogDescription = computed(() => {
    const raw = this.writeAccess.pendingActionDescription();
    if (!raw || raw === DEFAULT_EN_DESCRIPTION) {
      return this.i18n.t('auth.dialogDefaultDescription');
    }
    return raw;
  });

  protected onVisibleChange(visible: boolean): void {
    if (!visible) {
      this.writeAccess.cancel();
    }
  }
}
