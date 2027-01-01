import { CheckCircleIcon, CloudArrowUpIcon, WarningCircleIcon } from "@phosphor-icons/react";

import { adminToast } from "@/components/admin/toast.tsx";
import { explainFailure } from "@/components/features/geode-panel/lib/geode-request.ts";

/** Says what didn't happen ("The server wasn't restarted") and why, or that it isn't known when Geode didn't answer. */
export function failureToast(title: string, error: unknown) {
    const { reason, isUncertain } = explainFailure(error);
    adminToast({
        title: isUncertain ? "Geode didn't answer" : title,
        description: reason,
        icon: <WarningCircleIcon />,
        tone: isUncertain ? "amber" : "red",
        duration: 8000,
    });
}

export function backupStartedToast() {
    adminToast({
        title: "Backup started",
        description: "It shows up in the list when it's done.",
        icon: <CloudArrowUpIcon />,
        tone: "sky",
    });
}

export function backupRestoredToast() {
    adminToast({
        title: "Backup restored",
        description: "The server is starting again.",
        icon: <CheckCircleIcon />,
        tone: "green",
    });
}
