import { useState } from "react";

import { cn } from "@/lib/utils.ts";

interface McButtonProps extends React.ComponentProps<"button"> {
    /** Pixels per texture pixel. */
    scale?: number;
    /** Called on press, e.g. to play the click sound. */
    onPress?: () => void;
}

const SPRITES = {
    idle: "mc-ui-button-borderless-light",
    hover: "mc-ui-button-borderless-lighthover",
    pressed: "mc-ui-button-borderless-lightpressed",
} as const;

/** The game's light button, swapping to its hover and pressed textures. */
function McButton({ scale = 3, className, style, onPress, onClick, children, ...props }: McButtonProps) {
    const [state, setState] = useState<keyof typeof SPRITES>("idle");

    return (
        <button
            data-slot="mc-button"
            type="button"
            className={cn(
                SPRITES[state],
                "font-minecraft-seven text-[#313233] select-none",
                "disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-white",
                state === "pressed" && "translate-y-px",
                className,
            )}
            style={{ "--mc-ui-scale": `${scale}px`, ...style } as React.CSSProperties}
            onPointerEnter={() => setState("hover")}
            onPointerLeave={() => setState("idle")}
            onPointerDown={() => setState("pressed")}
            onPointerUp={() => setState("hover")}
            onClick={(event) => {
                onPress?.();
                onClick?.(event);
            }}
            {...props}
        >
            {children}
        </button>
    );
}

export { McButton };
