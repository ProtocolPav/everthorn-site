import React from "react";

import { findPlayerHead } from "@/components/features/map/lib/player-heads.ts";

/** A player's head, once it's ready to show. `undefined` until then, and for players without a skin. */
export function usePlayerHead(xuid: string | null | undefined): string | undefined {
    const [head, setHead] = React.useState<{ xuid: string; src: string }>();

    React.useEffect(() => {
        if (!xuid) return;
        let cancelled = false;
        void findPlayerHead(xuid).then((src) => {
            if (!src || cancelled) return;
            const image = new Image();
            image.onload = () => {
                if (!cancelled) setHead({ xuid, src });
            };
            image.src = src;
        });
        return () => {
            cancelled = true;
        };
    }, [xuid]);

    return head && head.xuid === xuid ? head.src : undefined;
}
