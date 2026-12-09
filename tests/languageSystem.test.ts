import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDeviceLanguage,
  SUPPORTED_LANGUAGES,
  translateKey,
  UI_TRANSLATIONS,
} from '../src/i18n/languages.ts';
import type { TranslationKey } from '../src/i18n/languages.ts';

test('Language catalog provides exactly 23 unique languages (English + 22 Scheduled Indian languages)', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 23);
  const codes = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
  assert.equal(codes.size, 23);

  const requiredKeys = Object.keys(UI_TRANSLATIONS.en) as TranslationKey[];
  for (const lang of SUPPORTED_LANGUAGES) {
    assert.ok(lang.nativeName.trim().length > 0, `nativeName required for ${lang.code}`);
    assert.ok(lang.englishName.trim().length > 0, `englishName required for ${lang.code}`);
    assert.ok(lang.shortBadge.trim().length > 0, `shortBadge required for ${lang.code}`);
    for (const key of requiredKeys) {
      const value = translateKey(lang.code, key);
      assert.ok(value && value.trim().length > 0, `Missing translation ${key} for ${lang.code}`);
    }
  }
});

test('detectDeviceLanguage automatically selects matching language from device locale settings', () => {
  assert.equal(detectDeviceLanguage(['hi-IN', 'en-IN'], 'hi-IN').code, 'hi');
  assert.equal(detectDeviceLanguage(['bn-IN'], 'en-US').code, 'bn');
  assert.equal(detectDeviceLanguage(['ta-IN'], 'ta-IN').code, 'ta');
  assert.equal(detectDeviceLanguage(['te-IN'], 'te-IN').code, 'te');
  assert.equal(detectDeviceLanguage(['mr-IN'], 'mr-IN').code, 'mr');
  assert.equal(detectDeviceLanguage(['gu-IN'], 'gu-IN').code, 'gu');
  assert.equal(detectDeviceLanguage(['pa-Guru-IN'], 'en-US').code, 'pa');
  assert.equal(detectDeviceLanguage(['gom-IN'], 'en-US').code, 'kok');
  assert.equal(detectDeviceLanguage(['sat-Olck-IN'], 'en-US').code, 'sat');
  assert.equal(detectDeviceLanguage(['ur-IN'], 'en-US').code, 'ur');
  assert.equal(detectDeviceLanguage(['ml-IN'], 'en-US').code, 'ml');
  assert.equal(detectDeviceLanguage(['kn-IN'], 'en-US').code, 'kn');
  assert.equal(detectDeviceLanguage(['or-IN'], 'en-US').code, 'or');
  // Unsupported foreign locale cleanly falls back to English
  assert.equal(detectDeviceLanguage(['fr-FR', 'de-DE'], 'fr-FR').code, 'en');
  assert.equal(detectDeviceLanguage([], null).code, 'en');
});
