import { Link } from "@tanstack/react-router";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** Header trail for the template editor: Daily quests / Templates / name. */
export function DailyBreadcrumb({ current }: { current: string }) {
    return (
        <Breadcrumb>
            <BreadcrumbList className="flex-nowrap gap-1.5 sm:gap-1.5">
                <BreadcrumbItem className="hidden sm:inline-flex">
                    <BreadcrumbLink asChild>
                        <Link to="/admin/quests/daily" search={{}}>Daily quests</Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
                <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                        <Link to="/admin/quests/daily" search={{ tab: "templates" }}>Templates</Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                    <BreadcrumbPage className="max-w-[32ch] truncate font-bold">{current}</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );
}
