import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { extractApiError } from '../../../core/api/api-error.util';
import { TranslationService } from '../../../core/i18n/translation.service';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { DspCatalogTableComponent } from '../components/dsp-catalog-table.component';
import { EnumReferenceGridComponent } from '../components/enum-reference-grid.component';
import { DspItem } from '../models/dsp.model';
import { EnumDefinitionDto } from '../models/enum.model';
import { DspService } from '../services/dsp.service';
import { EnumService } from '../services/enum.service';

@Component({
  selector: 'app-dsps-page',
  imports: [GenericButtonComponent, DspCatalogTableComponent, EnumReferenceGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="m-0 text-2xl font-bold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('dsps.pageTitle') }}
          </h1>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('dsps.pageSubtitle') }}
          </p>
        </div>

        <app-generic-button
          [label]="i18n.t('dsps.refreshAll')"
          icon="pi pi-refresh"
          variant="outlined"
          severity="secondary"
          [loading]="dspsLoading() || enumsLoading()"
          (clicked)="refreshAll()"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('dsps.metricProviders') }}
          </p>
          <p class="mt-2 mb-0 text-2xl font-bold text-[var(--app-text)]">
            {{ dspsLoading() ? '—' : dspsTotalCount() }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('dsps.metricEnums') }}
          </p>
          <p class="mt-2 mb-0 text-2xl font-bold text-[var(--app-text)]">
            {{ enumsLoading() ? '—' : enums().length }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('dsps.metricAccessMode') }}
          </p>
          <div class="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <i class="pi pi-eye text-[var(--app-accent)]" aria-hidden="true"></i>
            <span>{{ i18n.t('dsps.metricReadOnly') }}</span>
          </div>
        </div>
      </div>

      <app-dsp-catalog-table
        [dsps]="dsps()"
        [totalCount]="dspsTotalCount()"
        [loading]="dspsLoading()"
        [errorMessage]="dspsError()"
        (retry)="loadDsps()"
      />

      <app-enum-reference-grid
        [enums]="enums()"
        [loading]="enumsLoading()"
        [errorMessage]="enumsError()"
        (retry)="loadEnums(true)"
      />
    </div>
  `,
})
export class DspsPageComponent implements OnInit {
  private readonly dspService = inject(DspService);
  private readonly enumService = inject(EnumService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly i18n = inject(TranslationService);

  protected readonly dsps = signal<DspItem[]>([]);
  protected readonly dspsTotalCount = signal(0);
  protected readonly dspsLoading = signal(true);
  protected readonly dspsError = signal<string | null>(null);

  protected readonly enums = signal<EnumDefinitionDto[]>([]);
  protected readonly enumsLoading = signal(true);
  protected readonly enumsError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadDsps();
    this.loadEnums(false);
  }

  protected refreshAll(): void {
    this.loadDsps();
    this.loadEnums(true);
  }

  protected loadDsps(): void {
    this.dspsLoading.set(true);
    this.dspsError.set(null);

    this.dspService
      .getDsps()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.dspsLoading.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.dsps.set(result.items);
          this.dspsTotalCount.set(result.totalCount);
        },
        error: (error: unknown) => {
          this.dspsError.set(extractApiError(error, this.i18n.t('dsps.errorFallback')));
        },
      });
  }

  protected loadEnums(forceRefresh: boolean): void {
    this.enumsLoading.set(true);
    this.enumsError.set(null);

    this.enumService
      .getAllEnums(forceRefresh)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enumsLoading.set(false)),
      )
      .subscribe({
        next: (definitions) => {
          this.enums.set(definitions);
        },
        error: (error: unknown) => {
          this.enumsError.set(extractApiError(error, this.i18n.t('enums.errorFallback')));
        },
      });
  }
}
