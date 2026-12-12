import { createContext, createElement, useContext, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { createLocaleStore } from './locale-store';
import type { TranslationOptions, TranslationState } from './locale-store';

export type { LocaleLoader, TranslationOptions } from './locale-store';
export type { Dictionary, Translate, Variables } from './messages';

export interface TranslationProviderProps extends TranslationOptions {
  children?: ReactNode;
}

const TranslationContext = createContext<ReturnType<typeof createLocaleStore> | null>(null);

export function TranslationProvider({ children, ...options }: TranslationProviderProps) {
  const [store] = useState(() => createLocaleStore(options));
  return createElement(TranslationContext.Provider, { value: store }, children);
}

export interface Translation extends TranslationState {
  changeLanguage(language: string): Promise<boolean>;
}

export function useTranslation(): Translation {
  const store = useContext(TranslationContext);
  if (!store) throw new Error('useTranslation must be used inside a TranslationProvider.');

  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { ...snapshot, changeLanguage: store.changeLanguage };
}
