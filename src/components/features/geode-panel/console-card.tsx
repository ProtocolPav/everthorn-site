import { useEffect, useRef, useState, useCallback } from "react";
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import { ArrowDownIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import Convert from "ansi-to-html";

import { Button } from "@/components/ui/button.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { adminToast } from "@/components/admin/toast.tsx";
import { CommandBar } from "@/components/features/geode-panel/command-bar.tsx";
import { useLogStream } from "@/components/features/geode-panel/hooks/use-log-stream.ts";

const converter = new Convert({
    escapeXML: true,
    newline: true,
    colors: {
        0:  "#4b5263",  // black → visible dark gray
        1:  "#e06c75",  // red → soft rose
        2:  "#98c379",  // green → sage green
        3:  "#e5c07b",  // yellow → warm amber
        4:  "#61afef",  // blue → sky blue
        5:  "#c678dd",  // magenta → soft violet
        6:  "#56b6c2",  // cyan → muted teal
        7:  "#abb2bf",  // white → light gray
        8:  "#636d83",  // bright black → medium gray
        9:  "#ef6b74",  // bright red
        10: "#b5e890",  // bright green
        11: "#f0d08a",  // bright yellow
        12: "#7ec4f7",  // bright blue
        13: "#d896f0",  // bright magenta
        14: "#7ec8d3",  // bright cyan
        15: "#d7dae0",  // bright white
    },
});

/** Sends a command and says so when it didn't go through. Returns whether it left the box, so it isn't sent twice. */
async function sendCommand(command: string): Promise<boolean> {
    let result: { status?: string; error?: string } | null;
    try {
        const response = await fetch(`/api/geode/controls/command`, {
            method: "POST",
            body: JSON.stringify({ command }),
            headers: { "Content-Type": "application/json" },
        });
        result = await response.json().catch(() => null);
    } catch {
        result = null;
    }

    if (result?.status === "sent") return true;

    const uncertain = !result || result.status === "unknown";
    adminToast({
        title: uncertain ? "The command may not have run" : "Command not sent",
        description: result?.error ?? "The website didn't answer. Check the console before you send it again.",
        icon: <WarningCircleIcon />,
        tone: uncertain ? "amber" : "red",
        duration: 8000,
    });
    return uncertain;
}

/** The server's console, live, with a box to send it commands. It follows the newest line until you scroll up. */
export function ConsoleCard({ className }: { className?: string }) {
    const { lines, connected, clear } = useLogStream();
    const scrollRef = useRef<HTMLDivElement>(null);
    const [following, setFollowing] = useState(true);
    const followingRef = useRef(true);

    useEffect(() => {
        followingRef.current = following;
    }, [following]);

    useEffect(() => {
        if (following && scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [lines, following]);

    const handleScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 8;
        if (atBottom !== followingRef.current) {
            setFollowing(atBottom);
        }
    }, []);

    function jumpToBottom() {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
        setFollowing(true);
    }

    return (
        <AdminCard data-slot="console-card" className={className}>
            <AdminCardHeader
                title={
                    <>
                        Console
                        <Tag tone={connected ? "green" : "grey"} dot>{connected ? "Live" : "Not connected"}</Tag>
                    </>
                }
                description="Commands are logged with your account"
                action={
                    <Button variant="ghost" size="icon-sm" aria-label="Clear the console" onClick={clear}>
                        <TrashIcon />
                    </Button>
                }
            />

            <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-row">
                <ScrollAreaPrimitive.Root className="relative h-full">
                    <ScrollAreaPrimitive.Viewport
                        ref={scrollRef}
                        onScroll={handleScroll}
                        className="h-full font-mono text-xs leading-5 px-3 py-2 [&_b]:font-bold [&_i]:italic [&_u]:underline focus-visible:ring-ring/50 size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1"
                    >
                        {lines.length === 0 ? (
                            <span className="text-muted-foreground italic">Waiting for output…</span>
                        ) : (
                            lines.map((line, i) => (
                                <div
                                    key={i}
                                    className="whitespace-pre-wrap select-text hover:bg-muted/80"
                                    onClick={(e) => {
                                        const range = document.createRange();
                                        range.selectNodeContents(e.target as Node);
                                        const selection = window.getSelection()!;
                                        selection.removeAllRanges();
                                        selection.addRange(range);
                                    }}
                                    dangerouslySetInnerHTML={{ __html: converter.toHtml(line) }}
                                />
                            ))
                        )}
                    </ScrollAreaPrimitive.Viewport>
                    <ScrollAreaPrimitive.ScrollAreaScrollbar
                        orientation="vertical"
                        className="flex touch-none p-px transition-colors select-none h-full w-2.5 border-l border-l-transparent"
                    >
                        <ScrollAreaPrimitive.ScrollAreaThumb className="bg-border relative flex-1 rounded-full" />
                    </ScrollAreaPrimitive.ScrollAreaScrollbar>
                    <ScrollAreaPrimitive.Corner />
                </ScrollAreaPrimitive.Root>

                {!following && (
                    <button
                        onClick={jumpToBottom}
                        className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/50 backdrop-blur-xs text-muted-foreground text-xs font-medium hover:bg-muted transition"
                    >
                        <ArrowDownIcon size={12} weight="bold" />
                        Jump to bottom
                    </button>
                )}
            </div>

            <CommandBar connected={connected} onSend={sendCommand} />
        </AdminCard>
    );
}
