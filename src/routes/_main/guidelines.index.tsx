import { createFileRoute } from '@tanstack/react-router'

import { GuidelinesPage } from "@/components/features/guidelines/guidelines-page.tsx";

export const Route = createFileRoute('/_main/guidelines/')({
    component: GuidelinesPage,
    head: () => ({
        meta: [
            {
                title: 'Guidelines | Everthorn',
            },
            {
                property: 'og:title',
                content: `Everthorn Guidelines`,
            },
            {
                property: 'og:description',
                content: "How to join in, how we treat each other and the world, and what there is to do on Everthorn.",
            },
            {
                property: 'og:image',
                content: `${import.meta.env.VITE_BASE_URL}/og/guidelines.png`,
            },
            {
                property: 'og:url',
                content: `${import.meta.env.VITE_BASE_URL}/guidelines`,
            },
            {
                name: 'twitter:title',
                content: `Everthorn Guidelines`
            },
            {
                name: 'twitter:description',
                content: "How to join in, how we treat each other and the world, and what there is to do on Everthorn."
            },
            {
                name: 'twitter:image',
                content: `${import.meta.env.VITE_BASE_URL}/og/guidelines.png`,
            },
            {
                name: 'twitter:url',
                content: `${import.meta.env.VITE_BASE_URL}/guidelines`,
            }
        ],
    }),
})
