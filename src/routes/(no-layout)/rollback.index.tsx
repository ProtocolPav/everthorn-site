import { createFileRoute } from "@tanstack/react-router";

import { RollbackPage } from "@/components/features/rollback/rollback-page.tsx";

export const Route = createFileRoute("/(no-layout)/rollback/")({
    component: RollbackPage,
    ssr: false,
    head: () => ({
        meta: [
            { title: "Rollback 2026 · Everthorn" },
            { property: "og:title", content: "Rollback 2026" },
            { property: "og:description", content: "Your year on Everthorn, restored chunk by chunk." },
            { property: "og:url", content: `${import.meta.env.VITE_BASE_URL}/rollback` },
            { name: "twitter:title", content: "Rollback 2026" },
            { name: "twitter:description", content: "Your year on Everthorn, restored chunk by chunk." },
        ],
    }),
});
