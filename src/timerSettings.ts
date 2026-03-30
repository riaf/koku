export type Theme = 'system' | 'light' | 'dark';
export type SoundPreset = 'none' | 'digital' | 'bell';
export type FontPreset = 'monospace' | 'digital';

export interface TimerSettings {
    hours: number;
    minutes: number;
    seconds: number;
    enableAnimation: boolean;
    soundPreset: SoundPreset;
    theme: Theme;
    fontPreset: FontPreset;
    enableVisualFeedback: boolean;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
    hours: 0,
    minutes: 5,
    seconds: 0,
    enableAnimation: true,
    soundPreset: 'digital',
    theme: 'system',
    fontPreset: 'monospace',
    enableVisualFeedback: false,
};

export const THEME_COLOR_BY_MODE = {
    light: '#ffffff',
    dark: '#0a0a0a',
} as const;

export function normalizeStoredSettings(value: unknown): TimerSettings {
    if (!value || typeof value !== 'object') {
        return { ...DEFAULT_TIMER_SETTINGS };
    }

    const candidate = value as Partial<TimerSettings>;

    return {
        hours: normalizeTimeUnit(candidate.hours, DEFAULT_TIMER_SETTINGS.hours),
        minutes: normalizeTimeUnit(candidate.minutes, DEFAULT_TIMER_SETTINGS.minutes),
        seconds: normalizeTimeUnit(candidate.seconds, DEFAULT_TIMER_SETTINGS.seconds),
        enableAnimation: typeof candidate.enableAnimation === 'boolean' ? candidate.enableAnimation : DEFAULT_TIMER_SETTINGS.enableAnimation,
        soundPreset: normalizeSoundPreset(candidate.soundPreset),
        theme: normalizeTheme(candidate.theme),
        fontPreset: normalizeFontPreset(candidate.fontPreset),
        enableVisualFeedback: typeof candidate.enableVisualFeedback === 'boolean' ? candidate.enableVisualFeedback : DEFAULT_TIMER_SETTINGS.enableVisualFeedback,
    };
}

function normalizeTimeUnit(value: unknown, fallback: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fallback;
    }

    return Math.min(99, Math.max(0, Math.floor(value)));
}

function normalizeSoundPreset(value: unknown): SoundPreset {
    return value === 'digital' || value === 'bell' || value === 'none'
        ? value
        : DEFAULT_TIMER_SETTINGS.soundPreset;
}

function normalizeTheme(value: unknown): Theme {
    return value === 'light' || value === 'dark' || value === 'system'
        ? value
        : DEFAULT_TIMER_SETTINGS.theme;
}

function normalizeFontPreset(value: unknown): FontPreset {
    return value === 'digital' || value === 'monospace'
        ? value
        : DEFAULT_TIMER_SETTINGS.fontPreset;
}
