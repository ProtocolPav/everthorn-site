import { formatDate, isToday } from "date-fns";
import { PencilSimpleIcon } from "@phosphor-icons/react";

import type { PageOut } from "@/api/nexuscore/model";
import { displayName } from "@/components/features/wiki/page-people.tsx";
import { cn } from "@/lib/utils.ts";

/** "today" or "on 29 Aug, 2026". */
export function onDay(date: string): string {
    return isToday(date) ? "today" : `on ${formatDate(date, "d MMM, y")}`;
}

/** Who changed the page last, and when. Nothing for a page that never changed. */
export function LastEdit({ article, className }: { article: PageOut; className?: string }) {
    if (article.updated_at === article.created_at) return null;
    const editor = article.content.edited_by;
    const isOwnEdit = !article.project && editor.thorny_id === article.author.thorny_id;

    return (
        <p className={cn("flex items-start gap-3 text-[13px] text-muted-foreground", className)}>
            <PencilSimpleIcon weight="duotone" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0 break-words">
                Edited {isOwnEdit ? "" : `by ${displayName(editor)} `}
                {onDay(article.updated_at)}
            </span>
        </p>
    );
}
