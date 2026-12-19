import { createContext, createElement, useState } from 'react';
import type { ReactNode } from 'react';

import { createLocaleStore } from '../locale-store';
import type { ITranslationOptions } from '../locale-store';

export const TranslationContext = createContext<ReturnType<typeof createLocaleStore> | null>(null);

export interface ITranslationProviderProps extends ITranslationOptions {
  children?: ReactNode;
}

export const TranslationProvider = ({ children, ...options }: ITranslationProviderProps) => {
  const [store] = useState(() => {
    return createLocaleStore(options);
  });

  return createElement(TranslationContext.Provider, { value: store }, children);
};
