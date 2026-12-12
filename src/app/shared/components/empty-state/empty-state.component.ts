import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { GenericButtonComponent } from '../generic-button/generic-button.component';

@Component({
  selector: 'app-empty-state',
  imports: [GenericButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--app-border)] bg-[var(--app-surface)] px-6 py-12 text-center"
    >
      <div
        class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-surface-muted)] text-[var(--app-text-muted)]"
      >
        <i [class]="icon() + ' text-xl'" aria-hidden="true"></i>
      </div>
      <h3 class="m-0 text-base font-semibold text-[var(--app-text)]">
        {{ title() }}
      </h3>
      @if (description()) {
        <p class="mt-2 max-w-md text-sm text-[var(--app-text-muted)]">
          {{ description() }}
        </p>
      }
      @if (actionLabel(); as label) {
        <div class="mt-5">
          <app-generic-button
            [label]="label"
            [icon]="actionIcon()"
            variant="outlined"
            severity="secondary"
            (clicked)="action.emit()"
          />
        </div>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input<string>('pi pi-inbox');
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly actionLabel = input<string | undefined>(undefined);
  readonly actionIcon = input<string | undefined>('pi pi-refresh');

  readonly action = output<void>();
}
