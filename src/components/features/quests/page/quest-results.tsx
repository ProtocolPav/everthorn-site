import { formatDate } from "date-fns";
import { formatShortDuration as formatDuration } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { objectiveShortLabel } from "@/components/features/quests/lib/quest-progress-edit.ts";
import type { QuestOut, QuestStatisticsOut } from "@/api/nexuscore/model";

/** A stop that loses at least this share of the step before it is drawn in red. */
const BIG_DROP = 0.25;

function Card({ title, aside, className, children }: { title: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
    return (
        <section data-slot="quest-results-card" className={cn("flex min-w-0 flex-col gap-2.5 rounded-xl bg-row p-4", className)}>
            <div className="flex flex-wrap items-baseline justify-between gap-2.5">
                <h2 className="text-sm font-bold">{title}</h2>
                {aside}
            </div>
            {children}
        </section>
    );
}

function Legend({ items }: { items: { label: string; className: string }[] }) {
    return (
        <span className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {items.map((item) => (
                <span key={item.label} className="flex items-center gap-1.5">
                    <span className={cn("size-2.5 rounded-sm", item.className)} aria-hidden="true" />
                    {item.label}
                </span>
            ))}
        </span>
    );
}

/** Accepted, started, then each objective: how many players got that far, and how many each step lost. */
function WherePlayersStop({ stats, quest }: { stats: QuestStatisticsOut; quest: QuestOut }) {
    const objectives = [...stats.objectives].sort((a, b) => a.order_index - b.order_index);
    const questObjectives = new Map(quest.objectives.map((objective) => [objective.objective_id, objective]));
    const steps = [
        { label: "Accepted", title: undefined as string | undefined, value: stats.total_accepts },
        { label: "Started", title: undefined as string | undefined, value: stats.total_started },
        ...objectives.map((objective, index) => {
            const questObjective = questObjectives.get(objective.objective_id);
            return {
                label: `${index + 1}. ${questObjective ? objectiveShortLabel(questObjective) : objective.description}`,
                // The full objective text stays available on hover.
                title: objective.description,
                value: objective.players_completed,
            };
        }),
    ];

    return (
        <Card title="Where players stop" aside={<span className="text-xs text-muted-foreground">Of {stats.total_accepts.toLocaleString()} accepts</span>}>
            <ol className="flex flex-col">
                {steps.map((step, index) => {
                    const previous = index > 0 ? steps[index - 1].value : step.value;
                    const drop = previous > 0 ? (previous - step.value) / previous : 0;
                    const big = index > 0 && drop >= BIG_DROP;
                    const last = index === steps.length - 1;
                    return (
                        // On phones the bar gets its own line, under the label and number, so it has room to show the drop.
                        <li
                            key={step.label}
                            className="grid min-h-7 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_5.5rem] sm:gap-3 sm:py-0"
                        >
                            <span className="truncate text-[13px]" title={step.title}>{step.label}</span>
                            <span className="h-2.5 overflow-hidden rounded bg-background max-sm:col-span-2 max-sm:row-start-2">
                                <span
                                    className={cn("block h-full rounded", big ? "bg-red-500" : last ? "bg-green-500" : "bg-sky-500")}
                                    style={{ width: `${stats.total_accepts > 0 ? (step.value / stats.total_accepts) * 100 : 0}%` }}
                                />
                            </span>
                            <span className="text-right text-[13px] tabular-nums">
                                <strong className="font-bold">{step.value.toLocaleString()}</strong>{" "}
                                {index > 0 && drop > 0 && (
                                    <span className={cn("text-xs", big ? "text-red-500" : "text-muted-foreground")}>
                                        −{Math.round(drop * 100)}%
                                    </span>
                                )}
                            </span>
                        </li>
                    );
                })}
            </ol>
        </Card>
    );
}

/** Accepted and finished per day, as pairs of bars. */
function PerDay({ stats }: { stats: QuestStatisticsOut }) {
    const days = [...stats.daily_activity].sort((a, b) => a.date.localeCompare(b.date));
    const max = Math.max(1, ...days.map((day) => Math.max(day.accepts, day.completions)));
    const slot = days.length > 0 ? 320 / days.length : 320;
    const width = Math.max(1, Math.min(slot * 0.36, 9));

    return (
        <Card
            title="Per day"
            className="flex-[2_1_24rem]"
            aside={<Legend items={[{ label: "Accepted", className: "bg-sky-500" }, { label: "Finished", className: "bg-green-500" }]} />}
        >
            <svg role="img" aria-label="Accepted and finished per day" viewBox="0 0 320 120" preserveAspectRatio="none" className="h-40 w-full">
                <line x1="0" y1="120" x2="320" y2="120" className="stroke-border" vectorEffect="non-scaling-stroke" />
                {days.map((day, index) => {
                    const x = index * slot + (slot - width * 2 - 1) / 2;
                    const accepted = (day.accepts / max) * 118;
                    const finished = (day.completions / max) * 118;
                    return (
                        <g key={day.date}>
                            <title>{`${formatDate(new Date(day.date), "MMM d")}: ${day.accepts} accepted, ${day.completions} finished`}</title>
                            <rect x={x} y={120 - accepted} width={width} height={accepted} rx={1} className="fill-sky-500" />
                            <rect x={x + width + 1} y={120 - finished} width={width} height={finished} rx={1} className="fill-green-500" />
                        </g>
                    );
                })}
            </svg>
            {days.length > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatDate(new Date(days[0].date), "MMM d")}</span>
                    <span>{formatDate(new Date(days[days.length - 1].date), "MMM d")}</span>
                </div>
            )}
        </Card>
    );
}

/** The span of buckets around the busiest one that holds at least 60% of finishes. */
function typicalRange(buckets: QuestStatisticsOut["completion_time_histogram"]): [number, number] | null {
    const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
    if (total === 0) return null;
    let low = buckets.findIndex((bucket) => bucket.count === Math.max(...buckets.map((b) => b.count)));
    let high = low;
    let covered = buckets[low].count;
    while (covered / total < 0.6 && (low > 0 || high < buckets.length - 1)) {
        const left = low > 0 ? buckets[low - 1].count : -1;
        const right = high < buckets.length - 1 ? buckets[high + 1].count : -1;
        if (right >= left) covered += buckets[++high].count;
        else covered += buckets[--low].count;
    }
    return [buckets[low].bucket_start_seconds, buckets[high].bucket_end_seconds];
}

/** How long finishing took, with the median's bucket in yellow, like the Median time chip. */
function TimeToFinish({ stats }: { stats: QuestStatisticsOut }) {
    const buckets = [...stats.completion_time_histogram].sort((a, b) => a.bucket_start_seconds - b.bucket_start_seconds);
    const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
    const median = stats.median_completion_time_seconds;
    const range = typicalRange(buckets);
    const slot = buckets.length > 0 ? 200 / buckets.length : 200;

    return (
        <Card title="Time to finish" className="flex-[1_1_15rem]">
            {median == null || buckets.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nobody has finished yet.</p>
            ) : (
                <>
                    <p className="text-[13px] text-muted-foreground">
                        Median <strong className="font-bold text-foreground">{formatDuration(median)}</strong>
                        {range && <>, most between {formatDuration(range[0])} and {formatDuration(range[1])}</>}.
                    </p>
                    <svg role="img" aria-label="How long players took to finish" viewBox="0 0 200 70" preserveAspectRatio="none" className="mt-auto h-28 w-full">
                        {buckets.map((bucket, index) => {
                            const height = (bucket.count / max) * 68;
                            const holdsMedian = median >= bucket.bucket_start_seconds && median < bucket.bucket_end_seconds;
                            return (
                                <rect
                                    key={bucket.bucket_start_seconds}
                                    x={index * slot + 1.5}
                                    y={70 - height}
                                    width={Math.max(1, slot - 3)}
                                    height={height}
                                    rx={1.5}
                                    className={holdsMedian ? "fill-yellow-500" : "fill-sky-500"}
                                >
                                    <title>{`${formatDuration(bucket.bucket_start_seconds)} to ${formatDuration(bucket.bucket_end_seconds)}: ${bucket.count}`}</title>
                                </rect>
                            );
                        })}
                    </svg>
                    <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{stats.fastest_completion_seconds != null ? formatDuration(stats.fastest_completion_seconds) : ""}</span>
                        <span>{stats.slowest_completion_seconds != null ? formatDuration(stats.slowest_completion_seconds) : ""}</span>
                    </div>
                </>
            )}
        </Card>
    );
}

/** The quest's results: where players stop, activity per day and how long finishing takes. */
function QuestResults({ stats, quest }: { stats: QuestStatisticsOut; quest: QuestOut }) {
    if (stats.total_accepts === 0) {
        return (
            <p className="rounded-xl bg-row px-5 py-10 text-center text-sm text-muted-foreground">
                Results appear once players accept this quest.
            </p>
        );
    }

    return (
        <div data-slot="quest-results" className="flex flex-col gap-2">
            <WherePlayersStop stats={stats} quest={quest} />
            <div className="flex flex-wrap gap-2">
                <PerDay stats={stats} />
                <TimeToFinish stats={stats} />
            </div>
        </div>
    );
}

export { QuestResults };
