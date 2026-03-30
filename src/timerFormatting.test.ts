import { describe, expect, it } from 'vitest';

import {
    formatDurationSummary,
    formatTimerAnnouncement,
    getDurationMillisecondsFromParts,
    parseTimeInputValue,
} from './timerFormatting';

describe('parseTimeInputValue', () => {
    it('returns zero for invalid values', () => {
        expect(parseTimeInputValue('')).toBe(0);
        expect(parseTimeInputValue('abc')).toBe(0);
    });

    it('clamps values into the supported range', () => {
        expect(parseTimeInputValue('-5')).toBe(0);
        expect(parseTimeInputValue('12')).toBe(12);
        expect(parseTimeInputValue('120')).toBe(99);
    });
});

describe('getDurationMillisecondsFromParts', () => {
    it('converts hours, minutes, and seconds into milliseconds', () => {
        expect(getDurationMillisecondsFromParts(1, 2, 3)).toBe(3_723_000);
    });
});

describe('formatTimerAnnouncement', () => {
    it('formats hour-based announcements', () => {
        expect(formatTimerAnnouncement(1, 2, 3)).toBe('1時間 2分 3秒');
    });

    it('formats minute-based announcements', () => {
        expect(formatTimerAnnouncement(0, 5, 9)).toBe('5分 9秒');
    });

    it('formats second-based announcements', () => {
        expect(formatTimerAnnouncement(0, 0, 9)).toBe('9秒');
    });
});

describe('formatDurationSummary', () => {
    it('omits empty hour and minute segments', () => {
        expect(formatDurationSummary(0, 25, 0)).toBe('25分');
        expect(formatDurationSummary(0, 0, 45)).toBe('45秒');
    });

    it('keeps all meaningful segments for longer sessions', () => {
        expect(formatDurationSummary(1, 5, 0)).toBe('1時間5分');
        expect(formatDurationSummary(1, 0, 30)).toBe('1時間30秒');
    });
});
