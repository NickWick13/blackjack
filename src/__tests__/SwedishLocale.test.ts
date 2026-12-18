import i18n from '../i18n/config';

const variables = (text: string) => (text.match(/{{[^}]+}}/g) ?? []).sort();

// Look at the resources directly so English fallback cannot mask missing strings.
function checkTranslation(source: unknown, translation: unknown, path: string) {
  if (typeof source === 'string') {
    if (typeof translation !== 'string' || !translation.trim()) {
      throw new Error(`Missing Swedish text at ${path}`);
    }
    expect({ path, variables: variables(translation) }).toEqual({ path, variables: variables(source) });
    return;
  }
  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    checkTranslation(value, (translation as Record<string, unknown>)?.[key], `${path}.${key}`);
  }
}

it('supplies Swedish text with matching placeholders for every English key', () => {
  const en = i18n.getDataByLanguage('en');
  const sv = i18n.getDataByLanguage('sv');
  expect(en).toBeDefined();
  expect(sv).toBeDefined();
  checkTranslation(en, sv, 'sv');
});
