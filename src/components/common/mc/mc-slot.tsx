import { cn } from "@/lib/utils.ts";

import { McItemIcon } from "./mc-item-icon.tsx";
import { McPanel } from "./mc-panel.tsx";

interface McSlotProps extends React.ComponentProps<"div"> {
    item?: string | null;
    count?: number;
    /** Slot size in CSS pixels. */
    size?: number;
    selected?: boolean;
}

/** An inventory slot with an item and its stack count, like the game draws it. */
function McSlot({ item, count, size = 48, selected = false, className, children, ...props }: McSlotProps) {
    return (
        <McPanel
            variant="slot"
            scale={size / 18}
            className={cn("relative grid place-items-center", selected && "outline-2 outline-white", className)}
            style={{ width: size, height: size }}
            {...props}
        >
            {item ? <McItemIcon item={item} size={Math.round(size * 0.66)} /> : null}
            {children}
            {count !== undefined && count > 1 ? (
                <span
                    data-slot="mc-slot-count"
                    className="absolute right-0.5 bottom-0 font-minecraft-seven text-white [text-shadow:2px_2px_0_#3f3f3f]"
                    style={{ fontSize: Math.max(10, size * 0.3) }}
                >
                    {count > 999 ? `${Math.floor(count / 1000)}k` : count}
                </span>
            ) : null}
        </McPanel>
    );
}

export { McSlot };
