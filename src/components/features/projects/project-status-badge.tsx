import {
    CheckCircleIcon,
    ClockCounterClockwiseIcon,
    HandWavingIcon,
    SealQuestionIcon,
} from "@phosphor-icons/react";

import type { StatusEnum } from "@/api/nexuscore/model";
import { Badge } from "@/components/ui/badge";
import { projectStatusLabel } from "@/lib/projects.ts";
import { cn } from "@/lib/utils";

interface ProjectStatusBadgeProps {
    status: StatusEnum;
    className?: string;
}

const statusStyle = {
    ongoing: { variant: "pink", icon: ClockCounterClockwiseIcon },
    completed: { variant: "amber", icon: CheckCircleIcon },
    abandoned: { variant: "cyan", icon: HandWavingIcon },
    pending: { variant: "indigo", icon: SealQuestionIcon },
} as const;

/** A project's status on the public site, labelled the same way as in the admin. */
export function ProjectStatusBadge({ status, className }: ProjectStatusBadgeProps) {
    const style = statusStyle[status];
    const Icon = style.icon;

    return (
        <Badge
            variant={style.variant}
            className={cn(
                "backdrop-blur-md bg-background/95 shadow-xl text-[10px] px-2.5 py-0.5 font-semibold tracking-wide gap-1",
                className,
            )}
        >
            <Icon weight="fill" />
            {projectStatusLabel(status)}
        </Badge>
    );
}
