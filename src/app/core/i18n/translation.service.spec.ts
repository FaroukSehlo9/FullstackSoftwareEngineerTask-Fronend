import { TestBed } from '@angular/core/testing';
import { TranslationService } from './translation.service';

describe('TranslationService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('should default to English LTR and switch to Arabic RTL with persistence', () => {
    const service = TestBed.inject(TranslationService);

    expect(service.language()).toBe('en');
    expect(service.dir()).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');

    service.toggleLanguage();
    TestBed.flushEffects();

    expect(service.language()).toBe('ar');
    expect(service.dir()).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem('takwene_lang')).toBe('ar');
  });

  it('should restore saved Arabic language from localStorage', () => {
    localStorage.setItem('takwene_lang', 'ar');
    const service = TestBed.inject(TranslationService);

    expect(service.language()).toBe('ar');
    expect(service.isRtl()).toBe(true);
    expect(document.documentElement.dir).toBe('rtl');
  });
});
