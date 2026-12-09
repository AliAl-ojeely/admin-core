import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { config, useWorkspace } from './context';
import { preferenceStorage } from './storage';
import {
  accentStorageKey,
  accentTokens,
  isAccent,
  readAccent,
  saveAccent,
} from '../core/branding/palette';
import type { AccentId } from '../core/branding/palette';
import { publicAsset } from '../core/branding/identity';

interface BrandingContext {
  accent: AccentId;
  setAccent: (accent: AccentId) => void;
  resetAccent: () => void;
  storageError: boolean;
}
const Context = createContext<BrandingContext | null>(null);
const preferenceKey = accentStorageKey(config.name, config.dataMode, config.apiBasePath);
const storage = preferenceStorage;
export const brandLogo = config.logoPath
  ? publicAsset(import.meta.env.BASE_URL, config.logoPath)
  : null;

export function BrandingProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useWorkspace();
  const [accent, setValue] = useState(() =>
    readAccent(storage, preferenceKey, config.defaultAccent, config.allowAccentCustomization),
  );
  const [storageError, setStorageError] = useState(false);
  const setAccent = useCallback((value: AccentId) => {
    if (!config.allowAccentCustomization || !isAccent(value)) return;
    setValue(value);
    setStorageError(!saveAccent(storage, preferenceKey, value));
  }, []);
  const resetAccent = useCallback(() => {
    if (!config.allowAccentCustomization) return;
    setValue(config.defaultAccent);
    setStorageError(!saveAccent(storage, preferenceKey, null));
  }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const tokens = accentTokens(accent, resolvedTheme);
    root.dataset.accent = accent;
    for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value);
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColor) themeColor.content = resolvedTheme === 'dark' ? '#000000' : '#ffffff';
    return () => {
      delete root.dataset.accent;
      for (const key of Object.keys(tokens)) root.style.removeProperty(key);
    };
  }, [accent, resolvedTheme]);
  useLayoutEffect(() => {
    document.title = config.name;
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (favicon && brandLogo) {
      const fallback = publicAsset(import.meta.env.BASE_URL, 'logo.svg');
      const restore = () => {
        favicon.href = fallback;
      };
      favicon.removeAttribute('type');
      favicon.addEventListener('error', restore, { once: true });
      favicon.href = brandLogo;
      return () => {
        favicon.removeEventListener('error', restore);
      };
    }
  }, []);
  const value = useMemo(
    () => ({ accent, setAccent, resetAccent, storageError }),
    [accent, setAccent, resetAccent, storageError],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useBranding() {
  const value = useContext(Context);
  if (!value) throw new Error('BrandingProvider missing');
  return value;
}
