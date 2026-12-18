/**
 * Language detection
 *
 * The app follows the browser's language and only falls back to English when it
 * cannot recognise one. It used to pin `lng: 'en'` at init, which overrode the
 * detector entirely - the browser setting never had any effect.
 */

import { normalizeLanguage, SUPPORTED_LANGUAGES } from '../i18n/config';

describe('normalizeLanguage', () => {
  it('always returns a language the app actually ships', () => {
    const inputs = ['en', 'zh-TW', 'ko', 'fil', 'sv', 'de-DE', 'ja', '', 'xx-YY', 'nonsense'];
    for (const input of inputs) {
      expect(SUPPORTED_LANGUAGES).toContain(normalizeLanguage(input));
    }
  });

  it('matches English regardless of region', () => {
    for (const tag of ['en', 'en-US', 'en-GB', 'en-AU', 'EN']) {
      expect(normalizeLanguage(tag)).toBe('en');
    }
  });

  it('sends every Chinese variant to the Traditional locale', () => {
    // Traditional Chinese is the only Chinese bundled. Stripping subtags the way
    // i18next does would take zh-Hant-TW to "zh", which matches nothing.
    for (const tag of ['zh-TW', 'zh-Hant', 'zh-Hant-TW', 'zh-HK', 'zh-MO', 'zh-CN', 'zh']) {
      expect(normalizeLanguage(tag)).toBe('zh-TW');
    }
  });

  it('matches Korean regardless of region', () => {
    for (const tag of ['ko', 'ko-KR', 'ko-Kore-KR']) {
      expect(normalizeLanguage(tag)).toBe('ko');
    }
  });

  it('accepts both Filipino and Tagalog tags', () => {
    for (const tag of ['fil', 'fil-PH', 'tl', 'tl-PH']) {
      expect(normalizeLanguage(tag)).toBe('fil');
    }
  });

  it('matches Swedish in Sweden and Finland', () => {
    for (const tag of ['sv', 'sv-SE', 'sv-FI', 'SV-fi']) {
      expect(normalizeLanguage(tag)).toBe('sv');
    }
  });

  it('falls back to English for anything unrecognised', () => {
    for (const tag of ['de', 'fr-CA', 'ja-JP', 'es', 'ar', 'xx', 'sva']) {
      expect(normalizeLanguage(tag)).toBe('en');
    }
  });

  it('survives a missing or empty value', () => {
    expect(normalizeLanguage(undefined)).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
    expect(normalizeLanguage('')).toBe('en');
  });
});
