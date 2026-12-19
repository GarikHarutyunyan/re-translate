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

export interface ITranslation extends ITranslationState {
  changeLanguage(language: string): Promise<boolean>;
}
