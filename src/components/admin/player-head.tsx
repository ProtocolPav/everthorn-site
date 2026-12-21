import { cn } from "@/lib/utils.ts";
import { DEFAULT_PLAYER_HEAD, playerHeadUrl } from "@/lib/player-head.ts";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";

type PlayerHeadSize = 20 | 24 | 32 | 40 | 56 | 72;

const sizes: Record<PlayerHeadSize, { head: string; dot: string; ring: string }> = {
    20: { head: "size-5 rounded-[4px]", dot: "size-2 ring-[1.5px]", ring: "outline-[1.5px] outline-offset-[1.5px]" },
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
 * The one way to picture a player: their Minecraft head, on a shadcn Avatar,
 * with Steve while it loads or when there is none. Online players get a green
 * dot; patrons get the &c red ring, drawn outside the head so it never changes
 * the layout.
 *
 * The dot's outline matches the surface behind it: set `--surface` on the
 * parent (rows do this) or it falls back to the card grey.
 */
function PlayerHead({ xuid, name, size = 40, online = false, patron = false, className, ...props }: PlayerHeadProps) {
    const s = sizes[size];
    const pixelated = "object-cover [image-rendering:pixelated]";

    return (
        <span data-slot="player-head" className={cn("relative inline-flex shrink-0", className)} {...props}>
            <Avatar className={cn("bg-muted", s.head, patron && cn("outline-solid outline-patron", s.ring))}>
                {xuid && <AvatarImage src={playerHeadUrl(xuid)} alt={`${name}'s head`} className={pixelated} />}
                <AvatarFallback delayMs={xuid ? 600 : 0} className="rounded-none bg-muted">
                    <img src={DEFAULT_PLAYER_HEAD} alt={`${name}'s head`} className={cn("size-full", pixelated)} />
                </AvatarFallback>
            </Avatar>
            {online && (
                <AvatarBadge
                    data-slot="player-head-online"
                    aria-label="Online"
                    className={cn("-right-0.5 -bottom-0.5 bg-green-500 ring-[color:var(--surface,var(--card))]", s.dot)}
                />
            )}
        </span>
    );
}

export { PlayerHead };
export type { PlayerHeadProps, PlayerHeadSize };
