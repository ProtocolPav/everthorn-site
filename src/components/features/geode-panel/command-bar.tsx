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
        <form
            onSubmit={handleSubmit}
            className="flex flex-wrap items-center border-t p-2 gap-2 bg-background/50 backdrop-blur-sm"
            autoComplete="off"
        >
            <Input
                ref={inputRef}
                placeholder={connected ? "Type a command..." : "Not connected..."}
                className="w-auto min-w-0 flex-1 rounded-lg bg-muted px-3 py-2 text-sm border-none focus-visible:ring-2 focus-visible:ring-ring"
                disabled={!connected}
                autoComplete="off"
            />
            <Button
                type="submit"
                variant="default"
                size="sm"
                aria-label="Send command"
                disabled={!connected || sending}
            >
                <PaperPlaneTiltIcon weight="fill" size={18} />
            </Button>
            <div className="ml-auto flex items-center gap-1 select-none">
                <svg width="22" height="9" aria-hidden>
                    <rect x="2" y="2" width="3" height="5" rx="1.5" fill={connected ? "#4ade80" : "#e5e7eb"}>
                        <animate attributeName="height" values={connected ? "5;9;5" : "5;5;5"} dur="1.5s" repeatCount="indefinite" />
                        <animate attributeName="y" values={connected ? "2;0;2" : "2;2;2"} dur="1.5s" repeatCount="indefinite" />
                    </rect>
                    <rect x="8" y="2" width="3" height="5" rx="1.5" fill={connected ? "#4ade80" : "#e5e7eb"}>
                        <animate attributeName="height" values={connected ? "5;2;5" : "5;5;5"} dur="1.5s" repeatCount="indefinite" />
                        <animate attributeName="y" values={connected ? "2;6;2" : "2;2;2"} dur="1.5s" repeatCount="indefinite" />
                    </rect>
                    <rect x="14" y="2" width="3" height="5" rx="1.5" fill={connected ? "#4ade80" : "#e5e7eb"}>
                        <animate attributeName="height" values={connected ? "5;8;5" : "5;5;5"} dur="1.5s" repeatCount="indefinite" />
                        <animate attributeName="y" values={connected ? "2;1;2" : "2;2;2"} dur="1.5s" repeatCount="indefinite" />
                    </rect>
                </svg>
            </div>
            <p className="w-full px-1 text-xs text-muted-foreground">Commands are logged with your account.</p>
        </form>
    );
}