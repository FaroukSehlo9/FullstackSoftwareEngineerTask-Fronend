import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Dialog } from 'primeng/dialog';
import { GenericButtonComponent } from '../../shared/components/generic-button/generic-button.component';
import { WriteAccessService } from './write-access.service';

@Component({
  selector: 'app-auth-required-dialog',
  imports: [Dialog, GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      header="Sign in required"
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
            Authentication is required for write actions
          </p>
          <p class="m-0 text-sm text-[var(--app-text-muted)]">
            {{ writeAccess.pendingActionDescription() }}
          </p>
        </div>
      </div>

      <ng-template #footer>
        <div class="flex w-full items-center justify-end gap-2 pt-2">
          <app-generic-button
            label="Cancel"
            variant="outlined"
            severity="secondary"
            (clicked)="writeAccess.cancel()"
          />
          <app-generic-button
            label="Go to Login"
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

  protected onVisibleChange(visible: boolean): void {
    if (!visible) {
      this.writeAccess.cancel();
    }
  }
}
