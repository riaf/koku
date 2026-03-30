import { describe, expect, it } from 'vitest';

import {
    formatTimerAnnouncement,
    getDurationMillisecondsFromParts,
    getTimerDisplayScale,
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

describe('getTimerDisplayScale', () => {
    it('uses hour scale when at least one hour remains', () => {
        expect(getTimerDisplayScale(1, 0)).toBe('hours');
    });

    it('uses minute scale when minutes remain without hours', () => {
        expect(getTimerDisplayScale(0, 5)).toBe('minutes');
    });

    it('uses second scale for the final minute', () => {
        expect(getTimerDisplayScale(0, 0)).toBe('seconds');
    });
});
