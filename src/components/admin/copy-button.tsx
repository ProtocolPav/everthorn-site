import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { copyText } from "@/lib/clipboard.ts";
import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";

interface CopyButtonProps extends Omit<React.ComponentProps<typeof Button>, "value" | "onClick"> {
    /** The text that goes on the clipboard. */
    value: string;
    /** What is copied, e.g. "ThornyID". Used for the label and the toast. */
    label: string;
    /** What it shows instead of the copy icon, e.g. a link for an address. */
    icon?: React.ReactNode;
}

/** A small ghost icon button that copies a value, ticks, and says so in a toast. */
function CopyButton({ value, label, icon, className, ...props }: CopyButtonProps) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1500);
        return () => clearTimeout(timer);
    }, [copied]);

    async function copy(event: React.MouseEvent) {
        // Copy buttons sit inside clickable cards and rows.
        event.stopPropagation();
        event.preventDefault();
        if (!(await copyText(value, label))) return;
        setCopied(true);
        toast.success(`${label} copied`, { description: value });
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Copy ${label}`}
            className={cn("size-6 text-muted-foreground hover:text-foreground", className)}
            onClick={copy}
            {...props}
        >
            {copied ? <CheckIcon className="size-3.5" /> : (icon ?? <CopyIcon className="size-3.5" />)}
        </Button>
    );
}

export { CopyButton };
export type { CopyButtonProps };
