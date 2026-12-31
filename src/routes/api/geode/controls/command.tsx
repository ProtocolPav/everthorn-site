import { createFileRoute } from '@tanstack/react-router'

import { runConsoleCommand } from '@/components/features/geode-panel/server/run-command.ts'

/** The only way for the site to run a console command, because this is where they're logged. */
export const Route = createFileRoute('/api/geode/controls/command')({
    server: {
        handlers: {
            POST: ({ request }) => runConsoleCommand(request),
        },
    },
})
