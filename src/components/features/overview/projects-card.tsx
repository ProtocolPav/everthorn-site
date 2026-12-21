import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, BuildingsIcon } from "@phosphor-icons/react";
import { formatDistanceToNow } from "date-fns";

import { useListProjectsV1GuildsMeProjectsGet } from "@/api/nexuscore/projects/projects.ts";
import { Button } from "@/components/ui/button.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { ItemRow } from "@/components/admin/item-row.tsx";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { projectStatusTone } from "@/components/admin/tone.ts";
import { OpenProjectLink, projectLinkClass } from "@/components/features/projects/project-parts.tsx";

const MAX_ROWS = 4;

/** Applications waiting on staff first, then the latest finished builds. */
export function ProjectsCard({ className }: { className?: string }) {
    const { data: projects, isPending } = useListProjectsV1GuildsMeProjectsGet();

    const { pending, rows } = useMemo(() => {
        const newest = (a: { status_since: string }, b: { status_since: string }) =>
            new Date(b.status_since).getTime() - new Date(a.status_since).getTime();
        const pending = (projects ?? []).filter((project) => project.status === "pending").sort(newest);
        const completed = (projects ?? []).filter((project) => project.status === "completed").sort(newest);
        return { pending, rows: [...pending, ...completed].slice(0, Math.max(MAX_ROWS, pending.length)) };
    }, [projects]);

    return (
        <AdminCard className={className}>
            <AdminCardHeader
                title="Projects"
                description={
                    isPending
                        ? "Loading…"
                        : pending.length
                          ? `${pending.length} ${pending.length === 1 ? "application" : "applications"} waiting on you`
                          : "Nothing waiting on you"
                }
                action={
                    <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                        <Link to="/admin/projects">
                            View all <ArrowRightIcon />
                        </Link>
                    </Button>
                }
            />
            {rows.length === 0 && !isPending ? (
                <EmptyState icon={<BuildingsIcon />} title="No projects yet" />
            ) : (
                rows.map((project) => {
                    const owner = playerFromUser(project.owner);
                    const when = formatDistanceToNow(new Date(project.status_since), { addSuffix: true });
                    const status = project.status === "pending" ? "Pending" : "Completed";
                    return (
                        <OpenProjectLink key={project.project_id} project={project} className={projectLinkClass}>
                            <ItemRow
                                className="transition-colors hover:bg-row-live"
                                leading={<PlayerHead xuid={owner.xuid} name={owner.name} size={40} patron={owner.patron} />}
                                title={project.name}
                                meta={`${owner.name} · ${project.status === "pending" ? "applied" : "finished"} ${when}`}
                                value={<Tag tone={projectStatusTone(project.status)}>{status}</Tag>}
                            />
                        </OpenProjectLink>
                    );
                })
            )}
        </AdminCard>
    );
}
