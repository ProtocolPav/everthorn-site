import { createFileRoute } from "@tanstack/react-router";

import { ExplainedPage } from "@/components/features/guidelines/explained/explained-page.tsx";

const TITLE = "The guidelines, explained";
const DESCRIPTION = "The reasons behind Everthorn's rules, and how we build together.";
const IMAGE = `${import.meta.env.VITE_BASE_URL}/og/guidelines.png`;
const URL = `${import.meta.env.VITE_BASE_URL}/guidelines/explained`;

export const Route = createFileRoute("/_main/guidelines/explained")({
    component: ExplainedPage,
    head: () => ({
        meta: [
            { title: `${TITLE} | Everthorn` },
            { property: "og:title", content: TITLE },
            { property: "og:description", content: DESCRIPTION },
            { property: "og:image", content: IMAGE },
            { property: "og:url", content: URL },
            { name: "twitter:title", content: TITLE },
            { name: "twitter:description", content: DESCRIPTION },
            { name: "twitter:image", content: IMAGE },
            { name: "twitter:url", content: URL },
        ],
    }),
});
