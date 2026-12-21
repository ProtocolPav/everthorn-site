import { createFileRoute, redirect } from '@tanstack/react-router'

/** Templates are a tab on the Daily quests page now; old links land there. */
export const Route = createFileRoute('/admin/quests/daily/templates/')({
    beforeLoad: () => {
        throw redirect({ to: '/admin/quests/daily', search: { tab: 'templates' }, replace: true })
    },
})
