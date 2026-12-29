import { cn } from "@/lib/utils.ts";

/**
 * A textarea without a box that is always as tall as its text, for writing in
 * place. The hidden copy of the text sets the height, which works in browsers
 * without `field-sizing` too. Text styles go on `className`. The 8px at the
 * sides are inside the textarea, because it cuts off letters that lean out, like
 * the B and T of Almendra.
 */
export function GrowingTextarea({ className, value, placeholder, ...props }: Omit<React.ComponentProps<"textarea">, "value"> & { value: string }) {
    return (
        <div data-slot="growing-textarea" className={cn("grid", className)}>
            <div aria-hidden className="invisible col-start-1 row-start-1 px-2 break-words whitespace-pre-wrap">
                {value || placeholder}{" "}
            </div>
            <textarea
                rows={1}
                value={value}
                placeholder={placeholder}
                className="col-start-1 row-start-1 block w-full resize-none overflow-hidden bg-transparent px-2 outline-none [letter-spacing:inherit] [word-spacing:inherit] placeholder:text-muted-foreground/60"
                {...props}
            />
        </div>
    );
}
