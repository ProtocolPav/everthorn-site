import type React from "react";
import type { Icon } from "@phosphor-icons/react";

import { ComingSoonTooltip } from "@/components/admin/coming-soon.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

const BUTTON =
    "rounded-lg bg-white/8 font-minecraft-seven text-xs text-white touch-manipulation hover:bg-white/15 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/70 dark:hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-black dark:aria-pressed:hover:bg-white";

interface EditorButtonProps extends React.ComponentProps<typeof Button> {
    /** Why it can't be used yet. */
    comingSoon?: string;
}

/** A panel in the look of the map's control bar. */
export function EditorPanel({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="map-editor-panel"
            className={cn("flex gap-1 rounded-xl border border-white/20 bg-background/60 p-1 shadow-sm backdrop-blur-sm", className)}
            {...props}
        />
    );
}

/** A button in the look of the map's control bar. */
export function EditorButton({ comingSoon, className, ...props }: EditorButtonProps) {
    const button = <Button type="button" variant="ghost" disabled={!!comingSoon} className={cn(BUTTON, className)} {...props} />;
    if (!comingSoon) return button;
    return (
        <ComingSoonTooltip reason={comingSoon} className="rounded-lg">
            {button}
        </ComingSoonTooltip>
    );
}

interface ChoiceButtonProps {
    icon: Icon;
    label: string;
    /** Leave it out for a button that doesn't stay pressed. */
    pressed?: boolean;
    comingSoon?: string;
    onClick: () => void;
}

export function ChoiceButton({ icon: ChoiceIcon, label, pressed, comingSoon, onClick }: ChoiceButtonProps) {
    return (
        <EditorButton aria-pressed={pressed} comingSoon={comingSoon} onClick={onClick} className="h-9 min-w-0 gap-1.5 px-2 has-[>svg]:px-2">
            <ChoiceIcon weight="bold" className="size-3.5" />
            <span className="truncate">{label}</span>
        </EditorButton>
    );
}
