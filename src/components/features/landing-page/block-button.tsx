import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils.ts";

const blockButtonVariants = cva(
    [
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border-2 border-[#140e22] font-minecraft-seven whitespace-nowrap select-none",
        "transition-[filter,transform,box-shadow] duration-100 hover:brightness-108 active:translate-y-[3px]",
        "outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black",
    ],
    {
        variants: {
            tone: {
                /** The one thing we'd like people to do: the whole gradient. */
                pastel: "bg-[linear-gradient(100deg,#ecd4ff,#ffd9c4_18%,#fff9d4_34%,#d4ffd4_50%,#d4f4ff_66%,#d4dcff_82%,#ffd4eb)] text-[#2a1b42] shadow-[inset_0_3px_0_rgba(255,255,255,0.75),inset_0_-5px_0_rgba(70,40,110,0.32)] active:shadow-[inset_0_3px_0_rgba(255,255,255,0.75),inset_0_-2px_0_rgba(70,40,110,0.32)]",
                stone: "bg-[#4a4658] text-white shadow-[inset_0_3px_0_rgba(255,255,255,0.2),inset_0_-5px_0_rgba(0,0,0,0.36)] active:shadow-[inset_0_3px_0_rgba(255,255,255,0.2),inset_0_-2px_0_rgba(0,0,0,0.36)]",
            },
            size: {
                default: "h-13 px-6 pb-1 text-[17px] short:h-11 short:px-4 short:text-[15px]",
                lg: "h-15 px-8 pb-1 text-[20px] short:h-11 short:px-5 short:text-[16px]",
            },
        },
        defaultVariants: { tone: "stone", size: "default" },
    },
);

interface BlockButtonProps extends React.ComponentProps<"button">, VariantProps<typeof blockButtonVariants> {
    asChild?: boolean;
}

/** A button with the bevel of a block: it sinks when it is pressed. For the landing page only. */
function BlockButton({ className, tone, size, asChild = false, ...props }: BlockButtonProps) {
    const Comp = asChild ? Slot.Root : "button";
    return <Comp data-slot="block-button" className={cn(blockButtonVariants({ tone, size }), className)} {...props} />;
}

export { BlockButton };
