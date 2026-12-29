import { WikiBottomSheet } from "@/components/features/wiki/bottom-sheet.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { Sheet, SheetTrigger } from "@/components/ui/sheet.tsx";
import { useMediaQuery } from "@/hooks/use-media-query.ts";
import { cn } from "@/lib/utils.ts";

interface EditorPanelProps {
    title: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The button that opens it. */
    trigger: React.ReactElement;
    className?: string;
    /** Stays in sight below what scrolls. */
    footer?: React.ReactNode;
    children: React.ReactNode;
}

/** Starts on the panel itself. Its first field would open the keyboard on a phone, and look like the thing to do on a desktop. */
function focusPanel(event: Event) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).focus();
}

/** What a button in the page editor opens: under it on a desktop, from the bottom on smaller screens. */
export function EditorPanel({ title, open, onOpenChange, trigger, className, footer, children }: EditorPanelProps) {
    const isWide = useMediaQuery("(min-width: 64rem)");

    if (isWide) {
        return (
            <Popover open={open} onOpenChange={onOpenChange}>
                <PopoverTrigger asChild>{trigger}</PopoverTrigger>
                <PopoverContent
                    align="end"
                    sideOffset={10}
                    collisionPadding={16}
                    aria-label={title}
                    onOpenAutoFocus={focusPanel}
                    className={cn(
                        "flex max-h-(--radix-popover-content-available-height) w-104 flex-col rounded-xl p-0 motion-reduce:animate-none!",
                        className,
                    )}
                >
                    <h2 className="px-5 pt-5 pb-4 font-almendra text-2xl leading-none font-normal [word-spacing:0.1em]">{title}</h2>
                    <div className="space-y-6 overflow-y-auto px-5 pb-5">{children}</div>
                    {footer && <div className="border-t px-5 py-4">{footer}</div>}
                </PopoverContent>
            </Popover>
        );
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <WikiBottomSheet title={title} onOpenAutoFocus={focusPanel}>
                <div className={cn("space-y-6 overflow-y-auto px-5 pt-0.5", footer ? "pb-5" : "pb-[max(1.25rem,env(safe-area-inset-bottom))]")}>
                    {children}
                </div>
                {footer && <div className="border-t px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
            </WikiBottomSheet>
        </Sheet>
    );
}

/** A part of a panel under its own small heading. */
export function PanelPart({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2.5">
            <h3 className="font-almendra text-lg leading-none font-normal [word-spacing:0.1em]">{title}</h3>
            {children}
        </section>
    );
}
