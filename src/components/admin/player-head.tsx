import { useState } from "react";

import { cn } from "@/lib/utils.ts";
import { DEFAULT_PLAYER_HEAD, playerHeadUrl } from "@/lib/player-head.ts";

type PlayerHeadSize = 24 | 32 | 40 | 56 | 72;

const sizes: Record<PlayerHeadSize, { head: string; dot: string; ring: string }> = {
    24: { head: "size-6 rounded-[5px]", dot: "size-2 ring-[1.5px]", ring: "outline-[1.5px] outline-offset-[1.5px]" },
    32: { head: "size-8 rounded-md", dot: "size-2.5 ring-2", ring: "outline-2 outline-offset-2" },
    40: { head: "size-10 rounded-lg", dot: "size-3 ring-2", ring: "outline-2 outline-offset-2" },
    56: { head: "size-14 rounded-lg", dot: "size-3.5 ring-[3px]", ring: "outline-2 outline-offset-2" },
    72: { head: "size-18 rounded-xl", dot: "size-4 ring-[3px]", ring: "outline-[2.5px] outline-offset-[2.5px]" },
};

interface PlayerHeadProps extends Omit<React.ComponentProps<"span">, "children"> {
    xuid?: string | null;
    /** The player's name, for the image's alt text. */
    name: string;
    size?: PlayerHeadSize;
    online?: boolean;
    patron?: boolean;
}

/**
 * The one way to picture a player: their Minecraft head. Online players get a
 * green dot; patrons get the &c red ring, drawn outside the head so it never
 * changes the layout.
 *
 * The dot's outline matches the surface behind it: set `--surface` on the
 * parent (rows do this) or it falls back to the card grey.
 */
function PlayerHead({ xuid, name, size = 40, online = false, patron = false, className, ...props }: PlayerHeadProps) {
    const [failed, setFailed] = useState(false);
    const s = sizes[size];

    return (
        <span data-slot="player-head" className={cn("relative inline-flex shrink-0", className)} {...props}>
            <img
                src={failed ? DEFAULT_PLAYER_HEAD : playerHeadUrl(xuid)}
                alt={`${name}'s head`}
                loading="lazy"
                draggable={false}
                onError={() => setFailed(true)}
                className={cn(
                    "bg-muted object-cover [image-rendering:pixelated]",
                    s.head,
                    patron && cn("outline-solid outline-patron", s.ring),
                )}
            />
            {online && (
                <span
                    data-slot="player-head-online"
                    aria-label="Online"
                    className={cn(
                        "absolute -right-0.5 -bottom-0.5 rounded-full bg-green-500 ring-[color:var(--surface,var(--card))]",
                        s.dot,
                    )}
                />
            )}
        </span>
    );
}

export { PlayerHead };
export type { PlayerHeadProps, PlayerHeadSize };
