import { createFileRoute, redirect } from '@tanstack/react-router'

/** Player progress now opens in a panel on the quest page. Old links land there. */
export const Route = createFileRoute('/admin/quests/$id/users/$thornyId')({
    beforeLoad: ({ params }) => {
        throw redirect({
            to: '/admin/quests/$id',
            params: { id: params.id },
            search: { tab: 'players', player: Number(params.thornyId) },
            replace: true,
        })
    },
})
