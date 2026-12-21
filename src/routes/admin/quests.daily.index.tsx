import { useMemo } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ClockCounterClockwiseIcon, StackIcon, SunHorizonIcon, SunIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/admin/empty-state.tsx'
import { InfoTabs, TabLine, TabSegments, TabStacked, type TabSegment } from '@/components/admin/info-tabs.tsx'
import type { Tone } from '@/components/admin/tone.ts'
import { DailyLiveCard } from '@/components/features/quests/daily/daily-live-card.tsx'
import { DailyTimeline, DailyWeek, FurtherAhead, GenerateButton, SectionLabel } from '@/components/features/quests/daily/daily-schedule.tsx'
import { DailyPast } from '@/components/features/quests/daily/daily-past.tsx'
import { DailyTemplates } from '@/components/features/quests/daily/daily-templates.tsx'
import { GenerateDayDialog } from '@/components/features/quests/daily/generate-day-dialog.tsx'
import {
    useGetDailyQuestV1GuildsMeQuestsDailyGet,
    useListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet,
    useListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet,
} from '@/api/nexuscore/daily-quests/daily-quests.ts'
import { useAllQuests } from '@/components/features/quests/hooks/use-all-quests.ts'
import { useNow } from '@/hooks/use-now.ts'
import { DAILY_QUEST_TYPE } from '@/components/features/quests/config/constants.ts'
import { addUtcDays, toUtcDateString } from '@/components/features/quests/daily/lib/daily-quests.ts'
import { getFurtherAhead, getWeekDays, isDailyOpen } from '@/components/features/quests/daily/lib/daily-board.ts'
import type { DailyQuestOut, DailyTemplateOut } from '@/api/nexuscore/model'

const dailySearchSchema = z.object({
    // .catch() so stale or hand-edited URLs fall back to the default tab.
    tab: z.enum(['past', 'now', 'templates']).optional().catch(undefined),
    /** The open tab's search (Past and Templates). */
    q: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/admin/quests/daily/')({
    validateSearch: (search) => dailySearchSchema.parse(search),
    staticData: {
        pageTitle: 'Daily quests',
        headerActions: <GenerateDayDialog />,
    },
    component: DailyQuestsPage,
})

const PAST_PARAMS = { quest_types: [DAILY_QUEST_TYPE] }

/**
 * Yesterday's daily while it is still open. Dailies run 30 hours, so it
 * overlaps today's for the first hours of the UTC day.
 */
function useYesterdayDaily(today: string): DailyQuestOut | null {
    const yesterday = addUtcDays(today, -1)
    const { data: quest } = useGetDailyQuestV1GuildsMeQuestsDailyGet(
        { quest_date: yesterday },
        { query: { retry: false, staleTime: 60_000 } },
    )
    // The single-day endpoint doesn't say which template it came from.
    return quest ? { quest_date: yesterday, template_id: null, quest } : null
}

function PageSkeleton() {
    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl" />
                ))}
            </div>
            <Skeleton className="h-96 w-full rounded-xl" />
        </div>
    )
}

function DailyQuestsPage() {
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const setQuery = (q: string) => navigate({ search: (prev) => ({ ...prev, q: q || undefined }), replace: true })
    // Ticks every minute so countdowns move, a daily that closes drops off and the day rolls over at 00:00 UTC.
    const now = useNow(60_000)
    const today = toUtcDateString(new Date(now))

    const upcomingQuery = useListUpcomingDailyQuestsV1GuildsMeQuestsDailyUpcomingGet()
    const { data: templates } = useListDailyTemplatesV1GuildsMeQuestsDailyTemplatesGet()
    const yesterday = useYesterdayDaily(today)
    const { data: allDailies } = useAllQuests(PAST_PARAMS)

    const upcoming = useMemo(() => upcomingQuery.data ?? [], [upcomingQuery.data])
    const templateNames = useMemo(
        () => (templates ? new Map(templates.map((template) => [template.template_id, template.name])) : undefined),
        [templates],
    )
    const templateNameOf = (daily: DailyQuestOut) =>
        daily.template_id === null ? null : templateNames?.get(daily.template_id) ?? (templateNames ? null : undefined)

    const todays = upcoming.find((daily) => daily.quest_date === today) ?? null
    const live = [yesterday, todays].filter((daily): daily is DailyQuestOut => daily !== null && isDailyOpen(daily, new Date(now)))
    // Until templates load, don't check for repeats (the same as having one template on).
    const enabledTemplates = templates ? templates.filter((template) => template.enabled ?? true).length : 1
    const week = useMemo(() => getWeekDays(today, upcoming, enabledTemplates), [today, upcoming, enabledTemplates])
    const further = useMemo(() => getFurtherAhead(today, upcoming), [today, upcoming])
    const issues = useMemo(() => new Map(week.map((day) => [day.date, day.issue])), [week])
    const fixes = week.filter((day) => day.issue).length
    const ready = week.filter((day) => day.daily).length

    const past = useMemo(
        () => (allDailies ?? []).filter((quest) => new Date(quest.end_time).getTime() <= now),
        [allDailies, now],
    )

    const tab = search.tab ?? 'now'

    if (upcomingQuery.isError) {
        return (
            <div className="flex h-[60vh] items-center justify-center p-6">
                <Alert variant="destructive" className="max-w-md bg-destructive/5">
                    <WarningCircleIcon />
                    <AlertTitle>Couldn't load daily quests</AlertTitle>
                    <AlertDescription>
                        <p>{upcomingQuery.error instanceof Error ? upcomingQuery.error.message : 'Something went wrong.'}</p>
                        <Button size="sm" variant="outline" className="mt-2" onClick={() => upcomingQuery.refetch()}>
                            Try again
                        </Button>
                    </AlertDescription>
                </Alert>
            </div>
        )
    }

    if (upcomingQuery.isLoading) return <PageSkeleton />

    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            <InfoTabs
                label="Daily quest sections"
                layout="fill"
                value={tab}
                onValueChange={(next) =>
                    navigate({ search: (prev) => ({ ...prev, tab: next === 'now' ? undefined : next, q: undefined }), replace: true })
                }
                tabs={[
                    {
                        value: 'past',
                        icon: <ClockCounterClockwiseIcon />,
                        label: 'Past',
                        count: past.length,
                        summary: <PastSummary past={past} />,
                        indicator: <TabLine fade="left" />,
                    },
                    {
                        value: 'now',
                        icon: <SunHorizonIcon />,
                        label: 'Now and next',
                        count: live.length + ready + further.length,
                        summary: (
                            <span className="inline-flex flex-wrap items-center gap-x-2">
                                <span className="size-1.5 rounded-full bg-green-500" aria-hidden="true" /> {live.length} live
                                <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden="true" /> {ready + further.length} ahead
                                {fixes > 0 && <span className="text-amber-500">· {fixes} need a fix</span>}
                            </span>
                        ),
                        indicator: <NowAndNextLine live={live} week={week} further={further} />,
                    },
                    {
                        value: 'templates',
                        icon: <StackIcon />,
                        label: 'Templates',
                        count: templates?.length,
                        summary: <TemplatesSummary templates={templates} />,
                        indicator: <TemplatesLine templates={templates ?? []} />,
                    },
                ]}
            >
                {tab === 'now' && (
                    <div className="@container flex flex-col gap-5 pt-1">
                        <section data-slot="daily-live" className="flex flex-col gap-2">
                            <SectionLabel title={`Live · ${live.length}`} />
                            {live.length === 0 ? (
                                <EmptyState
                                    icon={<SunIcon />}
                                    title="No daily is open"
                                    description="Today's hasn't been generated yet. The API rolls it at 00:00 UTC, or generate it now."
                                    action={<GenerateButton date={today} variant="default" />}
                                />
                            ) : (
                                <div className="grid grid-cols-1 gap-2 @4xl:grid-cols-2">
                                    {live.map((daily) => (
                                        <DailyLiveCard
                                            key={daily.quest.quest_id}
                                            daily={daily}
                                            templateName={templateNameOf(daily)}
                                            canReroll={daily.quest_date === today}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                        <DailyTimeline today={today} dailies={[yesterday, ...upcoming].filter((daily): daily is DailyQuestOut => daily !== null)} issues={issues} />
                        <DailyWeek week={week} templateNameOf={templateNameOf} />
                        <FurtherAhead dailies={further} />
                    </div>
                )}
                {tab === 'past' && <DailyPast quests={past} query={search.q ?? ''} onQueryChange={setQuery} />}
                {tab === 'templates' && <DailyTemplates templates={templates ?? []} query={search.q ?? ''} onQueryChange={setQuery} />}
            </InfoTabs>
        </div>
    )
}

function PastSummary({ past }: { past: { start_time: string }[] }) {
    const monthAgo = Date.now() - 30 * 86_400_000
    const recent = past.filter((quest) => new Date(quest.start_time).getTime() >= monthAgo).length
    return <span>{recent} in the last 30 days</span>
}

function TemplatesSummary({ templates }: { templates: DailyTemplateOut[] | undefined }) {
    if (!templates) return <span>Loading…</span>
    const off = templates.filter((template) => !(template.enabled ?? true)).length
    return <span>{templates.length - off} on{off > 0 ? ` · ${off} off` : ''} · bars show how often each comes up</span>
}

const TEMPLATE_TONES: Tone[] = ['sky', 'violet', 'pink', 'yellow', 'green', 'amber']

/** The mix of enabled templates by weight: how the pool rolls. */
function TemplatesLine({ templates }: { templates: DailyTemplateOut[] }) {
    const enabled = templates.filter((template) => template.enabled ?? true)
    if (enabled.length === 0) return <TabLine />
    return (
        <TabStacked
            parts={enabled.map((template, index) => ({
                value: template.weight ?? 1,
                tone: TEMPLATE_TONES[index % TEMPLATE_TONES.length],
                label: template.name,
            }))}
        />
    )
}

/** One segment per day: open dailies, then the coming week, then days made early. Tick after the live ones. */
function NowAndNextLine({ live, week, further }: { live: DailyQuestOut[]; week: ReturnType<typeof getWeekDays>; further: DailyQuestOut[] }) {
    const segments: TabSegment[] = [
        ...live.map((daily) => ({ tone: 'green' as Tone, label: `${daily.quest.title}: open` })),
        ...week.map((day): TabSegment => {
            if (day.issue === 'missing') return { tone: 'amber', hatched: true, label: `${day.date}: not generated` }
            if (day.issue === 'repeat') return { tone: 'amber', label: `${day.date}: same template as the day before` }
            if (day.daily?.quest.last_edited_at) return { tone: 'sky', label: `${day.date}: edited` }
            return { tone: 'grey', label: `${day.date}: ${day.daily?.quest.title ?? ''}` }
        }),
        ...further.map((daily) => ({ tone: 'grey' as Tone, label: `${daily.quest_date}: made early` })),
    ]
    return <TabSegments segments={segments} marker={live.length} />
}
