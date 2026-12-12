import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button, ButtonSeverity } from 'primeng/button';

@Component({
  selector: 'app-generic-button',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-button
      [label]="label()"
      [icon]="icon()"
      [iconPos]="iconPos()"
      [severity]="severity()"
      [variant]="variant()"
      [size]="size()"
      [type]="type()"
      [disabled]="disabled()"
      [loading]="loading()"
      [rounded]="rounded()"
      [fluid]="fluid()"
      [ariaLabel]="ariaLabel()"
      (onClick)="clicked.emit($event)"
    />
  `,
})
export class GenericButtonComponent {
  readonly label = input<string>('');
  readonly icon = input<string | undefined>(undefined);
  readonly iconPos = input<'left' | 'right'>('left');
  readonly severity = input<ButtonSeverity>('primary');
  readonly variant = input<'outlined' | 'text' | undefined>(undefined);
  readonly size = input<'small' | 'large' | undefined>(undefined);
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly rounded = input<boolean>(false);
  readonly fluid = input<boolean>(false);
  readonly ariaLabel = input<string | undefined>(undefined);

  readonly clicked = output<MouseEvent>();
}
