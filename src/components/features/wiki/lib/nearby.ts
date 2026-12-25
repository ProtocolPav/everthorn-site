import type { PageOut } from "@/api/nexuscore/model";

/**
 * The project pages closest to a project, nearest first. Height doesn't count,
 * and neither do other dimensions: nobody can walk there.
 */
export function nearbyProjects<T extends Pick<PageOut, "slug" | "project">>(page: T, pages: T[], count: number): T[] {
    const here = page.project;
    if (!here) return [];
    const [x, , z] = here.coordinates;

    return pages
        .flatMap((other) => {
            const there = other.project;
            if (!there || other.slug === page.slug || there.dimension !== here.dimension) return [];
            return [{ other, blocks: Math.hypot(there.coordinates[0] - x, there.coordinates[2] - z) }];
        })
        .sort((a, b) => a.blocks - b.blocks)
        .slice(0, count)
        .map(({ other }) => other);
}
