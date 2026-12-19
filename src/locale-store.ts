import { createTranslate } from './messages';
import type { IDictionary, Translate } from './messages';

export type LocaleLoader = () => Promise<IDictionary>;

export interface ITranslationOptions {
  initialLanguage: string;
  initialDictionary: IDictionary;
  fallbackDictionary?: IDictionary;
  loaders?: Readonly<Record<string, LocaleLoader>>;
}

export interface ITranslationState {
  language: string;
  loadingLanguage: string | null;
  error: Error | null;
  t: Translate;
}

function isDictionary(value: unknown): value is IDictionary {
  return value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && Object.values(value).every((entry: unknown) => {
      return typeof entry === 'string' || isDictionary(entry);
    });
}

export function createLocaleStore({
  initialLanguage,
  initialDictionary,
  fallbackDictionary = initialDictionary,
  loaders = {},
}: ITranslationOptions) {
  const dictionaries = new Map([[initialLanguage, initialDictionary]]);
  const inFlight = new Map<string, Promise<IDictionary>>();
  const listeners = new Set<() => void>();
  let latestRequest = 0;
  let snapshot: ITranslationState = {
    language: initialLanguage,
    t: createTranslate(initialDictionary, fallbackDictionary),
    loadingLanguage: null,
    error: null,
  };

  function update(next: ITranslationState) {
    snapshot = next;

    for (const listener of listeners) {
      listener();
    }
  }

  function load(language: string): Promise<IDictionary> {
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

  async function changeLanguage(language: string): Promise<boolean> {
    const request = ++latestRequest;

    if (language === snapshot.language) {
      if (snapshot.loadingLanguage !== null || snapshot.error !== null) {
        update({ ...snapshot, loadingLanguage: null, error: null });
      }

      return true;
    }

    let dictionary = dictionaries.get(language);

    if (!dictionary) {
      const pending = load(language);
      update({ ...snapshot, loadingLanguage: language, error: null });

      try {
        dictionary = await pending;
      } catch (cause) {
        if (request === latestRequest) {
          const error = cause instanceof Error ? cause : new Error(`Could not load "${language}".`);
          update({ ...snapshot, loadingLanguage: null, error });
        }

        return false;
      }
    }

    if (request !== latestRequest) {
      return false;
    }

    update({
      language,
      t: createTranslate(dictionary, fallbackDictionary),
      loadingLanguage: null,
      error: null,
    });

    return true;
  }

  return {
    getSnapshot: () => {
      return snapshot;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    changeLanguage,
  };
}
