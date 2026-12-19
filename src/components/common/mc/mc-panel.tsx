import { cn } from "@/lib/utils.ts";

const PANEL_VARIANTS = {
    /** The light grey panel behind most game menus. */
    panel: "mc-ui-background-panel",
    /** Dark, opaque dialog. */
    dialog: "mc-ui-dialog-background-opaque",
    /** The purple-edged box behind item names. */
    tooltip: "mc-ui-purple-border",
    /** Dark rounded box used for tooltips and hints. */
    hint: "mc-ui-tooltip-default-background",
    /** The toast that slides in for advancements. */
    toast: "mc-ui-tooltip-notification-default-background",
    /** An inventory slot. */
    slot: "mc-ui-cell-image",
    darkSlot: "mc-ui-cell-image-darkgrey",
} as const;

type McPanelVariant = keyof typeof PANEL_VARIANTS;

interface McPanelProps extends React.ComponentProps<"div"> {
    variant?: McPanelVariant;
    /** Pixels per UI pixel; the game's own GUI scale. */
    scale?: number;
}

/** A nine-slice frame drawn with the game's own UI textures. */
function McPanel({ variant = "panel", scale = 2, className, style, ...props }: McPanelProps) {
    return (
        <div
            data-slot="mc-panel"
            data-variant={variant}
            className={cn(PANEL_VARIANTS[variant], className)}
            style={{ "--mc-ui-scale": `${scale}px`, ...style } as React.CSSProperties}
            {...props}
        />
    );
}

export { McPanel };
export type { McPanelVariant };
