import { Tag } from "@/components/admin/tag.tsx";
import { questTypeTone } from "@/components/admin/tone.ts";

const QUEST_TYPE_LABEL: Record<string, string> = {
    story: "Story",
    weekly: "Weekly",
    side: "Side",
    minor: "Minor",
    daily: "Daily",
};

export function questTypeLabel(type: string): string {
    return QUEST_TYPE_LABEL[type] ?? type;
}

/** A quest's type as an admin tag: Story violet, Weekly yellow, Side sky, Minor grey, Daily pink. */
export function QuestTypeTag({ type, className }: { type: string; className?: string }) {
    return (
        <Tag tone={questTypeTone(type)} className={className}>
            {questTypeLabel(type)}
        </Tag>
    );
}
