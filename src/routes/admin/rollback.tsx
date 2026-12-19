import { createFileRoute } from "@tanstack/react-router";

import { RollbackAdminPreview } from "@/components/features/rollback/admin-preview.tsx";

export const Route = createFileRoute("/admin/rollback")({
    staticData: {
        pageTitle: "Rollback 2026",
    },
    component: RollbackAdminPreview,
});
