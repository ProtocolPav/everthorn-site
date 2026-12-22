import { cn } from "@/lib/utils";

/** A hidden pin: a pale grey ghost, so it still reads on dark forest. */
export const HIDDEN_PIN = "scale-85 opacity-70 brightness-200 grayscale";

/** The label the map draws next to a pin. */
export function PinNamePlate({ className, ...props }: React.ComponentProps<"span">) {
    return (
        <span
            data-slot="pin-name-plate"
            className={cn(
                "truncate rounded-sm bg-background/70 px-1.5 py-1 font-minecraft-seven text-xs leading-none text-white shadow-[0_1px_3px_rgba(0,0,0,0.4)]",
                className,
            )}
            {...props}
        />
    );
}
