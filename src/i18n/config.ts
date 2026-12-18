import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import simulatorEn from './locales/en/simulator.json';
import simulatorZhTW from './locales/zh-TW/simulator.json';
import simulatorKo from './locales/ko/simulator.json';
import simulatorFil from './locales/fil/simulator.json';
import simulatorSv from './locales/sv/simulator.json';

// Import Traditional Chinese (zh-TW) translations
import commonZhTW from './locales/zh-TW/common.json';
import gameZhTW from './locales/zh-TW/game.json';
import actionsZhTW from './locales/zh-TW/actions.json';
import strategyZhTW from './locales/zh-TW/strategy.json';
import statsZhTW from './locales/zh-TW/stats.json';
import countZhTW from './locales/zh-TW/count.json';
import handZhTW from './locales/zh-TW/hand.json';
import bettingZhTW from './locales/zh-TW/betting.json';
import rulesZhTW from './locales/zh-TW/rules.json';
import aiZhTW from './locales/zh-TW/ai.json';

// Import English (en) translations
import commonEn from './locales/en/common.json';
import gameEn from './locales/en/game.json';
import actionsEn from './locales/en/actions.json';
import strategyEn from './locales/en/strategy.json';
import statsEn from './locales/en/stats.json';
import countEn from './locales/en/count.json';
import handEn from './locales/en/hand.json';
import bettingEn from './locales/en/betting.json';
import rulesEn from './locales/en/rules.json';
import aiEn from './locales/en/ai.json';

// Import Korean (ko) translations
import commonKo from './locales/ko/common.json';
import gameKo from './locales/ko/game.json';
import actionsKo from './locales/ko/actions.json';
import strategyKo from './locales/ko/strategy.json';
import statsKo from './locales/ko/stats.json';
import countKo from './locales/ko/count.json';
import handKo from './locales/ko/hand.json';
import bettingKo from './locales/ko/betting.json';
import rulesKo from './locales/ko/rules.json';
import aiKo from './locales/ko/ai.json';

// Import Filipino (fil) translations
import commonFil from './locales/fil/common.json';
import gameFil from './locales/fil/game.json';
import actionsFil from './locales/fil/actions.json';
import strategyFil from './locales/fil/strategy.json';
import statsFil from './locales/fil/stats.json';
import countFil from './locales/fil/count.json';
import handFil from './locales/fil/hand.json';
import bettingFil from './locales/fil/betting.json';
import rulesFil from './locales/fil/rules.json';
import aiFil from './locales/fil/ai.json';

const resources = {
  'zh-TW': {
    common: commonZhTW,
    game: gameZhTW,
    actions: actionsZhTW,
    strategy: strategyZhTW,
    stats: statsZhTW,
    count: countZhTW,
    hand: handZhTW,
    betting: bettingZhTW,
    rules: rulesZhTW,
    ai: aiZhTW,
  },
  en: {
    common: commonEn,
    game: gameEn,
    actions: actionsEn,
    strategy: strategyEn,
    stats: statsEn,
    count: countEn,
    hand: handEn,
    betting: bettingEn,
    rules: rulesEn,
    ai: aiEn,
  },
  ko: {
    common: commonKo,
    game: gameKo,
    actions: actionsKo,
    strategy: strategyKo,
    stats: statsKo,
    count: countKo,
    hand: handKo,
    betting: bettingKo,
    rules: rulesKo,
    ai: aiKo,
  },
  fil: {
    common: commonFil,
    game: gameFil,
    actions: actionsFil,
    strategy: strategyFil,
    stats: statsFil,
    count: countFil,
    hand: handFil,
    betting: bettingFil,
    rules: rulesFil,
    ai: aiFil,
  },
};

/** The locales that ship with the app */
export const SUPPORTED_LANGUAGES = ['en', 'zh-TW', 'ko', 'fil'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/**
 * Map whatever the browser reports onto one of the bundled locales.
 *
 * Browsers report all sorts of tags - `en-GB`, `zh-Hant-TW`, `zh-HK`, `tl-PH` -
 * and i18next's own fallback chain only strips subtags (`zh-Hant-TW` -> `zh`),
 * which does not match `zh-TW`. Matching on the primary subtag instead means a
 * Hong Kong or Macau browser gets Chinese rather than English.
 *
 * Anything that is not one of the four languages falls through to English.
 *
 * @param detected - Raw language tag from the browser or from storage
 * @returns One of SUPPORTED_LANGUAGES
 */
export function normalizeLanguage(detected: string | undefined | null): SupportedLanguage {
  const tag = (detected ?? '').toLowerCase();

  // Traditional Chinese is the only Chinese bundled, so every zh-* maps to it
  if (tag.startsWith('zh')) return 'zh-TW';
  if (tag.startsWith('ko')) return 'ko';
  // Filipino is `fil`; Tagalog `tl` is the same language to a reader here
  if (tag.startsWith('fil') || tag.startsWith('tl')) return 'fil';
  if (tag.startsWith('en')) return 'en';

  return 'en';
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    defaultNS: 'common',
    // No `lng` here on purpose: setting it pins the language and stops the
    // detector from ever looking at the browser.
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'blackjack-language',
      convertDetectedLanguage: normalizeLanguage,
    },
    interpolation: {
      escapeValue: false, // React already escapes
    },
    react: {
      useSuspense: false, // Disable suspense for simpler setup
    },
  });

// Keep the simulator namespace independent of the table's language selector.
const simulationResources = {
  en: simulatorEn, 'zh-TW': simulatorZhTW, ko: simulatorKo, fil: simulatorFil, sv: simulatorSv,
};
for (const [locale, strings] of Object.entries(simulationResources)) {
  i18n.addResourceBundle(locale, 'simulator', strings);
}

export default i18n;
