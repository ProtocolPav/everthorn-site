import { NodeApi, type TElement } from "platejs";
import { PlateElement, useReadOnly, useEditorRef, type PlateElementProps } from "platejs/react";
import { UserIcon } from "@phosphor-icons/react";

import type { UserOut } from "@/api/nexuscore/model";
import { useGetUserV1GuildsMeUsersThornyIdGet } from "@/api/nexuscore/users/users.ts";
import { PlayerHead } from "@/components/admin/player-head.tsx";
import { PlayerPicker } from "@/components/admin/player-picker.tsx";
import { playerFromUser } from "@/components/admin/player-row.tsx";
import { NotText } from "@/components/features/wiki/blocks/not-text.tsx";
import { characterLine } from "@/components/features/wiki/lib/project-facts.ts";
import { Button } from "@/components/ui/button.tsx";

interface CharacterQuoteElement extends TElement {
    /** Who says it. The name is for until the player is looked up, or when they are gone. */
    speaker?: { thorny_id: number; name: string };
}

function Speaker({ name, user }: { name: string; user: UserOut | undefined }) {
    const character = characterLine(user?.profile);
    return (
        <span className="min-w-0">
            <span className="text-foreground">{character ?? name}</span>
            {character && <span className="text-muted-foreground"> played by {name}</span>}
        </span>
    );
}

/** What someone on Everthorn said, with their head and the character they play. */
export function CharacterQuoteBlock(props: PlateElementProps<CharacterQuoteElement>) {
    const { element } = props;
    const { speaker } = element;
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const { data: user } = useGetUserV1GuildsMeUsersThornyIdGet(speaker?.thorny_id ?? 0, { query: { enabled: !!speaker, staleTime: 5 * 60_000 } });
    const player = user && playerFromUser(user);
    const name = player?.name ?? speaker?.name ?? "";
    const isEmpty = !NodeApi.string(element);
    if (readOnly && isEmpty) return <PlateElement {...props} className="hidden" />;

    return (
        <PlateElement {...props} as="blockquote" className="flow-root py-2.5">
            <div className="flex gap-4 rounded-xl border bg-card p-4">
                {/* Without a speaker, readers would take the standard head for a real player */}
                {(speaker || !readOnly) && (
                    <div contentEditable={false} className="shrink-0 select-none">
                        <PlayerHead xuid={player?.xuid} name={name || "Someone"} size={56} patron={player?.patron} />
                    </div>
                )}
                <div className="min-w-0 flex-1">
                    <div
                        data-hint={!readOnly && isEmpty ? "What did they say?" : undefined}
                        className={isEmpty ? "text-lg leading-snug italic" : "text-lg leading-snug italic before:content-['“'] after:content-['”']"}
                    >
                        {props.children}
                    </div>
                    <NotText hidden={readOnly && !speaker} className="mt-1.5 flex min-h-6 items-center text-sm leading-6 select-none [&[hidden]]:hidden">
                        {readOnly ? (
                            speaker && <Speaker name={name} user={user} />
                        ) : (
                            <PlayerPicker
                                align="start"
                                onSelect={(chosen) =>
                                    editor.tf.setNodes<CharacterQuoteElement>(
                                        { speaker: { thorny_id: chosen.thorny_id, name: playerFromUser(chosen).name } },
                                        { at: editor.api.findPath(element) },
                                    )
                                }
                            >
                                <Button
                                    variant="ghost"
                                    aria-label={speaker ? `${name} says it. Choose someone else` : undefined}
                                    className="-mx-2 h-6 max-w-full justify-start truncate px-2 font-normal pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5"
                                >
                                    {speaker ? (
                                        <Speaker name={name} user={user} />
                                    ) : (
                                        <>
                                            <UserIcon />
                                            Choose who says it
                                        </>
                                    )}
                                </Button>
                            </PlayerPicker>
                        )}
                    </NotText>
                </div>
            </div>
        </PlateElement>
    );
}
