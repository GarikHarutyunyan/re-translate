import { useContext } from 'react';

import { TranslationContext } from './TranslationProvider/TranslationProvider';
import type { ITranslation } from './translation.types';

export const useTranslation = (): ITranslation => {
  const translation = useContext(TranslationContext);

  if (!translation) {
    throw new Error('useTranslation must be used inside a TranslationProvider.');
  }

  return translation;
};
