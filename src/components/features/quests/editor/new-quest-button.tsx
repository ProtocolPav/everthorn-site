import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { useQuestEditor } from "@/components/features/quests/editor/quest-editor-dialog.tsx";

/** Opens the quest editor for a brand-new quest. */
function NewQuestButton(props: Omit<React.ComponentProps<typeof Button>, "onClick">) {
    const { openEditor } = useQuestEditor();

    return (
        <Button size="sm" data-slot="new-quest-button" onClick={() => openEditor({ kind: "new" })} {...props}>
            <PlusIcon />
            New quest
        </Button>
    );
}

export { NewQuestButton };
