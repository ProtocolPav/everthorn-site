import { toast } from "sonner";

/** Longer texts, such as a quest's JSON, don't fit in a toast. */
const MAX_SHOWN = 200;

/**
 * Copies a text and says whether it worked. When the browser refuses, or has no clipboard because the page isn't on
 * https, it shows the text in a toast so it can still be copied by hand.
 */
export async function copyText(text: string, label: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        toast.error(`Couldn't copy ${label}`, { description: text.length <= MAX_SHOWN ? text : undefined });
        return false;
    }
}
