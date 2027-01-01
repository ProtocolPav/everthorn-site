import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react";

export function CommandBar({
                               connected,
                               onSend,
                           }: {
    connected: boolean;
    /** Resolves to false when the command wasn't sent, which leaves it in the box to try again. */
    onSend: (command: string) => Promise<boolean>;
}) {
    const inputRef = useRef<HTMLInputElement>(null);

    const [sending, setSending] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const command = inputRef.current?.value;
        if (!command?.trim() || sending) return;

        setSending(true);
        const sent = await onSend(command);
        setSending(false);
        // Leaves alone whatever was typed in the meantime
        if (sent && inputRef.current?.value === command) inputRef.current.value = "";
    }

    return (
        <form onSubmit={handleSubmit} className="flex items-center gap-2" autoComplete="off">
            <Input
                ref={inputRef}
                aria-label="Command"
                placeholder={connected ? "Type a command..." : "Not connected..."}
                className="flex-1 border-0 bg-row font-mono shadow-none placeholder:font-sans dark:bg-row"
                disabled={!connected}
                autoComplete="off"
            />
            <Button type="submit" disabled={!connected || sending}>
                <PaperPlaneTiltIcon weight="fill" />
                Send
            </Button>
        </form>
    );
}
