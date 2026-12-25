import { cn } from "@/lib/utils.ts";
import { SheetContent, SheetTitle } from "@/components/ui/sheet.tsx";

/** What a toolbar button opens on a phone or tablet: from the bottom, where the thumb is. */
export function WikiBottomSheet({ title, className, children, ...props }: React.ComponentProps<typeof SheetContent> & { title: string }) {
    return (
        <SheetContent
            side="bottom"
            aria-describedby={undefined}
            className={cn(
                "max-h-[85dvh] gap-0 rounded-t-2xl data-[state=closed]:duration-200 data-[state=open]:duration-300 motion-reduce:animate-none!",
                className,
            )}
            {...props}
        >
            <SheetTitle className="px-5 pt-3.5 pb-4 font-almendra text-2xl leading-none font-normal [word-spacing:0.1em]">{title}</SheetTitle>
            {children}
        </SheetContent>
    );
}
