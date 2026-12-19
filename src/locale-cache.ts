import type { IDictionary } from './messages';
import type { ITranslationOptions } from './translation.types';

function isDictionary(value: unknown): value is IDictionary {
  return value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && Object.values(value).every((entry: unknown) => {
      return typeof entry === 'string' || isDictionary(entry);
    });
}

export function createLocaleCache({
  initialLanguage,
  initialDictionary,
  fallbackDictionary = initialDictionary,
  loaders = {},
}: ITranslationOptions) {
  const dictionaries = new Map([[initialLanguage, initialDictionary]]);
  const inFlight = new Map<string, Promise<IDictionary>>();

  function loadDictionary(language: string): Promise<IDictionary> {
    const pending = inFlight.get(language);

    if (pending) {
      return pending;
    }

    const loader = Object.prototype.hasOwnProperty.call(loaders, language) ? loaders[language] : undefined;

    if (!loader) {
      return Promise.reject(new Error(`No dictionary loader for "${language}".`));
    }

    const request = Promise.resolve()
      .then(loader)
      .then((dictionary) => {
        if (!isDictionary(dictionary)) {
          throw new Error(`Invalid dictionary for "${language}". Expected an object with string translations.`);
        }

        dictionaries.set(language, dictionary);

        return dictionary;
      })
      .finally(() => {
        inFlight.delete(language);
      });

    inFlight.set(language, request);

    return request;
  }

  return { dictionaries, fallbackDictionary, loadDictionary };
}
