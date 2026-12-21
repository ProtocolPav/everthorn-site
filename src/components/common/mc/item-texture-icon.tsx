import { CubeIcon } from "@phosphor-icons/react";
import { formatNamespacedId } from "@/config/minecraft-options.ts";
import { getItemTexture } from "@/lib/item-textures.ts";
import { cn } from "@/lib/utils.ts";

interface ItemTextureIconProps extends Omit<React.ComponentProps<"img">, "src"> {
    /** Block or item id, e.g. "minecraft:deepslate". */
    item: string | null | undefined;
    size?: number;
}

/**
 * A block or item icon from the minecraft-textures package, the same source
 * the quest editor uses. When the package has no texture for the id, a muted
 * cube stands in.
 */
function ItemTextureIcon({ item, size = 16, className, alt, style, ...props }: ItemTextureIconProps) {
    const src = getItemTexture(item ? (item.includes(":") ? item : `minecraft:${item}`) : null);
    if (!src) {
        return (
            <CubeIcon
                data-slot="item-texture-icon"
                aria-hidden="true"
                size={size}
                className={cn("shrink-0 text-muted-foreground", className)}
            />
        );
    }
    return (
        <img
            data-slot="item-texture-icon"
            src={src}
            alt={alt ?? (item ? formatNamespacedId(item) : "")}
            width={size}
            height={size}
            // The CSS reset sets img height to auto; keep icons square even when the texture isn't.
            style={{ width: size, height: size, ...style }}
            draggable={false}
            className={cn("inline-block shrink-0 object-contain [image-rendering:pixelated]", className)}
            {...props}
        />
    );
}

export { ItemTextureIcon };
