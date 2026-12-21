import { javaMobId, mcIcon, mcMobFace } from "@/components/features/rollback/lib/mc-assets.ts";
import { cn } from "@/lib/utils.ts";

interface McItemIconProps extends Omit<React.ComponentProps<"img">, "src"> {
    /** Block or item id, with or without the minecraft: namespace. */
    item: string | null | undefined;
    size?: number;
}

/** Turns "minecraft:deepslate_diamond_ore" into "Deepslate Diamond Ore". */
function mcName(id: string | null | undefined): string {
    if (!id) return "Nothing";
    // Bedrock-only mob ids read better by their in-game name: zombie_pigman is a Zombified Piglin.
    return javaMobId(id)
        .replace(/^minecraft:/, "")
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function Placeholder({ size, className }: { size: number; className?: string }) {
    return (
        <span
            data-slot="mc-item-icon"
            aria-hidden
            className={cn("inline-block rounded-[2px] bg-black/20", className)}
            style={{ width: size, height: size }}
        />
    );
}

/** A block or item icon, or a quiet placeholder when there's no texture. */
function McItemIcon({ item, size = 32, className, alt, style, ...props }: McItemIconProps) {
    const src = mcIcon(item);
    if (!src) return <Placeholder size={size} className={className} />;
    return (
        <img
            data-slot="mc-item-icon"
            src={src}
            alt={alt ?? mcName(item)}
            width={size}
            height={size}
            // The CSS reset sets img height to auto; keep icons square even when the texture isn't.
            style={{ width: size, height: size, ...style }}
            draggable={false}
            className={cn("inline-block object-contain [image-rendering:pixelated]", className)}
            {...props}
        />
    );
}

interface McMobFaceProps extends Omit<React.ComponentProps<"img">, "src"> {
    /** Mob id, e.g. "minecraft:zombie". */
    mob: string | null | undefined;
    size?: number;
}

/** A mob's face, or its spawn egg when the face can't be cropped. */
function McMobFace({ mob, size = 32, className, alt, style, ...props }: McMobFaceProps) {
    const src = mcMobFace(mob);
    if (!src) return <Placeholder size={size} className={className} />;
    return (
        <img
            data-slot="mc-mob-face"
            src={src}
            alt={alt ?? mcName(mob)}
            width={size}
            height={size}
            // The CSS reset sets img height to auto; keep icons square even when the texture isn't.
            style={{ width: size, height: size, ...style }}
            draggable={false}
            className={cn("inline-block object-contain [image-rendering:pixelated]", className)}
            {...props}
        />
    );
}

export { McItemIcon, McMobFace, mcName };
