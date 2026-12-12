import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Tag } from 'primeng/tag';
import { TranslationService } from '../../../core/i18n/translation.service';

type TagSeverity = 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast';

interface StatusPresentation {
  severity: TagSeverity;
  icon: string;
}

const STATUS_PRESENTATION_MAP: Record<string, StatusPresentation> = {
  draft: { severity: 'secondary', icon: 'pi pi-file-edit' },
  submitted: { severity: 'info', icon: 'pi pi-send' },
  distributed: { severity: 'success', icon: 'pi pi-check-circle' },
  pending: { severity: 'warn', icon: 'pi pi-clock' },
  live: { severity: 'success', icon: 'pi pi-bolt' },
  rejected: { severity: 'danger', icon: 'pi pi-times-circle' },
};

const DEFAULT_STATUS_PRESENTATION: StatusPresentation = {
  severity: 'secondary',
  icon: 'pi pi-tag',
};

@Component({
  selector: 'app-status-badge',
  imports: [Tag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-tag
      [value]="displayLabel()"
      [severity]="presentation().severity"
      [icon]="showIcon() ? presentation().icon : undefined"
      [rounded]="rounded()"
    />
  `,
})
export class StatusBadgeComponent {
  private readonly i18n = inject(TranslationService);

  readonly status = input.required<string>();
  readonly showIcon = input<boolean>(true);
  readonly rounded = input<boolean>(true);

  protected readonly displayLabel = computed(() => this.i18n.translateStatus(this.status()));

  protected readonly presentation = computed<StatusPresentation>(() => {
    const normalized = this.status().trim().toLowerCase();
    return STATUS_PRESENTATION_MAP[normalized] ?? DEFAULT_STATUS_PRESENTATION;
  });
}
