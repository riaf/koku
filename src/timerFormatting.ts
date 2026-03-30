export function parseTimeInputValue(value: string): number {
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed)) {
        return 0;
    }

    return Math.min(99, Math.max(0, parsed));
}

export function getDurationMillisecondsFromParts(hours: number, minutes: number, seconds: number): number {
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
}

export function formatTimerAnnouncement(hours: number, minutes: number, seconds: number): string {
    if (hours > 0) {
        return `${hours}時間 ${minutes}分 ${seconds}秒`;
    }

    if (minutes > 0) {
        return `${minutes}分 ${seconds}秒`;
    }

    return `${seconds}秒`;
}

export function getTimerDisplayScale(hours: number, minutes: number): 'hours' | 'minutes' | 'seconds' {
    if (hours > 0) {
        return 'hours';
    }

    if (minutes > 0) {
        return 'minutes';
    }

    return 'seconds';
}
