import { createFileRoute } from '@tanstack/react-router'
import { UsersIcon } from '@phosphor-icons/react'

import { EmptyState } from '@/components/admin/empty-state.tsx'

export const Route = createFileRoute('/admin/players')({
    staticData: {
        pageTitle: 'Players',
    },
    component: PlayersPage,
})

/** Placeholder until the Players screen is built (docs/design/screens/players.jpg). */
function PlayersPage() {
    return (
        <div className="p-6">
            <EmptyState
                icon={<UsersIcon />}
                title="Players is on its way"
                description="A directory of every player, with a profile page for each, is the next screen to be built."
            />
        </div>
    )
}
