import { createContext, createElement, useCallback, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { createLocaleCache } from '../locale-cache';
import { createTranslate } from '../messages';
import type { ITranslation, ITranslationOptions, ITranslationState } from '../translation.types';

export const TranslationContext = createContext<ITranslation | null>(null);

export interface ITranslationProviderProps extends ITranslationOptions {
  children?: ReactNode;
}

export const TranslationProvider = ({ children, ...options }: ITranslationProviderProps) => {
  const { initialLanguage, initialDictionary, fallbackDictionary = initialDictionary } = options;
  const [state, setState] = useState<ITranslationState>(() => {
    return {
      language: initialLanguage,
      t: createTranslate(initialDictionary, fallbackDictionary),
      loadingLanguage: null,
      error: null,
    };
  });
  const activeLanguageRef = useRef(initialLanguage);
  const latestRequestRef = useRef(0);
  const cacheRef = useRef<ReturnType<typeof createLocaleCache> | null>(null);

  if (cacheRef.current === null) {
    cacheRef.current = createLocaleCache(options);
  }

  const cache = cacheRef.current;
  const changeLanguage = useCallback(async (language: string): Promise<boolean> => {
    const request = ++latestRequestRef.current;

    if (language === activeLanguageRef.current) {
      setState((current) => {
        if (current.loadingLanguage === null && current.error === null) {
          return current;
        }

        return { ...current, loadingLanguage: null, error: null };
      });

      return true;
    }

    let dictionary = cache.dictionaries.get(language);

    if (!dictionary) {
      setState((current) => {
        return { ...current, loadingLanguage: language, error: null };
      });

      try {
        dictionary = await cache.loadDictionary(language);
      } catch (cause) {
        if (request === latestRequestRef.current) {
          const error = cause instanceof Error ? cause : new Error(`Could not load "${language}".`);
          setState((current) => {
            return { ...current, loadingLanguage: null, error };
          });
        }

        return false;
      }
    }

    if (request !== latestRequestRef.current) {
      return false;
    }

    // A second selection can arrive before React commits the queued state update.
    activeLanguageRef.current = language;
    setState({
      language,
      t: createTranslate(dictionary, cache.fallbackDictionary),
      loadingLanguage: null,
      error: null,
    });

    return true;
  }, [cache]);

  const value = useMemo(() => {
    return { ...state, changeLanguage };
  }, [state, changeLanguage]);

  return createElement(TranslationContext.Provider, { value }, children);
};
