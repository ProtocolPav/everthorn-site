import { useEffect, useState } from "react";

/** The current time in ms, updated every `intervalMs`, so countdowns and "live" checks move on their own. */
export function useNow(intervalMs = 60_000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(interval);
    }, [intervalMs]);

    return now;
}
