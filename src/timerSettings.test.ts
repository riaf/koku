import { describe, expect, it } from 'vitest';

import { DEFAULT_TIMER_SETTINGS, normalizeStoredSettings } from './timerSettings';

describe('normalizeStoredSettings', () => {
    it('returns defaults for invalid payloads', () => {
        expect(normalizeStoredSettings(null)).toEqual(DEFAULT_TIMER_SETTINGS);
        expect(normalizeStoredSettings('invalid')).toEqual(DEFAULT_TIMER_SETTINGS);
    });

    it('normalizes supported values and clamps numbers', () => {
        expect(
            normalizeStoredSettings({
                hours: 120,
                minutes: -5,
                seconds: 9.8,
                enableAnimation: false,
                soundPreset: 'bell',
                theme: 'dark',
                fontPreset: 'digital',
                enableVisualFeedback: true,
            }),
        ).toEqual({
            hours: 99,
            minutes: 0,
            seconds: 9,
            enableAnimation: false,
            soundPreset: 'bell',
            theme: 'dark',
            fontPreset: 'digital',
            enableVisualFeedback: true,
        });
    });

    it('falls back for unsupported option values', () => {
        expect(
            normalizeStoredSettings({
                soundPreset: 'alarm',
                theme: 'sepia',
                fontPreset: 'serif',
            }),
        ).toEqual(DEFAULT_TIMER_SETTINGS);
    });
});
