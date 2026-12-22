import { WarningIcon } from "@phosphor-icons/react";

import type { Toggle } from "@/components/features/map/types";
import { usePlayerHead } from "@/components/features/map/hooks/use-player-head.ts";
import { cn } from "@/lib/utils";

/** These fill their whole square, so at full size they would outweigh the other pins. */
const PIN_SIZES: Record<string, string> = {
    // Rounded as much as the players on the map: a sixth of the icon
    players: "size-4/5 rounded-[16.7%]",
    regions: "size-8",
};

interface StandingPinProps {
    pin: Toggle;
    /** The player to show, for players. */
    xuid?: string | null;
    /** Sits on the pin and moves along with it. */
    children?: React.ReactNode;
}

/**
 * A kind of pin standing on the map. Hidden, it hovers just off the ground, in brown
 * ink; shown again, it drops into place. Goes inside a `group` button.
 */
export function StandingPin({ pin, xuid, children }: StandingPinProps) {
    const head = usePlayerHead(pin.id === "players" ? xuid : undefined);
    return (
        <span data-slot="standing-pin" className="relative flex size-9 items-end justify-center">
            <span
                className={cn(
                    "absolute inset-x-1.5 -bottom-1 h-2 rounded-[50%] bg-black/55 transition-[scale,opacity] duration-250 motion-reduce:transition-none",
                    !pin.visible && "scale-60 opacity-50",
                )}
            />
            {/* Moves as one finished picture. Moving the image itself redraws its pixels, which makes them flicker */}
            <span
                className={cn(
                    "relative flex size-full items-end justify-center transition-[translate] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] will-change-[translate] motion-reduce:transition-none",
                    // Hidden pins are already off the ground, so they rise from there
                    pin.visible ? "group-hover:-translate-y-0.5" : "-translate-y-1 group-hover:-translate-y-1.5",
                )}
            >
                <img
                    // A new head fades in
                    key={head}
                    src={head ?? pin.image}
                    alt=""
                    draggable={false}
                    className={cn(
                        "origin-bottom object-contain object-bottom transition-[opacity,scale,filter] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] [image-rendering:pixelated] group-active:scale-90 motion-reduce:transition-none",
                        head && "animate-in fade-in-0 motion-reduce:animate-none",
                        PIN_SIZES[pin.id] ?? "size-full",
                        !pin.visible && "scale-85 [filter:sepia(1)_saturate(1.7)_hue-rotate(-12deg)_brightness(0.6)]",
                    )}
                />
                {children}
            </span>
        </span>
    );
}

/** Makes a kind stand out on the map while the mouse or keyboard focus is on its button. */
export function pointAtProps(id: string, point_at_pin: (id: string | null) => void) {
    return {
        onPointerEnter: (e: React.PointerEvent) => {
            if (e.pointerType === "mouse") point_at_pin(id);
        },
        onPointerLeave: () => point_at_pin(null),
        onFocus: (e: React.FocusEvent) => {
            if (e.currentTarget.matches(":focus-visible")) point_at_pin(id);
        },
        onBlur: () => point_at_pin(null),
    };
}

interface PinStatusProps {
    pin: Toggle;
    /** How many are online, for players. */
    online?: number;
    /** Its data couldn't be loaded or refreshed. */
    failed: boolean;
}

/** A dark edge all around, so the count reads on any head and ground, and the hard shadow of Minecraft's text. */
const COUNT_EDGE = ["-1px -1px", "0 -1px", "1px -1px", "-1px 0", "1px 0", "-1px 1px", "0 1px", "1px 1px", "2px 2px"]
    .map((offset) => `${offset} 0 #0b240b`)
    .concat("0 0 4px rgb(0 0 0 / 0.6)")
    .join(", ");

/**
 * What's worth knowing about a shown pin: trouble first, then who's online. Sits on the icon's corner like
 * the count on a stack of items in Minecraft, and not in the name, so the name keeps its width.
 */
export function PinStatus({ pin, online, failed }: PinStatusProps) {
    if (!failed && online === undefined) return null;
    return (
        <span
            data-slot="pin-status"
            className={cn(
                "absolute right-0 -bottom-1 origin-bottom-right transition-[opacity,scale,visibility] duration-200 motion-reduce:transition-none",
                !pin.visible && "invisible scale-50 opacity-0",
            )}
        >
            {failed ? (
                <WarningIcon role="img" aria-label="Can't update" weight="fill" className="size-4 text-amber-400 drop-shadow-[2px_2px_0_#3f2a00]" />
            ) : (
                <span
                    className="block font-minecraft-seven text-base leading-none text-[#55ff55] tabular-nums"
                    style={{ textShadow: COUNT_EDGE }}
                >
                    {online}
                    <span className="sr-only">online</span>
                </span>
            )}
        </span>
    );
}
