# Re Translate

Lightweight React localization with lazy-loaded JSON dictionaries.

```tsx
import { TranslationProvider, useTranslation } from 're-translate';

import en from './locales/en.json';

const loaders = {
  hy: async () => {
    const { default: messages } = await import('./locales/hy.json');

    return messages;
  },
};

const Welcome = () => {
  const { t, language, changeLanguage, loadingLanguage, error } = useTranslation();
  const welcomeMessage = t('account.welcome', { name: 'Ani' });
  const isArmenianDisabled = language === 'hy' || loadingLanguage === 'hy';
  const hasError = error !== null;
  const errorMessage = error?.message;

  const handleArmenianClick = () => {
    void changeLanguage('hy');
  };

  return (
    <>
      <p>{welcomeMessage}</p>
      <button disabled={isArmenianDisabled} onClick={handleArmenianClick}>
        Հայերեն
      </button>
      {hasError && <p role="alert">{errorMessage}</p>}
    </>
  );
};

export const App = () => {
  return (
    <TranslationProvider initialLanguage="en" initialDictionary={en} loaders={loaders}>
      <Welcome />
    </TranslationProvider>
  );
};
```

The English JSON can contain `{"account":{"welcome":"Hello, {{name}}!"}}`. Keys use dot paths. When a key is missing, the fallback dictionary is checked before returning the key. The initial dictionary is the default fallback. Missing variables stay visible as placeholders.

The provider reads its configuration when mounted. The active language changes when the selected dictionary is ready. `changeLanguage` resolves to `true` when the selection applies and `false` when it fails or a later selection supersedes it. On failure the previous language stays active and `error` is available through the hook.

## Retrying a locale load

A locale loader must return a dictionary of nested objects with string values. Invalid dictionaries leave the current language active. Calling `changeLanguage()` again after a failed load runs the loader again. If an in-page retry must work across browsers, use a loader that fetches the JSON and throws on a failed HTTP response. Retry behavior for a failed dynamic import depends on the browser and the failure. [Vite troubleshooting](https://vite.dev/guide/troubleshooting#failed-to-fetch-dynamically-imported-module-error)

## Development

Use Node.js 22 or newer.

```sh
npm install
npm test
```

See [contributor instructions](AGENTS.md) for the branch and release workflow and [code guidelines](CODE_GUIDELINES.md) for review and test requirements.
