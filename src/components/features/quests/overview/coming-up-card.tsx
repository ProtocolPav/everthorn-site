import { useMemo } from "react";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import { addDays, differenceInCalendarDays, formatDate } from "date-fns";

import { useListQuestsV1GuildsMeQuestsGet } from "@/api/nexuscore/quests/quests.ts";
import { events } from "@/config/events.ts";
import { REGULAR_QUEST_LIST_PARAMS } from "@/components/features/quests/config/constants.ts";
import { getRotationQuests } from "@/components/features/quests/lib/quest-board.ts";
import { getQuestLifecycle } from "@/components/features/quests/lib/quest-lifecycle.ts";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { DateTile, ItemRow } from "@/components/admin/item-row.tsx";
import { questTypeTone, toneText } from "@/components/admin/tone.ts";

const WINDOW_DAYS = 14;
const MAX_ROWS = 4;

const TYPE_LABEL: Record<string, string> = { story: "Story quest", weekly: "Weekly quest", side: "Side quest", minor: "Minor quest" };

interface Upcoming {
    key: string;
    date: Date;
    title: string;
    kind: string;
    kindClass: string;
    detail: string;
}

function relativeDay(date: Date, now: Date) {
    const days = differenceInCalendarDays(date, now);
    if (days <= 0) return "today";
    if (days === 1) return "tomorrow";
    return `in ${days} days`;
}

/**
 * Events, event milestones and quest launches in the next two weeks. Events
 * come from config/events.ts until NexusCore has them (nexuscore#194).
 */
export function ComingUpCard({ className }: { className?: string }) {
    const { data: quests } = useListQuestsV1GuildsMeQuestsGet(REGULAR_QUEST_LIST_PARAMS);

    const items = useMemo(() => {
        const now = new Date();
        const end = addDays(now, WINDOW_DAYS);
        const inWindow = (date: Date) => date > now && date <= end;
        const list: Upcoming[] = [];

        for (const event of events) {
            if (event.hidden) continue;
            if (inWindow(event.startTime)) {
                list.push({
                    key: `event-${event.slug}`,
                    date: event.startTime,
                    title: event.title,
                    kind: "Event",
                    kindClass: toneText.pink,
                    detail: `starts ${formatDate(event.startTime, "HH:mm")} UTC`,
                });
            }
            for (const step of event.schedule?.steps ?? []) {
                if (!inWindow(step.opens)) continue;
                list.push({
                    key: `step-${event.slug}-${step.title}`,
                    date: step.opens,
                    title: step.title,
                    kind: event.title,
                    kindClass: toneText.pink,
                    detail: step.dateOnly ? "" : `${formatDate(step.opens, "HH:mm")} UTC`,
                });
            }
        }

        for (const quest of getRotationQuests(quests ?? [])) {
            const start = new Date(quest.start_time);
            if (getQuestLifecycle(quest) !== "scheduled" || !inWindow(start)) continue;
            list.push({
                key: `quest-${quest.quest_id}`,
                date: start,
                title: quest.title,
                kind: TYPE_LABEL[quest.quest_type] ?? "Quest",
                kindClass: toneText[questTypeTone(quest.quest_type)],
                detail: `goes live ${formatDate(start, "HH:mm")}`,
            });
        }

        return list.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, MAX_ROWS);
    }, [quests]);

    const now = new Date();

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Coming Up" description={`Next ${WINDOW_DAYS} days`} />
            {items.length === 0 ? (
                <EmptyState icon={<CalendarBlankIcon />} title="Nothing planned" description="No events or quest launches in the next two weeks." />
            ) : (
                items.map((item) => (
                    <ItemRow
                        key={item.key}
                        leading={<DateTile date={item.date} />}
                        title={item.title}
                        meta={
                            <>
                                <span className={item.kindClass}>{item.kind}</span>
                                {item.detail && ` · ${item.detail}`}
                            </>
                        }
                        value={relativeDay(item.date, now)}
                        valueMeta={formatDate(item.date, "EEE")}
                    />
                ))
            )}
        </AdminCard>
    );
}
