import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { extractApiError } from '../../../core/api/api-error.util';
import { AuthService } from '../../../core/auth/auth.service';
import { WriteAccessService } from '../../../core/auth/write-access.service';
import { TranslationService } from '../../../core/i18n/translation.service';
import { PaginationMeta } from '../../../core/models/general-response.model';
import { GenericButtonComponent } from '../../../shared/components/generic-button/generic-button.component';
import { ArtistsTableComponent } from '../components/artists-table.component';
import { CreateArtistDialogComponent } from '../components/create-artist-dialog.component';
import { ArtistItem } from '../models/artist.model';
import { ArtistService } from '../services/artist.service';

const DEFAULT_PAGE_SIZE = 20;

@Component({
  selector: 'app-artists-page',
  imports: [GenericButtonComponent, ArtistsTableComponent, CreateArtistDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="m-0 text-2xl font-bold tracking-tight text-[var(--app-text)]">
            {{ i18n.t('artists.pageTitle') }}
          </h1>
          <p class="mt-1 mb-0 text-sm text-[var(--app-text-muted)]">
            {{ i18n.t('artists.pageSubtitle') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <app-generic-button
            [label]="i18n.t('common.refresh')"
            icon="pi pi-refresh"
            variant="outlined"
            severity="secondary"
            [loading]="loading()"
            (clicked)="loadArtists(currentPage())"
          />
          <app-generic-button
            [label]="i18n.t('artists.addArtist')"
            icon="pi pi-user-plus"
            (clicked)="onAddArtistClick()"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('artists.metricTotal') }}
          </p>
          <p class="mt-2 mb-0 text-2xl font-bold text-[var(--app-text)]">
            {{ loading() ? '—' : totalCount() }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('artists.metricCountries') }}
          </p>
          <p class="mt-2 mb-0 text-2xl font-bold text-[var(--app-text)]">
            {{ loading() ? '—' : countriesCount() }}
          </p>
        </div>

        <div
          class="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs"
        >
          <p class="m-0 text-xs font-medium uppercase tracking-wider text-[var(--app-text-muted)]">
            {{ i18n.t('artists.metricAccess') }}
          </p>
          <div class="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <i
              [class]="
                (authService.isAuthenticated() ? 'pi pi-shield' : 'pi pi-eye') +
                ' text-[var(--app-accent)]'
              "
              aria-hidden="true"
            ></i>
            <span>
              {{
                authService.isAuthenticated()
                  ? i18n.t('artists.accessReadWrite')
                  : i18n.t('artists.accessPublicRead')
              }}
            </span>
          </div>
        </div>
      </div>

      <app-artists-table
        [artists]="artists()"
        [totalCount]="totalCount()"
        [pagination]="pagination()"
        [loading]="loading()"
        [errorMessage]="errorMessage()"
        (retry)="loadArtists(currentPage())"
        (pageChange)="loadArtists($event)"
      />

      <app-create-artist-dialog
        [visible]="createDialogVisible()"
        (visibleChange)="createDialogVisible.set($event)"
        (created)="onArtistCreated()"
      />
    </div>
  `,
})
export class ArtistsPageComponent implements OnInit {
  private readonly artistService = inject(ArtistService);
  private readonly writeAccess = inject(WriteAccessService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authService = inject(AuthService);
  protected readonly i18n = inject(TranslationService);

  protected readonly artists = signal<ArtistItem[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pagination = signal<PaginationMeta | null>(null);
  protected readonly currentPage = signal(1);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly createDialogVisible = signal(false);

  protected readonly countriesCount = computed(() => {
    const countries = new Set(
      this.artists()
        .map((artist) => artist.country.trim().toLowerCase())
        .filter((country) => country.length > 0),
    );
    return countries.size;
  });

  ngOnInit(): void {
    this.loadArtists(1);
  }

  protected loadArtists(page: number): void {
    this.currentPage.set(page);
    this.loading.set(true);
    this.errorMessage.set(null);

    this.artistService
      .getArtists({ page, pageSize: DEFAULT_PAGE_SIZE })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (result) => {
          this.artists.set(result.items);
          this.totalCount.set(result.totalCount);
          this.pagination.set(result.pagination);
        },
        error: (error: unknown) => {
          this.errorMessage.set(extractApiError(error, this.i18n.t('artists.errorFallback')));
        },
      });
  }

  protected async onAddArtistClick(): Promise<void> {
    const allowed = await this.writeAccess.ensureAuthenticated(
      this.i18n.t('artists.writeGuardDescription'),
      '/artists',
    );
    if (allowed) {
      this.createDialogVisible.set(true);
    }
  }

  protected onArtistCreated(): void {
    this.loadArtists(1);
  }
}
