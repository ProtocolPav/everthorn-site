import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "@phosphor-icons/react";

import { COVER_HEIGHT } from "@/components/features/wiki/page/article-cover.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

/** A wiki page that is still loading, in the shape it will have. */
export function WikiArticleDetailSkeleton() {
    return (
        <div className="min-h-screen">
            <header className="under-navbar relative w-full">
                <Skeleton className={cn("w-full rounded-none", COVER_HEIGHT)} />
                <div className="relative z-10 -mt-20 px-4 md:-mt-28 md:px-8">
                    <div className="mx-auto w-full max-w-5xl">
                        <Link to=".." className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <ArrowLeftIcon className="size-3" weight="bold" />
                            Back to the Chronicles
                        </Link>
                        <div className="mb-3 flex gap-2">
                            <Skeleton className="h-5 w-16" />
                            <Skeleton className="h-5 w-12" />
                        </div>
                        <Skeleton className="mb-4 h-10 w-3/4 md:h-14" />
                        <div className="mb-6 space-y-2">
                            <Skeleton className="h-5 w-full max-w-2xl" />
                            <Skeleton className="h-5 w-4/5 max-w-xl" />
                        </div>
                    </div>
                </div>
            </header>

            <div className="px-4 pt-9 md:px-8">
                <div className="mx-auto grid max-w-5xl lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
                    <div className="space-y-4">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-11/12" />
                        <Skeleton className="h-4 w-4/5" />
                        <Skeleton className="my-8 h-[300px] w-full rounded-lg" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </div>
                    <div className="space-y-4 max-lg:hidden">
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-4 w-36" />
                    </div>
                </div>
            </div>
        </div>
    );
}
