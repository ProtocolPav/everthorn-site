import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { toast } from "sonner";
import { ArrowsClockwiseIcon, CalendarPlusIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { DateTile, rowClasses } from "@/components/admin/item-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { DailyActionsMenu } from "@/components/features/quests/daily/daily-actions-menu.tsx";
import { DailyObjectiveText, TemplateName, formatUtc } from "@/components/features/quests/daily/daily-parts.tsx";
import { RerollDailyDialog } from "@/components/features/quests/daily/reroll-daily-dialog.tsx";
import {
    invalidateListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet,
    useGenerateDailyQuestV1GuildsMeQuestsDailyGeneratePost,
} from "@/api/nexuscore/daily-quests/daily-quests.ts";
import { invalidateListQuestsV1GuildsMeQuestsGet } from "@/api/nexuscore/quests/quests.ts";
import { getDailyTimelineWindow, placeOnTimeline, type WeekDay } from "@/lib/daily-board.ts";
import { getSubmitErrorMessage } from "@/lib/quest-orval-errors.ts";
import { cn } from "@/lib/utils.ts";
import type { DailyQuestOut } from "@/api/nexuscore/model";

const HATCH = "bg-[repeating-linear-gradient(135deg,currentColor_0_3px,transparent_3px_7px)]";

function dayLabel(date: string): string {
    return formatUtc(`${date}T00:00:00Z`, { weekday: "short", day: "numeric" });
}

function weekdayName(date: string): string {
    return formatUtc(`${date}T00:00:00Z`, { weekday: "long" });
}

function SectionLabel({ title, children }: { title: string; children?: React.ReactNode }) {
    return (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-1 text-xs">
            <h3 className="font-sans text-xs font-bold tracking-wider text-muted-foreground uppercase">{title}</h3>
            {children && <span className="text-muted-foreground">{children}</span>}
        </div>
    );
}

interface DailyTimelineProps {
    today: string;
    /** Yesterday's daily (if any) and the upcoming list. */
    dailies: DailyQuestOut[];
    issues: Map<string, WeekDay["issue"]>;
}

/**
 * Nine days as a timeline of 30-hour bars, two lanes so overlaps show, with a
 * line for now. Days with nothing generated are hatched.
 */
function DailyTimeline({ today, dailies, issues }: DailyTimelineProps) {
    const window = getDailyTimelineWindow(today);
    const byDate = new Map(dailies.map((daily) => [daily.quest_date, daily]));
    const now = placeOnTimeline(window, Date.now(), Date.now() + 1);
    const DAY_MS = 86_400_000;

    return (
        <section data-slot="daily-timeline" className="flex flex-col gap-2">
            <SectionLabel title="Timeline">
                {dayLabel(window.days[0])} – {dayLabel(window.days[window.days.length - 1])} · each daily opens at 00:00 UTC and stays open
                30 hours
            </SectionLabel>
            <div className="overflow-x-auto rounded-xl bg-row p-3">
                <div className="relative min-w-[44rem]">
                    <div className="grid" style={{ gridTemplateColumns: `repeat(${window.days.length}, minmax(0, 1fr))` }}>
                        {window.days.map((date) => (
                            <span
                                key={date}
                                className={cn(
                                    "border-l border-background/70 pb-2 pl-1.5 text-[11px] font-bold tracking-wider uppercase",
                                    date === today ? "text-foreground" : "text-muted-foreground",
                                )}
                            >
                                {dayLabel(date)}
                            </span>
                        ))}
                    </div>
                    <div className="relative h-16">
                        {window.days.map((date, index) => {
                            const start = Date.parse(`${date}T00:00:00Z`);
                            const daily = byDate.get(date);
                            const bar = daily
                                ? placeOnTimeline(window, Date.parse(daily.quest.start_time), Date.parse(daily.quest.end_time))
                                : date > today
                                  ? placeOnTimeline(window, start, start + DAY_MS)
                                  : null;
                            if (!bar) return null;
                            const issue = issues.get(date) ?? null;
                            const open = daily ? Date.parse(daily.quest.start_time) <= Date.now() && Date.now() < Date.parse(daily.quest.end_time) : false;
                            const edited = Boolean(daily?.quest.last_edited_at);
                            return (
                                <span
                                    key={date}
                                    title={daily ? `${daily.quest.title} · ${dayLabel(date)}` : `${dayLabel(date)} · not generated yet`}
                                    className={cn(
                                        "absolute flex h-6 items-center overflow-hidden rounded-md px-2 text-xs whitespace-nowrap",
                                        index % 2 === 0 ? "top-0" : "top-8",
                                        !daily && cn(HATCH, "text-amber-500/50"),
                                        daily && open && "bg-green-500/15 text-green-400 ring-1 ring-green-500/30 ring-inset",
                                        daily && !open && issue === "repeat" && "bg-amber-500/15 text-amber-400",
                                        daily && !open && issue !== "repeat" && edited && "bg-sky-500/15 text-sky-400",
                                        daily && !open && issue !== "repeat" && !edited && "bg-muted text-muted-foreground",
                                        daily && date < today && !open && "opacity-50",
                                    )}
                                    style={{ left: `${bar.left * 100}%`, width: `${bar.width * 100}%` }}
                                >
                                    {daily ? <span className="truncate">{daily.quest.title}</span> : null}
                                </span>
                            );
                        })}
                        {now && (
                            <span
                                aria-hidden="true"
                                className="absolute -top-8 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                                style={{ left: `${now.left * 100}%` }}
                            />
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

function GenerateButton({ date, variant = "outline" }: { date: string; variant?: "outline" | "default" }) {
    const queryClient = useQueryClient();
    const generate = useGenerateDailyQuestV1GuildsMeQuestsDailyGeneratePost();

    async function run() {
        try {
            const quest = await generate.mutateAsync({ params: { quest_date: date } });
            await Promise.all([
                invalidateListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet(queryClient),
                invalidateListQuestsV1GuildsMeQuestsGet(queryClient),
            ]);
            toast.success(`${weekdayName(date)} is ready: ${quest.title}`);
        } catch (error) {
            toast.error(`Couldn't generate ${weekdayName(date)}`, { description: getSubmitErrorMessage(error) });
        }
    }

    return (
        <Button size="sm" variant={variant} className="w-full" disabled={generate.isPending} onClick={run}>
            {generate.isPending ? <SpinnerGapIcon className="animate-spin" /> : <CalendarPlusIcon />}
            Generate
        </Button>
    );
}

function RerollButton({ daily }: { daily: DailyQuestOut }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button size="sm" variant="outline" className="w-full" onClick={() => setOpen(true)}>
                <ArrowsClockwiseIcon />
                Reroll
            </Button>
            <RerollDailyDialog daily={daily} open={open} onOpenChange={setOpen} />
        </>
    );
}

/** One coming day: what it is, its template, and the fix when it needs one. */
function WeekDayCard({ day, templateName }: { day: WeekDay; templateName: string | null | undefined }) {
    const heading = formatUtc(`${day.date}T00:00:00Z`, { weekday: "short", day: "numeric" });

    if (!day.daily) {
        return (
            <div
                data-slot="week-day"
                className="relative flex min-h-48 flex-col gap-2 overflow-hidden rounded-xl bg-amber-500/[0.06] p-3 ring-1 ring-amber-500/40 ring-inset"
            >
                <span className={cn("pointer-events-none absolute inset-0 text-amber-500/[0.07]", HATCH)} aria-hidden="true" />
                <span className="relative text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{heading}</span>
                <span className="relative text-sm font-bold text-amber-500">Not generated yet</span>
                <span className="relative text-xs text-muted-foreground">
                    The API rolls new days at 00:00 UTC. Generate it now if it can't wait.
                </span>
                <div className="relative mt-auto">
                    <GenerateButton date={day.date} />
                </div>
            </div>
        );
    }

    const { daily } = day;
    const [objective] = daily.quest.objectives;
    const edited = daily.quest.last_edited_at;
    return (
        <div data-slot="week-day" className="flex min-h-48 flex-col gap-2 rounded-xl bg-row p-3">
            <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold tracking-wider whitespace-nowrap text-muted-foreground uppercase">{heading}</span>
                {edited && <Tag tone="sky">Edited</Tag>}
                <span className="flex-1" />
                <DailyActionsMenu daily={daily} canReroll />
            </div>
            <span className="text-sm leading-5 font-bold">{daily.quest.title}</span>
            {objective && <DailyObjectiveText objective={objective} className="line-clamp-3 text-xs" />}
            <TemplateName name={templateName} />
            <div className="mt-auto flex flex-col gap-2">
                {edited && (
                    <span className="text-xs text-sky-400">Edited {formatUtc(edited, { day: "numeric", month: "short" })}</span>
                )}
                {day.issue === "repeat" && day.repeatOf && (
                    <>
                        <span className="rounded-lg bg-amber-500/10 px-2 py-1.5 text-xs text-amber-500">
                            Same template as {weekdayName(day.repeatOf)}
                        </span>
                        <RerollButton daily={daily} />
                    </>
                )}
            </div>
        </div>
    );
}

interface DailyWeekProps {
    week: WeekDay[];
    templateNameOf: (daily: DailyQuestOut) => string | null | undefined;
}

function DailyWeek({ week, templateNameOf }: DailyWeekProps) {
    const ready = week.filter((day) => day.daily).length;
    const fixes = week.filter((day) => day.issue).length;
    return (
        <section data-slot="daily-week" className="flex flex-col gap-2">
            <SectionLabel title={`This week · ${ready} of ${week.length} ready`}>
                {fixes > 0 && <span className="text-amber-500">{fixes} need a fix · </span>}
                edit a day to change it without touching its template
            </SectionLabel>
            <div className="grid grid-cols-2 gap-2 @3xl:grid-cols-4 @6xl:grid-cols-7">
                {week.map((day) => (
                    <WeekDayCard key={day.date} day={day} templateName={day.daily ? templateNameOf(day.daily) : null} />
                ))}
            </div>
        </section>
    );
}

/** Days generated past the coming week, so they could be edited ahead of time. */
function FurtherAhead({ dailies }: { dailies: DailyQuestOut[] }) {
    return (
        <section data-slot="further-ahead" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
                <SectionLabel title={`Further ahead · ${dailies.length}`}>
                    Days generated early so they could be edited. They keep their place when the week rolls on.
                </SectionLabel>
            </div>
            {dailies.length === 0 ? (
                <p className="rounded-xl bg-row px-3 py-4 text-center text-xs text-muted-foreground">Nothing generated past the coming week.</p>
            ) : (
                <div className="flex flex-col gap-1.5">
                    {dailies.map((daily) => {
                        const [objective] = daily.quest.objectives;
                        const start = new Date(`${daily.quest_date}T00:00:00Z`);
                        return (
                            <div key={daily.quest_date} className={cn(rowClasses(false), "flex items-center gap-3 px-3 py-2")}>
                                <DateTile date={start} top="weekday" utc />
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate text-sm font-bold">{daily.quest.title}</span>
                                        {daily.quest.last_edited_at && <Tag tone="sky">Edited</Tag>}
                                    </span>
                                    {objective && <DailyObjectiveText objective={objective} className="truncate text-xs" />}
                                </div>
                                {daily.quest.last_edited_at && (
                                    <span className="text-xs text-muted-foreground max-md:hidden">
                                        Edited {formatUtc(daily.quest.last_edited_at, { day: "numeric", month: "short" })}
                                    </span>
                                )}
                                <span className="w-14 text-right text-xs tabular-nums text-muted-foreground">
                                    in {formatDistanceToNowStrict(start, { unit: "day" }).replace(" days", "d").replace(" day", "d")}
                                </span>
                                <DailyActionsMenu daily={daily} canReroll />
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export { DailyTimeline, DailyWeek, FurtherAhead, SectionLabel, GenerateButton };
