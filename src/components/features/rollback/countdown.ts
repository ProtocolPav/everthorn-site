import { useEffect, useState } from "react";

interface Countdown {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    done: boolean;
}

function split(ms: number): Countdown {
    const total = Math.max(0, Math.floor(ms / 1000));
    return {
        days: Math.floor(total / 86_400),
        hours: Math.floor((total % 86_400) / 3600),
        minutes: Math.floor((total % 3600) / 60),
        seconds: total % 60,
        done: total === 0,
    };
}

/**
 * Time left until `target`, ticking every second. Null until mounted, so
 * server-rendered pages don't disagree with the browser's clock.
 */
function useCountdown(target: number): Countdown | null {
    const [now, setNow] = useState<number | null>(null);
    useEffect(() => {
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);
    return now === null ? null : split(target - now);
}

/** "6d 14h 03m" or "14h 03m 09s" once under a day. */
function formatCountdown({ days, hours, minutes, seconds }: Countdown): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return days > 0 ? `${days}d ${hours}h ${pad(minutes)}m` : `${hours}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export { formatCountdown, useCountdown };
export type { Countdown };
