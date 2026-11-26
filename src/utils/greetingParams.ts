import { GreetingSettings, ThemeId } from '../types';
import { DEFAULT_GREETING_SETTINGS, THEMES } from '../config/themes';

export function readInitialGreetingFromUrl(): GreetingSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_GREETING_SETTINGS };
  const params = new URLSearchParams(window.location.search);
  const name = params.get('name')?.trim() ?? DEFAULT_GREETING_SETTINGS.name;
  const mainText = params.get('text')?.trim() || DEFAULT_GREETING_SETTINGS.mainText;
  const subText = params.get('sub')?.trim() ?? DEFAULT_GREETING_SETTINGS.subText;
  const hidden = params.get('hideGreeting') === '1' || params.get('greeting') === '0';

  return {
    visible: !hidden,
    mainText,
    name,
    subText,
  };
}

export function readInitialThemeFromUrl(fallback: ThemeId): ThemeId {
  if (typeof window === 'undefined') return fallback;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('theme')?.trim() as ThemeId | undefined;
  if (raw && raw in THEMES) return raw;
  return fallback;
}

export function buildShareUrl(greeting: GreetingSettings, theme: ThemeId): string {
  const url = new URL(window.location.href);
  url.search = '';

  const trimmedName = greeting.name.trim();
  const trimmedMain = greeting.mainText.trim();
  const trimmedSub = greeting.subText.trim();

  if (trimmedName) url.searchParams.set('name', trimmedName);
  if (trimmedMain && trimmedMain !== DEFAULT_GREETING_SETTINGS.mainText) {
    url.searchParams.set('text', trimmedMain);
  }
  if (trimmedSub !== DEFAULT_GREETING_SETTINGS.subText) {
    url.searchParams.set('sub', trimmedSub);
  }
  if (!greeting.visible) {
    url.searchParams.set('hideGreeting', '1');
  }
  if (theme !== 'classic') {
    url.searchParams.set('theme', theme);
  }
  return url.toString();
}
