import { useEffect, useRef } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { Spinner } from "@/components/ui/spinner.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import type { QuestEditorTarget } from "@/components/features/quests/editor/quest-editor-content.tsx";

const editorSearchSchema = z.object({
    /** When creating, prefill the new quest from this quest's data (Duplicate). */
    from: z.coerce.number().optional(),
})

/**
 * The editor now opens as a dialog. Old links and bookmarks land here: open
 * the dialog and show the quest (or the quest list) behind it.
 */
export const Route = createFileRoute('/admin/quests/editor/$id')({
    component: EditorRedirect,
    validateSearch: (search) => editorSearchSchema.parse(search),
})

function EditorRedirect() {
    const { id } = Route.useParams()
    const { from } = Route.useSearch()
    const navigate = useNavigate()
    const { openEditor } = useQuestEditor()
    const opened = useRef(false)

    useEffect(() => {
        if (opened.current) return
        opened.current = true

        const target: QuestEditorTarget =
            !id || id === 'new'
                ? from ? { kind: 'duplicate', sourceId: from } : { kind: 'new' }
                : { kind: 'edit', questId: Number(id) }

        openEditor(target)
        if (target.kind === 'edit') {
            void navigate({ to: '/admin/quests/$id', params: { id }, replace: true })
        } else {
            void navigate({ to: '/admin/quests', replace: true })
        }
    }, [id, from, navigate, openEditor])

    return <Spinner />
}
