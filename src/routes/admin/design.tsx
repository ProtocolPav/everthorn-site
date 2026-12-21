import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
    ArrowRightIcon,
    BuildingsIcon,
    CheckIcon,
    ClockIcon,
    CrosshairIcon,
    CubeIcon,
    DiamondIcon,
    HammerIcon,
    HardDrivesIcon,
    HeartBreakIcon,
    InfinityIcon,
    MagnifyingGlassIcon,
    ProhibitIcon,
    StarIcon,
    TrashIcon,
    UserPlusIcon,
    UsersIcon,
} from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { FilterMenu } from "@/components/common/filter-menu.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { RangeTabs } from "@/components/admin/range-tabs.tsx";
import { ConfirmDialog } from "@/components/common/confirm-dialog.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { ComingSoonBanner, ComingSoonTag, ComingSoonTooltip } from "@/components/admin/coming-soon.tsx";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { DimensionName } from "@/components/admin/dimension.tsx";
import { NugIcon } from "@/components/common/mc/nug-icon.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { FeedRow, LiveToggle, SessionDivider } from "@/components/admin/feed-row.tsx";
import {
    InfoTabs,
    TabBar,
    TabLine,
    TabSegments,
    TabSpark,
    TabStacked,
} from "@/components/admin/info-tabs.tsx";
import {
    AddFilterButton,
    ClearFiltersButton,
    FilterBar,
    FilterOptionsPill,
    FilterPill,
    FilterSearch,
    FilterThisButton,
} from "@/components/admin/filter-bar.tsx";
import { DateTile, IconTile, ItemRow } from "@/components/admin/item-row.tsx";
import { PlayerHead, type PlayerHeadSize } from "@/components/admin/player-head.tsx";
import { PlayerName, PlayerRow, type AdminPlayer } from "@/components/admin/player-row.tsx";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { ProblemNote } from "@/components/admin/problem-note.tsx";
import { StatChip } from "@/components/admin/stat-chip.tsx";
import { RoleTag, Tag } from "@/components/admin/tag.tsx";
import { adminToast } from "@/components/admin/toast.tsx";
import { toneProgress } from "@/components/admin/tone.ts";
import { SplitBar } from "@/components/admin/split-bar.tsx";

export const Route = createFileRoute("/admin/design")({
    staticData: {
        pageTitle: "Design",
    },
    component: DesignPage,
});

/* Sample data only. Every name and number on this page is made up. */
const kaelith: AdminPlayer = { name: "Kaelith", gamertag: "Kaelith", patron: true };
const lunaVex: AdminPlayer = { name: "LunaVex", gamertag: "LunaVex" };
const mossgrave: AdminPlayer = { name: "Mossgrave", gamertag: "Mossgrave" };
const pixelbirch: AdminPlayer = { name: "pixelbirch", gamertag: "pixelbirch", patron: true };
const tamsin: AdminPlayer = { name: "Tamsin", gamertag: null };

const HEAD_SIZES: PlayerHeadSize[] = [24, 32, 40, 56, 72];
const TREND = [4, 6, 5, 7, 9, 8, 11, 10, 13, 12, 15, 17];

/**
 * The admin design language, built from the real components in
 * src/components/admin/. Check new parts here before a screen uses them.
 * See docs/design/admin.md for the rules.
 */
function DesignPage() {
    return (
        <div className="flex flex-col gap-2 p-6">
            <div className="mb-2">
                <h1 className="text-xl font-bold">Design</h1>
                <p className="text-sm text-muted-foreground">
                    The building blocks every admin screen is made from. Sample data only.
                </p>
            </div>

            <PlayersSection />
            <DataSection />
            <ControlsSection />
            <FilterBarSection />
            <InfoTabsSection />
            <StatesSection />
            <LiveSection />
        </div>
    );
}

function Label({ children }: { children: React.ReactNode }) {
    return <p className="px-1 pt-1 text-[10px] font-bold tracking-[0.1em] text-muted-foreground uppercase">{children}</p>;
}

function PlayersSection() {
    return (
        <AdminCard>
            <AdminCardHeader title="Players" description="One Minecraft head everywhere. Online rows are lighter; patrons get the ring only." />
            <div className="grid gap-2 md:grid-cols-2">
                {([
                    ["Default", false, false],
                    ["Online", true, false],
                    ["Patron", false, true],
                    ["Patron and online", true, true],
                ] as const).map(([label, online, patron]) => (
                    <div key={label} className="flex flex-col items-center gap-3 rounded-xl bg-row p-4 [--surface:var(--row)]">
                        <div className="flex items-end gap-4">
                            {HEAD_SIZES.map((size) => (
                                <PlayerHead key={size} name="Sample" size={size} online={online} patron={patron} />
                            ))}
                        </div>
                        <span className="text-xs text-muted-foreground">{label}</span>
                    </div>
                ))}
            </div>

            <Label>Player row</Label>
            <div className="grid gap-2 md:grid-cols-2">
                <PlayerRow player={lunaVex} online value="2h 14m" meta="Playing now" />
                <PlayerRow player={mossgrave} value="3h 40m" meta="Yesterday" />
                <PlayerRow player={kaelith} online value="1h 02m" meta="Playing now" />
                <PlayerRow player={pixelbirch} value="5h 18m" meta="2 days ago" />
            </div>

            <Label>In tables and mentions</Label>
            <div className="flex flex-wrap items-center gap-6 rounded-xl bg-row px-3 py-3 [--surface:var(--row)]">
                <PlayerName player={kaelith} online />
                <PlayerName player={lunaVex} size={32} withGamertag />
                <PlayerName player={tamsin} size={32} withGamertag />
                <RoleTag role="Owner" />
                <RoleTag role="Community Manager" />
                <RoleTag role="Member" />
            </div>
        </AdminCard>
    );
}

function DataSection() {
    const [range, setRange] = useState("7d");

    return (
        <AdminCard>
            <AdminCardHeader title="Data and rows" description="Stat chips, card headers, tags and the rows that sit inside cards." />
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <StatChip tone="sky" label="Players" value="412" subtext="Members" icon={<UsersIcon />} />
                <StatChip tone="yellow" label="Playtime" value="48h" subtext="This week" icon={<ClockIcon />} />
                <StatChip tone="green" label="Completed" value="61" subtext="Projects" icon={<BuildingsIcon />} />
                <StatChip tone="violet" label="Level" value="34" subtext="1,280 XP to 35" icon={<StarIcon />} />
                <StatChip tone="amber" label="Waiting on you" value="2" subtext="Applications" icon={<BuildingsIcon />} />
                <StatChip tone="pink" label="Server" value="Online" subtext="Uptime 12d" icon={<HardDrivesIcon />} />
                <StatChip tone="patron" label="Patrons" value="37" subtext="Supporting" icon={<StarIcon />} />
                <StatChip tone="violet" label="New" value="9" subtext="This month" icon={<UserPlusIcon />} graph={TREND} />
            </div>

            <Label>Card header</Label>
            <div className="grid gap-2 lg:grid-cols-3">
                <div className="rounded-xl bg-row p-2">
                    <AdminCardHeader
                        title="Daily Playtime"
                        description="Last 7 days"
                        action={
                            <RangeTabs
                                label="Range"
                                value={range}
                                onValueChange={setRange}
                                options={[
                                    { value: "7d", label: "7D" },
                                    { value: "14d", label: "14D" },
                                    { value: "30d", label: "30D", comingSoon: true },
                                ]}
                            />
                        }
                    />
                </div>
                <div className="rounded-xl bg-row p-2">
                    <AdminCardHeader
                        title="Recent Players"
                        description="Who played in the last 24 hours"
                        action={
                            <Button variant="ghost" size="sm">
                                View all <ArrowRightIcon />
                            </Button>
                        }
                    />
                </div>
                <div className="rounded-xl bg-row p-2">
                    <AdminCardHeader title="Monthly Playtime" description="Last 12 months" trend={12.4} />
                </div>
            </div>

            <Label>Tags</Label>
            <div className="flex flex-wrap gap-1.5 px-1">
                <Tag tone="project-ongoing">Ongoing</Tag>
                <Tag tone="project-completed">Completed</Tag>
                <Tag tone="project-available">Available</Tag>
                <Tag tone="amber">Pending</Tag>
                <Tag>Declined</Tag>
                <span className="w-4" />
                <Tag tone="violet">Story</Tag>
                <Tag tone="yellow">Weekly</Tag>
                <Tag>Minor</Tag>
                <Tag tone="sky">Side</Tag>
                <Tag tone="pink">Daily</Tag>
                <span className="w-4" />
                <Tag tone="green" dot>Online</Tag>
                <Tag tone="amber">Waiting on you</Tag>
                <Tag tone="red">Failed</Tag>
            </div>

            <Label>Split bar</Label>
            <div className="flex max-w-64 flex-col gap-1.5 rounded-xl bg-row p-3">
                <span className="flex justify-between text-xs tabular-nums">
                    <span>30 <span className="text-muted-foreground">accepted</span></span>
                    <span className="text-muted-foreground"><span className="text-foreground">40%</span> done</span>
                </span>
                <SplitBar
                    label="30 accepted"
                    parts={[
                        { value: 12, tone: "green", label: "Finished" },
                        { value: 9, tone: "sky", label: "Playing" },
                        { value: 5, tone: "grey", label: "Not started" },
                        { value: 4, tone: "red", label: "Failed or dropped" },
                    ]}
                />
            </div>

            <Label>Item rows</Label>
            <div className="grid gap-2 lg:grid-cols-3">
                <div className="flex flex-col gap-2">
                    <ItemRow
                        leading={<IconTile tone="violet"><DiamondIcon /></IconTile>}
                        title="The Sunken Archive"
                        badge={<Tag tone="violet">Story</Tag>}
                        value={<>12 <span className="text-muted-foreground">/ 31</span></>}
                        valueMeta="ends in 2d"
                    >
                        <Progress
                            value={39}
                            aria-label="12 of 31 finished"
                            className={cn("mt-1.5 h-1 max-w-64 bg-track", toneProgress.violet)}
                        />
                    </ItemRow>
                    <ItemRow
                        leading={<IconTile tone="yellow"><DiamondIcon /></IconTile>}
                        title="Deep Miner"
                        badge={<Tag tone="yellow">Weekly</Tag>}
                        value={<>22 <span className="text-muted-foreground">/ 40</span></>}
                        valueMeta="resets Mon"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <ItemRow
                        leading={<DateTile date="2026-12-24" />}
                        title="Winter Market"
                        meta={<><span className="text-pink-500">Event</span> · Spawn plaza</>}
                        value="in 4 days"
                        valueMeta="Thu"
                    />
                    <ItemRow
                        live
                        leading={<DateTile date="2027-01-02" />}
                        title="The Frozen Peaks"
                        meta={<><span className="text-violet-400">Story</span> · Quest launch</>}
                        value="in 13 days"
                        valueMeta="Sat"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <ItemRow
                        leading={<PlayerHead name="Kaelith" patron />}
                        title="Ravenshold Keep"
                        meta="Kaelith · applied 2 days ago"
                        value={<Tag tone="amber">Pending</Tag>}
                    />
                    <ItemRow
                        leading={<PlayerHead name="pixelbirch" patron />}
                        title="Glasshouse Gardens"
                        meta="pixelbirch · completed Dec 12"
                        value={<Tag tone="green">Completed</Tag>}
                    />
                </div>
            </div>
        </AdminCard>
    );
}

function ControlsSection() {
    const [filter, setFilter] = useState("all");
    const [role, setRole] = useState("all");
    const [sort, setSort] = useState("newest");

    return (
        <AdminCard>
            <AdminCardHeader title="Controls" description="Buttons, pill tabs for filters and ranges, and problems with their fix." />
            <div className="grid gap-4 px-1 lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <Label>Buttons</Label>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm"><CheckIcon /> Approve</Button>
                        <Button size="sm" variant="outline">Decline</Button>
                        <Button size="sm" variant="ghost">Cancel</Button>
                        <Button size="sm" variant="destructive">Force kill</Button>
                    </div>
                    <Label>Search and filters on screens not moved to the filter bar yet</Label>
                    <div className="flex flex-wrap items-center gap-2">
                        <InputGroup className="h-8 max-w-72">
                            <InputGroupAddon>
                                <MagnifyingGlassIcon />
                            </InputGroupAddon>
                            <InputGroupInput type="search" placeholder="Search players…" aria-label="Search players" />
                        </InputGroup>
                        <FilterMenu
                            label="Role"
                            value={role}
                            onChange={setRole}
                            options={[
                                { value: "all", label: "All" },
                                { value: "cm", label: "Community Manager" },
                                { value: "member", label: "Member" },
                            ]}
                        />
                        <FilterMenu
                            label="Sort"
                            value={sort}
                            onChange={setSort}
                            options={[
                                { value: "newest", label: "Newest" },
                                { value: "level", label: "Level" },
                            ]}
                        />
                    </div>
                </div>
                <div className="flex flex-col gap-2">
                    <Label>Pill tabs (shadcn Tabs) with counts</Label>
                    <Tabs value={filter} onValueChange={setFilter}>
                        <TabsList aria-label="Players">
                            <TabsTrigger value="all">All <span className="text-muted-foreground tabular-nums">412</span></TabsTrigger>
                            <TabsTrigger value="online">Online <span className="text-muted-foreground tabular-nums">4</span></TabsTrigger>
                            <TabsTrigger value="patrons">Patrons <span className="text-muted-foreground tabular-nums">37</span></TabsTrigger>
                        </TabsList>
                    </Tabs>
                    <Label>Problems and fixes</Label>
                    <div className="flex flex-col gap-1.5">
                        <ProblemNote tone="red" problem="Ends in 2 days, nobody has finished" fix="Extend 7 days" />
                        <ProblemNote problem="No rewards set" fix="Add rewards" />
                        <ProblemNote problem="No description · shows blank on the public map" />
                    </div>
                    <Label>Copy, pick a player, not ready yet</Label>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-row py-0.5 pr-0.5 pl-2 font-mono text-xs">
                            1204, 64, -332
                            <CopyButton value="1204 64 -332" label="Coordinates" />
                        </span>
                        <PlayerPicker onSelect={(user) => adminToast({ title: `Picked ${user.whitelist ?? user.username}` })}>
                            <Button size="sm" variant="outline">Change owner</Button>
                        </PlayerPicker>
                        <ComingSoonTooltip reason="Needs a Declined status in NexusCore.">
                            <Button size="sm" variant="outline" disabled>Decline</Button>
                        </ComingSoonTooltip>
                    </div>
                    <Label>Nugs</Label>
                    <div className="flex items-center gap-4 text-sm tabular-nums">
                        <span className="inline-flex items-center gap-1.5"><NugIcon className="h-3.5" />1,240</span>
                        <span className="inline-flex items-center gap-1.5 text-base font-bold"><NugIcon className="h-5" />550</span>
                    </div>
                    <Label>Dimensions, with the map's blocks</Label>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                        <DimensionName dimension="minecraft:overworld" />
                        <DimensionName dimension="minecraft:nether" />
                        <DimensionName dimension="minecraft:the_end" />
                    </div>
                </div>
            </div>
        </AdminCard>
    );
}

function InfoTabsSection() {
    const [board, setBoard] = useState<"past" | "now" | "long">("now");
    const [projects, setProjects] = useState<"applications" | "projects" | "declined">("projects");

    return (
        <AdminCard>
            <AdminCardHeader
                title="Info tabs"
                description="Tabs that say what is inside, for the 2–4 stages of a page. Pill tabs stay for filters inside a tab."
            />
            <Label>Quest board · fill</Label>
            <div className="rounded-xl bg-background p-2">
                <InfoTabs
                    label="Quest board sections"
                    layout="fill"
                    value={board}
                    onValueChange={setBoard}
                    tabs={[
                        { value: "past", icon: <ClockIcon />, label: "Past", count: 38, summary: "Ended in 2026, newest first", indicator: <TabLine fade="left" /> },
                        {
                            value: "now",
                            icon: <CrosshairIcon />,
                            label: "Now and next",
                            count: 7,
                            summary: <>4 live · 3 scheduled · <span className="text-amber-500">4 need attention</span></>,
                            indicator: (
                                <TabSegments
                                    marker={4}
                                    segments={[
                                        { tone: "red", label: "Lanterns for Spawn Town" },
                                        { tone: "amber" },
                                        { tone: "green" },
                                        { tone: "green" },
                                        { tone: "amber" },
                                        { tone: "grey" },
                                        { tone: "grey" },
                                        { tone: "amber", hatched: true, label: "Nothing planned" },
                                    ]}
                                />
                            ),
                        },
                        { value: "long", icon: <InfinityIcon />, label: "Long-running", count: 3, summary: "Run longer than 90 days", indicator: <TabLine fade="right" /> },
                    ]}
                >
                    <SamplePanel />
                </InfoTabs>
            </div>

            <Label>Projects · fit, and the other indicators</Label>
            <div className="rounded-xl bg-background p-2">
                <InfoTabs
                    label="Project sections"
                    value={projects}
                    onValueChange={setProjects}
                    tabs={[
                        {
                            value: "applications",
                            icon: <ClockIcon />,
                            label: "Applications",
                            count: 2,
                            summary: <span className="text-amber-500">Both waiting on you</span>,
                            indicator: <TabSegments segments={[{ tone: "amber" }, { tone: "amber" }]} />,
                        },
                        {
                            value: "projects",
                            icon: <BuildingsIcon />,
                            label: "Projects",
                            count: 92,
                            summary: "24 ongoing · 7 available · 61 done",
                            indicator: (
                                <TabStacked
                                    parts={[
                                        { value: 24, tone: "project-ongoing", label: "Ongoing" },
                                        { value: 7, tone: "project-available", label: "Available" },
                                        { value: 61, tone: "project-completed", label: "Completed" },
                                    ]}
                                />
                            ),
                        },
                        { value: "declined", icon: <ProhibitIcon />, label: "Declined", count: 5, summary: "Last one Dec 18", indicator: <TabLine fade="left" /> },
                    ]}
                >
                    <div className="grid gap-2 md:grid-cols-3">
                        <div className="rounded-xl bg-row p-3"><Label>Bar</Label><div className="mt-3 flex h-4 items-end"><TabBar value={0.6} tone="violet" /></div></div>
                        <div className="rounded-xl bg-row p-3"><Label>Spark</Label><div className="mt-3"><TabSpark values={[3, 4, 3, 5, 4, 6, 5, 7]} label="Playtime this week" /></div></div>
                        <div className="rounded-xl bg-row p-3"><Label>Coming soon on a tab</Label><div className="mt-2"><ComingSoonTag /></div></div>
                    </div>
                </InfoTabs>
            </div>
        </AdminCard>
    );
}

function SamplePanel() {
    return (
        <>
            {[0.6, 0.35].map((width) => (
                <div key={width} className="flex h-12 items-center rounded-xl bg-row px-3">
                    <div className="h-2 rounded-full bg-muted" style={{ width: `${width * 100}%` }} />
                </div>
            ))}
        </>
    );
}

function StatesSection() {
    const [confirmOpen, setConfirmOpen] = useState(false);

    return (
        <AdminCard>
            <AdminCardHeader title="States and dialogs" description="Empty states, Coming soon, the confirm dialog and toasts." />
            <div className="grid gap-2 md:grid-cols-3">
                <EmptyState icon={<CheckIcon />} title="No applications" description="New project applications will show up here for approval." />
                <EmptyState
                    icon={<MagnifyingGlassIcon />}
                    title="No players match"
                    description="Try another name or clear the filters."
                    action={<Button size="sm" variant="outline">Clear filters</Button>}
                />
                <EmptyState icon={<BuildingsIcon />} title="No projects yet" description="Projects this player owns will be listed here." />
            </div>

            <ComingSoonBanner
                description="Banner for the top of a section that is designed but waits on the API. Sample data below it."
                request="#13-activity-feed"
            />

            <div className="flex flex-wrap gap-2 px-1 pb-1">
                <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)}>
                    <TrashIcon /> Open confirm dialog
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                        adminToast({
                            title: "Lantern Road deleted",
                            description: "You can restore it for 30 days",
                            icon: <TrashIcon />,
                            tone: "red",
                            onUndo: () => adminToast({ title: "Lantern Road restored", icon: <CheckIcon />, tone: "green" }),
                        })
                    }
                >
                    Show toast with Undo
                </Button>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Delete Lantern Road?"
                description="You can restore it for 30 days."
                consequences={[
                    "It disappears from lists, Kaelith's profile and the map",
                    "Its map pin is unlinked, not deleted",
                    "The Discord thread and wiki page are kept",
                ]}
                confirmText="Lantern Road"
                confirmLabel="Delete project"
                icon={<TrashIcon />}
                destructive
                onConfirm={() => setConfirmOpen(false)}
            />
        </AdminCard>
    );
}

function LiveSection() {
    const [paused, setPaused] = useState(false);

    return (
        <AdminCard>
            <AdminCardHeader
                title="Live activity"
                description="A feed that updates as things happen. Repeats within a minute group into one row; sessions show as dividers."
                action={<LiveToggle paused={paused} onPausedChange={setPaused} />}
            />
            <div className="grid gap-2 lg:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                    <FeedRow fresh icon={<HammerIcon />} title={<>Mined <b>Deepslate</b> ×24</>} meta="Diamond Pickaxe · 1198, 12, -340" time="now" />
                    <FeedRow icon={<CubeIcon />} title={<>Placed <b>Lantern</b> ×6</>} meta="along Lantern Road · 1180, 65, -310" time="4m" />
                    <FeedRow tone="red" icon={<HeartBreakIcon />} title={<>Died <b>Creeper</b></>} meta="Lost 23 levels · 1190, 61, -318" time="31m" />
                    <FeedRow tone="violet" icon={<DiamondIcon />} title={<>Quest <b>The Sunken Archive</b></>} meta="Finished objective 3 of 5" time="9m" />
                </div>
                <div className="flex flex-col gap-1">
                    <SessionDivider kind="joined">Joined · 13:02 · Overworld</SessionDivider>
                    <SessionDivider kind="left">Left · 11:48 · played 2h 10m</SessionDivider>
                </div>
            </div>
        </AdminCard>
    );
}

/** The filter bar: search, pills, + Filter and Clear all, as on the Activity log. */
function FilterBarSection() {
    const [search, setSearch] = useState("");
    const [roles, setRoles] = useState<string[]>(["cm"]);
    const [status, setStatus] = useState<string[]>([]);
    const [since, setSince] = useState("");
    const [showSince, setShowSince] = useState(false);
    const filtered = search !== "" || roles.length > 0 || status.length > 0 || since !== "";

    return (
        <AdminCard>
            <AdminCardHeader
                title="Filter bar"
                description="Search on the left, then one pill per filter; the pill is the control and shows what's set. / focuses search, F adds a filter."
            />
            <div className="flex flex-col gap-3 px-1">
                <FilterBar
                    end={
                        <>
                            {filtered && (
                                <ClearFiltersButton
                                    onClear={() => {
                                        setSearch("");
                                        setRoles([]);
                                        setStatus([]);
                                        setSince("");
                                        setShowSince(false);
                                    }}
                                />
                            )}
                            <span className="text-xs text-muted-foreground tabular-nums">
                                <b className="text-sm text-foreground">32</b> results
                            </span>
                        </>
                    }
                >
                    <FilterSearch value={search} onChange={setSearch} placeholder="Search players…" />
                    <FilterOptionsPill
                        label="Role"
                        icon={<UsersIcon />}
                        options={[
                            { value: "owner", label: "Owner" },
                            { value: "cm", label: "Community Manager" },
                            { value: "member", label: "Member" },
                        ]}
                        selected={roles}
                        onSelectedChange={setRoles}
                    />
                    <FilterOptionsPill
                        label="Status"
                        icon={<CheckIcon />}
                        single
                        options={[
                            { value: "online", label: "Online", hint: 8 },
                            { value: "left", label: "Left", hint: 140 },
                        ]}
                        selected={status}
                        onSelectedChange={setStatus}
                    />
                    {(showSince || since) && (
                        <FilterPill label="Joined" icon={<ClockIcon />} value={since} onClear={() => setSince("")} contentClassName="w-48 p-1">
                            {["This week", "This month", "This year"].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted/60"
                                    onClick={() => setSince(option)}
                                >
                                    {option}
                                </button>
                            ))}
                        </FilterPill>
                    )}
                    <AddFilterButton
                        filters={showSince || since ? [] : [{ key: "joined", label: "Joined", icon: <ClockIcon />, description: "A custom editor in a pill" }]}
                        onAdd={() => setShowSince(true)}
                    />
                </FilterBar>
                <div className="group/row flex items-center gap-2 rounded-xl bg-row px-3 py-2 text-sm">
                    <PlayerName player={kaelith} size={24} />
                    <FilterThisButton label="Only Kaelith" onClick={() => setSearch("Kaelith")} />
                    <span className="ml-auto text-xs text-muted-foreground">Hover a row: the funnel filters by that value.</span>
                </div>
            </div>
        </AdminCard>
    );
}
