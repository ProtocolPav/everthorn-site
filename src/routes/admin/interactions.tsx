import { createFileRoute, redirect } from '@tanstack/react-router'

/** The Activity log used to be called Interactions; old links still work. */
export const Route = createFileRoute('/admin/interactions')({
    beforeLoad: () => {
        throw redirect({ to: '/admin/activity', statusCode: 301 })
    },
})
