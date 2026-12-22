import { cn } from "@/lib/utils.ts";

/** Text over the town, in the shape of an item tooltip: near-black, with a lilac line just inside the edge. */
function TooltipPanel({ className, children, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="tooltip-panel"
            className={cn(
                "relative bg-[#120a20]/95 p-6 text-white shadow-[0_0_0_3px_#120a20,0_18px_50px_rgba(8,4,20,0.45)] md:p-8 short:p-4",
                "before:pointer-events-none before:absolute before:inset-0 before:border-[3px] before:[border-image:linear-gradient(#b99bff,#5b3fae)_1]",
                className,
            )}
            {...props}
        >
            {children}
        </div>
    );
}

export { TooltipPanel };
