import { createFileRoute, redirect } from '@tanstack/react-router'

/** Performance moved into the quest page's Results tab. Old links land there. */
export const Route = createFileRoute('/admin/quests/$id/performance')({
    beforeLoad: ({ params }) => {
        throw redirect({ to: '/admin/quests/$id', params: { id: params.id }, search: { tab: 'results' }, replace: true })
    },
})
