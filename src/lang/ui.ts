import { createContext, useContext } from 'react';
import { TRANSLATIONS } from '../i18n';

/*
 * The site is English only. Visitors read other languages with their browser's
 * translation (Google Translate). tr() only fills in {placeholders}; it no longer
 * looks text up in a dictionary.
 */

export type Vars = Record<string, string | number>;
export type TrFn = (text: string, vars?: Vars) => string;

export function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

export const makeTr = (): TrFn => (text, vars) => interpolate(text, vars);

export const TrContext = createContext<TrFn>((text, vars) => interpolate(text, vars));
export const useTr = (): TrFn => useContext(TrContext);

export type Strings = typeof TRANSLATIONS.en;
export function buildStrings(): Strings {
  return TRANSLATIONS.en;
}
