import { formatDistanceToNow } from "date-fns";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";

import type { PageWriting } from "@/components/features/wiki/hooks/use-page-writing.ts";
import { Button } from "@/components/ui/button.tsx";

interface Notice {
    text: string;
    actions: { label: string; onClick: () => void }[];
}

function currentNotice(writing: PageWriting, lastEditor: string | undefined): Notice | null {
    const time = writing.noticeTime ? formatDistanceToNow(writing.noticeTime, { addSuffix: true }) : "";

    if (writing.isOvertaken) {
        return {
            text: `${lastEditor ?? "Someone"} saved this page while you were writing. If you save now, your version replaces theirs.`,
            actions: [{ label: "See theirs", onClick: () => window.open(window.location.pathname, "_blank", "noopener") }],
        };
    }
    if (writing.notice === "restored") {
        return {
            text: `Your unsaved writing from ${time} is back.`,
            actions: [
                { label: "Start over", onClick: writing.startOver },
                { label: "Got it", onClick: writing.dismissNotice },
            ],
        };
    }
    if (writing.notice === "outdated") {
        return {
            text: writing.isNew ? `You have unsaved writing for another page from ${time}.` : `You have unsaved writing from ${time}, but the page has changed since.`,
            actions: [
                { label: "Use my writing", onClick: writing.bringBack },
                { label: "Throw it away", onClick: writing.dismissNotice },
            ],
        };
    }
    return null;
}

/** Tells the writer about unsaved writing that came back, or a page that changed under their hands. */
export function WritingNotice({ writing, lastEditor }: { writing: PageWriting; lastEditor?: string }) {
    const notice = currentNotice(writing, lastEditor);
    if (!notice) return null;

    return (
        <div role="status" className="relative z-20 border-b bg-row px-4 py-2 md:px-8">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <ClockCounterClockwiseIcon className="size-4 shrink-0 text-muted-foreground max-sm:hidden" />
                <p className="flex-1 basis-64">{notice.text}</p>
                <div className="flex gap-1 max-sm:-ml-3">
                    {notice.actions.map(({ label, onClick }) => (
                        <Button key={label} variant="ghost" size="sm" className="font-normal max-lg:h-10" onClick={onClick}>
                            {label}
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
}
