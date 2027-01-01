/** Holds the colour scheme picked with the switch. */
export const THEME_COOKIE = 'grimoire-theme';

/** `system` follows the scheme of the system. */
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export function isTheme(value: unknown): value is Theme {
	return THEMES.includes(value as Theme);
}

/** The picked scheme, or the default of the instance as long as none was picked. */
export function themeFrom(cookie: string | undefined, defaultTheme: Theme): Theme {
	return isTheme(cookie) ? cookie : defaultTheme;
}

/** The attribute for `<html>`, or nothing to follow the system. */
export function themeAttribute(theme: Theme): string {
	return theme === 'system' ? '' : `data-theme="${theme}"`;
}
