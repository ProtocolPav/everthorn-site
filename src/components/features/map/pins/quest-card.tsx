import type { ActiveQuest, QuestSpot } from "@/components/features/map/lib/quest-spots.ts";
import { CopyButton } from "@/components/admin/copy-button.tsx";
import { Tag } from "@/components/admin/tag.tsx";
import { Card } from "@/components/ui/card.tsx";
import { QuestTypeTag } from "@/components/features/quests/quest-type-tag.tsx";
import { WikiPaperMesh } from "@/components/features/wiki/paper-mesh-gradient.tsx";
import { formatShortDuration } from "@/lib/format.ts";
import { formatCoordinates } from "@/lib/projects.ts";

/** The step of a quest someone is on, for its marker. Looks like the cards of projects and pins. */
export function QuestCard({ quest, spot }: { quest: ActiveQuest; spot: QuestSpot }) {
    const secondsLeft = (new Date(quest.endTime).getTime() - Date.now()) / 1000;

    return (
        <Card data-slot="quest-card" className="relative aspect-4/3 overflow-hidden border-0 bg-black p-0">
            <WikiPaperMesh slug={`quest-${quest.id}`} category="quest" snapshot />
            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/50 to-transparent" />

            <div className="dark absolute inset-x-3 top-3 flex items-start justify-between">
                <span className="inline-flex rounded-sm bg-row">
                    <QuestTypeTag type={quest.type} />
                </span>
                {secondsLeft > 0 && (
                    <span className="inline-flex rounded-sm bg-row">
                        <Tag>{formatShortDuration(secondsLeft)} left</Tag>
                    </span>
                )}
            </div>

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 text-white">
                <h3 className="line-clamp-2 font-almendra text-xl leading-snug font-normal [word-spacing:0.1em]">{quest.title}</h3>
                <p className="line-clamp-3 text-xs leading-relaxed text-white/80">{quest.task}</p>
                {quest.needed > 1 && (
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                            <span
                                className="block h-full rounded-full bg-amber-400 transition-[width] duration-300 motion-reduce:transition-none"
                                style={{ width: `${(quest.done / quest.needed) * 100}%` }}
                            />
                        </span>
                        {quest.done} / {quest.needed}
                    </div>
                )}
                <div className="flex items-center gap-1 text-white/85">
                    <span className="font-mono text-xs tabular-nums">{formatCoordinates(spot.coordinates)}</span>
                    <CopyButton
                        value={spot.coordinates.map((value) => Math.round(value)).join(" ")}
                        label="Coordinates"
                        className="text-white/70 hover:bg-white/15 hover:text-white dark:hover:bg-white/15"
                    />
                </div>
            </div>
        </Card>
    );
}
