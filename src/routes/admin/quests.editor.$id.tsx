import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { QuestBreadcrumb } from "@/components/features/quests/quest-breadcrumb.tsx";
import { QuestEditorContent, type QuestEditorTarget } from "@/components/features/quests/editor/quest-editor-content.tsx";

const editorSearchSchema = z.object({
    /** When creating, prefill the new quest from this quest's data (Duplicate). */
    from: z.coerce.number().optional(),
})

export const Route = createFileRoute('/admin/quests/editor/$id')({
    component: RouteComponent,
    validateSearch: (search) => editorSearchSchema.parse(search),
    staticData: {
        pageTitle: <QuestBreadcrumb suffix="Edit" />,
    },
})

function RouteComponent() {
    const { id } = Route.useParams()
    const { from } = Route.useSearch()

    const target: QuestEditorTarget =
        !id || id === 'new'
            ? from ? { kind: 'duplicate', sourceId: from } : { kind: 'new' }
            : { kind: 'edit', questId: Number(id) }

    return (
        <div className={'p-4 sm:p-6 w-full'}>
            <QuestEditorContent target={target} />
        </div>
    )
}
