import { useEffect, useState } from "react";

function formatHMS(totalSeconds: number) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, "0")).join(":");
}

/** Time since `start` as HH:MM:SS, ticking every second while `active`. */
export function useLiveDuration(start: string, active: boolean): string {
    const elapsed = () => Math.max(0, Math.floor((Date.now() - new Date(start).getTime()) / 1000));
    const [seconds, setSeconds] = useState(elapsed);

    useEffect(() => {
        if (!active) return;
        setSeconds(elapsed());
        const interval = setInterval(() => setSeconds(elapsed()), 1000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [start, active]);

    return formatHMS(seconds);
}
