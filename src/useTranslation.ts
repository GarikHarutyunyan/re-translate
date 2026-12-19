import { useContext, useSyncExternalStore } from 'react';

import { TranslationContext } from './TranslationProvider/TranslationProvider';
import type { ITranslationState } from './locale-store';

export interface ITranslation extends ITranslationState {
  changeLanguage(language: string): Promise<boolean>;
}

export const useTranslation = (): ITranslation => {
  const store = useContext(TranslationContext);

  if (!store) {
    throw new Error('useTranslation must be used inside a TranslationProvider.');
  }

  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  return { ...snapshot, changeLanguage: store.changeLanguage };
};
