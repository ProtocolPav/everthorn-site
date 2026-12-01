import { cn } from "@/lib/utils";

/** Deep, muted colours that keep white initials readable in light and dark mode. */
const COLOURS = ["#4C6FA8", "#A07A2A", "#7A5BA8", "#2E8A68", "#A0603A", "#3F7F99", "#A8495A", "#6A6A6A"];

const sizes = {
    sm: "size-[34px] rounded-[9px] text-sm",
    default: "size-9 rounded-[9px] text-sm",
    lg: "size-11 rounded-xl text-lg",
} as const;

/** A coloured square with the player's initial; the colour stays the same for a given name. */
export function PlayerAvatar({
    name,
    className,
    size = "sm",
}: {
    name: string;
    className?: string;
    size?: keyof typeof sizes;
}) {
    const colour = COLOURS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLOURS.length];

    return (
        <span
            data-slot="player-avatar"
            aria-hidden="true"
            className={cn("grid shrink-0 place-items-center font-black text-white", sizes[size], className)}
            style={{ backgroundColor: colour }}
        >
            {name.charAt(0).toUpperCase()}
        </span>
    );
}
