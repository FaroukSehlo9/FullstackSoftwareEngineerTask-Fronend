import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toast } from 'primeng/toast';
import { AuthRequiredDialogComponent } from './core/auth/auth-required-dialog.component';
import { TranslationService } from './core/i18n/translation.service';
import { AppShellComponent } from './layout/app-shell/app-shell.component';

@Component({
  selector: 'app-root',
  imports: [Toast, AuthRequiredDialogComponent, AppShellComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly i18n = inject(TranslationService);
}
