import { useMemo } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
    BuildingsIcon,
    CheckIcon,
    CircleHalfIcon,
    ClockIcon,
    GlobeHemisphereWestIcon,
    ListIcon,
    MapTrifoldIcon,
    ProhibitIcon,
    SquaresFourIcon,
    UserIcon,
    WarningCircleIcon,
} from '@phosphor-icons/react'
import { formatDate } from 'date-fns'
import { z } from 'zod'

import type { ProjectOut } from '@/api/nexuscore/model'
import { useListProjectsV1GuildsMeProjectsGet } from '@/api/nexuscore/projects/projects.ts'
import { useInfiniteScroll } from '@/hooks/use-infinite-scroll.ts'
import { useProjectActions } from '@/components/features/projects/hooks/use-project-actions.ts'
import { DIMENSIONS } from '@/lib/dimensions.ts'
import { projectDate, sortProjects, type ProjectSort } from '@/lib/projects.ts'
import { Button } from '@/components/ui/button.tsx'
import { Skeleton } from '@/components/ui/skeleton.tsx'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx'
import { ComingSoonBanner, ComingSoonTooltip } from '@/components/admin/coming-soon.tsx'
import { DimensionIcon } from '@/components/admin/dimension.tsx'
import { EmptyState } from '@/components/admin/empty-state.tsx'
import { ClearFiltersButton, FilterBar, FilterOptionsPill, FilterSearch, SortPill } from '@/components/admin/filter-bar.tsx'
import { InfoTabs, TabLine, TabSegments, TabStacked } from '@/components/admin/info-tabs.tsx'
import { PlayerHead } from '@/components/admin/player-head.tsx'
import { playerFromUser } from '@/components/admin/player-row.tsx'
import { appliedAgo, OpenProjectLink, ProjectListRow, ProjectTile } from '@/components/features/projects/project-parts.tsx'
import { ProjectDialog } from '@/components/features/projects/project-dialog.tsx'

const SECTIONS = ['applications', 'projects', 'declined'] as const
const STATUSES = ['all', 'ongoing', 'abandoned', 'completed'] as const
type Section = (typeof SECTIONS)[number]
type StatusFilter = (typeof STATUSES)[number]

const SORT_LABEL: Record<ProjectSort, string> = { newest: 'Newest', oldest: 'Oldest', name: 'Name' }
const STATUS_FILTER_LABEL: Record<StatusFilter, string> = {
    all: 'All',
    ongoing: 'Ongoing',
    abandoned: 'Available',
    completed: 'Completed',
}
const PAGE_SIZE = 24

const projectsSearchSchema = z.object({
    tab: z.enum(SECTIONS).optional(),
    status: z.enum(STATUSES).optional(),
    q: z.string().optional(),
    owner: z.number().optional(),
    dimension: z.string().optional(),
    sort: z.enum(['newest', 'oldest', 'name']).optional(),
    view: z.enum(['grid', 'list']).optional(),
    /** The project open in the dialog. */
    project: z.number().optional(),
    /** How many projects are shown, grown by scrolling. */
    shown: z.number().optional(),
})

type ProjectsSearch = z.infer<typeof projectsSearchSchema>

export const Route = createFileRoute('/admin/projects')({
    validateSearch: (search) => projectsSearchSchema.parse(search),
    staticData: {
        pageTitle: 'Projects',
        headerActions: (
            <Button variant="outline" size="sm" asChild>
                <a href="/admin/map">
                    <MapTrifoldIcon />
                    View on map
                </a>
            </Button>
        ),
    },
    component: AdminProjectsPage,
})

function AdminProjectsPage() {
    const search = Route.useSearch()
    const navigate = useNavigate({ from: Route.fullPath })
    const { data: projects, isPending, isError, error } = useListProjectsV1GuildsMeProjectsGet()

    const setSearch = (updates: Partial<ProjectsSearch>) =>
        navigate({ search: (prev) => ({ ...prev, ...updates }), replace: true, resetScroll: false })

    const { applications, listed, counts } = useMemo(() => {
        const all = projects ?? []
        const applications = sortProjects(all.filter((project) => project.status === 'pending'), 'oldest')
        const listed = all.filter((project) => project.status !== 'pending')
        const counts = {
            all: listed.length,
            ongoing: listed.filter((project) => project.status === 'ongoing').length,
            abandoned: listed.filter((project) => project.status === 'abandoned').length,
            completed: listed.filter((project) => project.status === 'completed').length,
        }
        return { applications, listed, counts }
    }, [projects])

    const section: Section = search.tab ?? 'projects'
    const openProject = projects?.find((project) => project.project_id === search.project)

    return (
        <div className="flex flex-col gap-2 p-2 md:p-4">
            {isError ? (
                <EmptyState
                    icon={<WarningCircleIcon />}
                    title="Couldn't load projects"
                    description={error instanceof Error ? error.message : 'Something went wrong.'}
                />
            ) : (
                <InfoTabs
                    label="Project sections"
                    layout="fill"
                    value={section}
                    onValueChange={(tab) => setSearch({ tab: tab === 'projects' ? undefined : tab, shown: undefined })}
                    tabs={[
                        {
                            value: 'applications',
                            icon: <ClockIcon />,
                            label: 'Applications',
                            count: isPending ? undefined : applications.length,
                            summary: isPending ? (
                                'Loading…'
                            ) : applications.length ? (
                                <span className="text-amber-500">
                                    {applications.length === 1 ? 'Waiting on you' : `${applications.length === 2 ? 'Both' : 'All'} waiting on you`}
                                </span>
                            ) : (
                                'Nothing waiting on you'
                            ),
                            indicator: applications.length ? (
                                <TabSegments segments={applications.map((project) => ({ tone: 'amber', label: project.name }))} />
                            ) : (
                                <TabLine />
                            ),
                        },
                        {
                            value: 'projects',
                            icon: <BuildingsIcon />,
                            label: 'Projects',
                            count: isPending ? undefined : counts.all,
                            summary: isPending ? (
                                'Loading…'
                            ) : (
                                <span className="inline-flex flex-wrap items-center gap-x-2">
                                    <Dot className="bg-project-ongoing" /> {counts.ongoing} ongoing
                                    <Dot className="bg-project-available" /> {counts.abandoned} available
                                    <Dot className="bg-project-completed" /> {counts.completed} completed
                                </span>
                            ),
                            indicator: (
                                <TabStacked
                                    parts={[
                                        { value: counts.ongoing, tone: 'project-ongoing', label: `${counts.ongoing} ongoing` },
                                        { value: counts.abandoned, tone: 'project-available', label: `${counts.abandoned} available` },
                                        { value: counts.completed, tone: 'project-completed', label: `${counts.completed} completed` },
                                    ]}
                                />
                            ),
                        },
                        {
                            value: 'declined',
                            icon: <ProhibitIcon />,
                            label: 'Declined',
                            comingSoon: true,
                            indicator: <TabLine fade="left" />,
                        },
                    ]}
                >
                    {section === 'applications' && <Applications applications={applications} loading={isPending} />}
                    {section === 'projects' && (
                        <ProjectList projects={listed} counts={counts} loading={isPending} search={search} setSearch={setSearch} />
                    )}
                    {section === 'declined' && <Declined />}
                </InfoTabs>
            )}

            <ProjectDialog
                project={openProject}
                open={search.project !== undefined}
                onOpenChange={(open) => !open && setSearch({ project: undefined })}
            />
        </div>
    )
}

function Dot({ className }: { className: string }) {
    return <span aria-hidden="true" className={`size-1.5 rounded-full ${className}`} />
}

/* ---- Applications ------------------------------------------------------ */

function Applications({ applications, loading }: { applications: ProjectOut[]; loading: boolean }) {
    const actions = useProjectActions()

    if (loading) return <RowSkeletons />

    if (applications.length === 0) {
        return (
            <EmptyState
                icon={<CheckIcon />}
                title="No applications waiting"
                description="New project applications from Discord show up here."
            />
        )
    }

    return (
        <>
            <p className="px-1 pt-1 text-xs text-muted-foreground">Approving sets a project to Ongoing. Oldest first.</p>
            {applications.map((project) => (
                <ProjectListRow
                    key={project.project_id}
                    project={project}
                    when={appliedAgo(project)}
                    actions={
                        <>
                            <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                                <OpenProjectLink project={project}>Review</OpenProjectLink>
                            </Button>
                            <ComingSoonTooltip reason="Needs a Declined status in NexusCore.">
                                <Button variant="outline" size="sm" disabled>
                                    Decline
                                </Button>
                            </ComingSoonTooltip>
                            <Button size="sm" onClick={() => actions.approve(project)}>
                                <CheckIcon />
                                Approve
                            </Button>
                        </>
                    }
                />
            ))}
        </>
    )
}

/* ---- Projects ---------------------------------------------------------- */

function OwnerHead({ owner }: { owner: ProjectOut['owner'] }) {
    const player = playerFromUser(owner)
    return <PlayerHead xuid={player.xuid} name={player.name} patron={player.patron} size={24} />
}

interface ProjectListProps {
    projects: ProjectOut[]
    counts: Record<StatusFilter, number>
    loading: boolean
    search: ProjectsSearch
    setSearch: (updates: Partial<ProjectsSearch>) => void
}

function ProjectList({ projects, counts, loading, search, setSearch }: ProjectListProps) {
    const status = search.status ?? 'all'
    const sort = search.sort ?? 'newest'
    const view = search.view ?? 'grid'
    const query = search.q ?? ''

    const owners = useMemo(() => {
        const byId = new Map<number, { name: string; count: number; owner: ProjectOut['owner'] }>()
        for (const project of projects) {
            const id = project.owner.thorny_id
            const name = project.owner.whitelist ?? project.owner.gamertag ?? project.owner.username ?? `Player ${id}`
            byId.set(id, { name, count: (byId.get(id)?.count ?? 0) + 1, owner: project.owner })
        }
        return [...byId.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name))
    }, [projects])

    const filtered = useMemo(() => {
        const term = query.trim().toLowerCase()
        const matches = projects.filter((project) => {
            if (status !== 'all' && project.status !== status) return false
            if (search.owner !== undefined && project.owner.thorny_id !== search.owner) return false
            if (search.dimension && project.dimension !== search.dimension) return false
            if (!term) return true
            const owner = [project.owner.whitelist, project.owner.gamertag, project.owner.username].join(' ')
            return `${project.name} ${project.description} ${owner}`.toLowerCase().includes(term)
        })
        return sortProjects(matches, sort)
    }, [projects, status, search.owner, search.dimension, query, sort])

    const shown = Math.max(PAGE_SIZE, search.shown ?? PAGE_SIZE)
    const visible = filtered.slice(0, shown)
    const sentinelRef = useInfiniteScroll(visible.length < filtered.length, () => setSearch({ shown: shown + PAGE_SIZE }), visible.length)
    const narrowed = status !== 'all' || search.owner !== undefined || Boolean(search.dimension) || Boolean(query)

    return (
        <>
            <FilterBar
                className="px-1 pt-1"
                end={
                    <>
                        {narrowed && <ClearFiltersButton onClear={() => setSearch({ q: undefined, status: undefined, owner: undefined, dimension: undefined, shown: undefined })} />}
                        <SortPill
                            options={(Object.keys(SORT_LABEL) as ProjectSort[]).map((value) => ({ value, label: SORT_LABEL[value] }))}
                            value={sort}
                            onChange={(value) => setSearch({ sort: value === 'newest' ? undefined : value })}
                        />
                        <Tabs value={view} onValueChange={(next) => setSearch({ view: next === 'grid' ? undefined : (next as 'list') })}>
                            <TabsList aria-label="View">
                                <TabsTrigger value="grid" aria-label="Grid" className="px-2">
                                    <SquaresFourIcon />
                                </TabsTrigger>
                                <TabsTrigger value="list" aria-label="List" className="px-2">
                                    <ListIcon />
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </>
                }
            >
                <FilterSearch
                    value={query}
                    onChange={(value) => setSearch({ q: value || undefined, shown: undefined })}
                    placeholder="Search name or owner…"
                    onBackspaceEmpty={() => {
                        if (search.dimension) setSearch({ dimension: undefined, shown: undefined })
                        else if (search.owner !== undefined) setSearch({ owner: undefined, shown: undefined })
                        else if (status !== 'all') setSearch({ status: undefined, shown: undefined })
                    }}
                />
                <FilterOptionsPill
                    label="Status"
                    icon={<CircleHalfIcon />}
                    single
                    options={STATUSES.filter((value) => value !== 'all').map((value) => ({
                        value,
                        label: STATUS_FILTER_LABEL[value],
                        hint: loading ? '–' : counts[value],
                    }))}
                    selected={status === 'all' ? [] : [status]}
                    onSelectedChange={(next) => setSearch({ status: next[0], shown: undefined })}
                />
                <FilterOptionsPill
                    label="Owner"
                    icon={<UserIcon />}
                    single
                    searchable
                    contentClassName="w-64"
                    options={owners.map(([id, owner]) => ({
                        value: String(id),
                        label: owner.name,
                        icon: <OwnerHead owner={owner.owner} />,
                        hint: owner.count,
                    }))}
                    selected={search.owner === undefined ? [] : [String(search.owner)]}
                    onSelectedChange={(next) => setSearch({ owner: next[0] ? Number(next[0]) : undefined, shown: undefined })}
                />
                <FilterOptionsPill
                    label="Dimension"
                    icon={<GlobeHemisphereWestIcon />}
                    single
                    options={DIMENSIONS.map((option) => ({ value: option.value, label: option.label, icon: <DimensionIcon dimension={option.value} /> }))}
                    selected={search.dimension ? [search.dimension] : []}
                    onSelectedChange={(next) => setSearch({ dimension: next[0], shown: undefined })}
                />
            </FilterBar>

            {loading ? (
                view === 'grid' ? <TileSkeletons /> : <RowSkeletons />
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<BuildingsIcon />}
                    title={narrowed ? 'No projects match' : 'No projects yet'}
                    description={narrowed ? 'Try another name or loosen the filters.' : undefined}
                    action={
                        narrowed ? (
                            <Button variant="outline" size="sm" asChild>
                                <Link to="/admin/projects" search={{}}>
                                    Clear filters
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />
            ) : view === 'grid' ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2">
                    {visible.map((project) => (
                        <ProjectTile key={project.project_id} project={project} />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    {visible.map((project) => (
                        <ProjectListRow key={project.project_id} project={project} when={formatDate(projectDate(project), 'MMM yyyy')} />
                    ))}
                </div>
            )}

            {/* Scrolling near this shows the next batch. */}
            <div ref={sentinelRef} className="px-1 pb-1 text-xs text-muted-foreground">
                {!loading && filtered.length > 0 && `Showing ${visible.length.toLocaleString()} of ${filtered.length.toLocaleString()}`}
            </div>
        </>
    )
}

/* ---- Declined ---------------------------------------------------------- */

function Declined() {
    return (
        <>
            <ComingSoonBanner
                description="Declined applications, who declined them and why, with Reopen. NexusCore needs a Declined status first."
                request="#02-declined-status-for-projects"
            />
            <EmptyState
                icon={<ProhibitIcon />}
                title="Nothing declined yet"
                description="Once Decline works, refused applications are kept here instead of disappearing."
            />
        </>
    )
}

/* ---- Loading ----------------------------------------------------------- */

function TileSkeletons() {
    return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2">
            {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="flex flex-col gap-2 rounded-xl bg-row p-1.5">
                    <Skeleton className="aspect-video rounded-lg" />
                    <Skeleton className="mx-1.5 h-4 w-1/2" />
                    <Skeleton className="mx-1.5 h-8" />
                    <Skeleton className="mx-1.5 mb-1.5 h-6 w-2/3" />
                </div>
            ))}
        </div>
    )
}

function RowSkeletons() {
    return (
        <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-20 rounded-xl" />
            ))}
        </div>
    )
}
