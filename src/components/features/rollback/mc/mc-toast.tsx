import { cn } from "@/lib/utils.ts";

import { McPanel } from "./mc-panel.tsx";

interface McToastProps extends React.ComponentProps<"div"> {
    icon?: React.ReactNode;
    /** Small line above the title, e.g. "Advancement Made!" */
    heading?: string;
    title: string;
    headingClassName?: string;
}

/** An advancement-style toast: icon on the left, a heading and a title. */
function McToast({ icon, heading, title, className, headingClassName, ...props }: McToastProps) {
    return (
        <McPanel variant="toast" scale={2} className={cn("flex items-center gap-3 px-2 py-1.5", className)} {...props}>
            {icon ? <div data-slot="mc-toast-icon" className="shrink-0">{icon}</div> : null}
            <div data-slot="mc-toast-text" className="min-w-0 font-minecraft-seven leading-tight">
                {heading ? <div className={cn("text-[13px] text-[#FFFF55]", headingClassName)}>{heading}</div> : null}
                <div className="truncate text-[14px] text-white">{title}</div>
            </div>
        </McPanel>
    );
}

export { McToast };
