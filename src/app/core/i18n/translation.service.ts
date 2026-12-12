import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { AppLanguage, TRANSLATIONS, TranslationKey } from './translations';

const LANGUAGE_STORAGE_KEY = 'takwene_lang';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly document = inject(DOCUMENT);

  readonly language = signal<AppLanguage>(this.restoreLanguage());
  readonly isRtl = computed(() => this.language() === 'ar');
  readonly dir = computed<'ltr' | 'rtl'>(() => (this.isRtl() ? 'rtl' : 'ltr'));

  constructor() {
    this.applyDocumentAttributes(this.language(), this.dir());

    effect(() => {
      const lang = this.language();
      const direction = this.dir();
      this.applyDocumentAttributes(lang, direction);
      this.persistLanguage(lang);
    });
  }

  setLanguage(lang: AppLanguage): void {
    this.language.set(lang);
  }

  toggleLanguage(): void {
    this.language.update((current) => (current === 'en' ? 'ar' : 'en'));
  }

  t(key: TranslationKey): string {
    return TRANSLATIONS[this.language()][key];
  }

  tf(key: TranslationKey, params: Record<string, string | number>): string {
    let text = this.t(key);
    for (const [paramKey, value] of Object.entries(params)) {
      text = text.replaceAll(`{{${paramKey}}}`, String(value));
    }
    return text;
  }

  translateStatus(status: string): string {
    const key = `status.${status.trim().toLowerCase()}` as TranslationKey;
    const dictionary = TRANSLATIONS[this.language()];
    return key in dictionary ? dictionary[key] : status;
  }

  translateEnumTitle(enumName: string): string {
    const key = `enums.name.${enumName.trim()}` as TranslationKey;
    const dictionary = TRANSLATIONS[this.language()];
    if (key in dictionary) {
      return dictionary[key];
    }
    return enumName.replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  private applyDocumentAttributes(lang: AppLanguage, dir: 'ltr' | 'rtl'): void {
    const root = this.document?.documentElement;
    if (!root) {
      return;
    }
    root.lang = lang;
    root.dir = dir;
  }

  private restoreLanguage(): AppLanguage {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return saved === 'ar' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  }

  private persistLanguage(lang: AppLanguage): void {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
  }
}
