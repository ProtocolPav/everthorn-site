import { useState } from "react";
import type { TElement } from "platejs";
import { PlateElement, useEditorRef, useFocused, useReadOnly, useSelected, type PlateElementProps } from "platejs/react";
import { ArrowsLeftRightIcon, XIcon } from "@phosphor-icons/react";

import { AddBlockCard } from "@/components/ui/add-block-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Caption, CaptionTextarea } from "@/components/ui/caption.tsx";
import { MediaToolbar } from "@/components/ui/media-toolbar.tsx";
import { PictureSource } from "@/components/ui/picture-source.tsx";
import { UploadingPicture } from "@/components/ui/uploading-picture.tsx";
import { cn } from "@/lib/utils.ts";

type Side = "before" | "after";

interface BeforeAfterElement extends TElement {
    before?: string;
    after?: string;
}

const SIDES: { id: Side; label: string }[] = [
    { id: "before", label: "Before" },
    { id: "after", label: "After" },
];

function PictureSlot({ label, url, onChange }: { label: string; url?: string; onChange: (url: string | undefined) => void }) {
    const [upload, setUpload] = useState<File | null>(null);
    return (
        <div role="group" aria-label={label} className="min-w-0 space-y-2">
            <p className="text-muted-foreground">{label}</p>
            {url || upload ? (
                <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
                    {url ? (
                        <>
                            <img src={url} alt="" className="size-full object-cover" />
                            <Button
                                size="icon"
                                aria-label={`Remove the picture for ${label}`}
                                className="absolute top-1.5 right-1.5 size-8 bg-black/60 text-white hover:bg-black/80"
                                onClick={() => onChange(undefined)}
                            >
                                <XIcon />
                            </Button>
                        </>
                    ) : (
                        upload && (
                            <UploadingPicture
                                file={upload}
                                onRemove={() => setUpload(null)}
                                onUploaded={(next) => {
                                    setUpload(null);
                                    onChange(next);
                                }}
                            />
                        )
                    )}
                </div>
            ) : (
                <PictureSource className="sm:flex-col sm:items-stretch" onChoose={([file]) => setUpload(file)} onLink={onChange} />
            )}
        </div>
    );
}

/** Two pictures of the same place on top of each other, with a line to drag between them. */
function Comparison({ before, after, onRelease }: { before: string; after: string; onRelease?: () => void }) {
    const [percent, setPercent] = useState(50);
    return (
        <div className="relative overflow-hidden rounded-xl bg-muted select-none has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <img src={after} alt="After" draggable={false} className="block w-full" />
            <img
                src={before}
                alt="Before"
                draggable={false}
                className="absolute inset-0 size-full object-cover"
                style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
            />
            <span className={cn("absolute top-3 left-3 rounded-md bg-black/60 px-2 py-1 text-[13px] leading-none text-white", percent < 15 && "opacity-0")}>
                Before
            </span>
            <span className={cn("absolute top-3 right-3 rounded-md bg-black/60 px-2 py-1 text-[13px] leading-none text-white", percent > 85 && "opacity-0")}>
                After
            </span>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_black]" style={{ left: `${percent}%` }}>
                <span className="absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full bg-white text-black shadow-md">
                    <ArrowsLeftRightIcon weight="bold" className="size-4" />
                </span>
            </div>
            <input
                type="range"
                min={0}
                max={100}
                value={percent}
                aria-label="How much of the picture from before is shown"
                onChange={(event) => setPercent(Number(event.target.value))}
                onPointerUp={onRelease}
                // Still scrolls the page when a finger goes up or down
                className="absolute inset-0 m-0 size-full cursor-ew-resize touch-pan-y opacity-0"
            />
        </div>
    );
}

/** How a place changed. */
export function BeforeAfterBlock(props: PlateElementProps<BeforeAfterElement>) {
    const { before, after } = props.element;
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const isSelected = useSelected();
    const isFocused = useFocused();
    const [isChanging, setIsChanging] = useState(false);

    /** The slider takes the focus, and the block's toolbar only shows while the text has it. */
    const selectBlock = () => {
        const path = editor.api.findPath(props.element);
        if (path) editor.tf.select(editor.api.start(path)!);
        editor.tf.focus();
    };

    if (!before || !after || isChanging) {
        if (readOnly) return <PlateElement {...props} className="hidden" />;
        return (
            <PlateElement {...props} className="py-2.5">
                <div contentEditable={false} className="select-none">
                    <AddBlockCard element={props.element} icon={<ArrowsLeftRightIcon />} title="Add two pictures of the same place">
                        <div className="grid gap-4 sm:grid-cols-2">
                            {SIDES.map(({ id, label }) => (
                                <PictureSlot
                                    key={id}
                                    label={label}
                                    url={props.element[id]}
                                    onChange={(url) => {
                                        editor.tf.setNodes<BeforeAfterElement>({ [id]: url }, { at: editor.api.findPath(props.element) });
                                        if (url) setIsChanging(false);
                                    }}
                                />
                            ))}
                        </div>
                        {isChanging && before && after && (
                            <Button variant="outline" className="mt-3 font-normal" onClick={() => setIsChanging(false)}>
                                Keep these
                            </Button>
                        )}
                    </AddBlockCard>
                </div>
                {props.children}
            </PlateElement>
        );
    }

    return (
        <MediaToolbar
            actions={
                <Button size="sm" variant="ghost" onClick={() => setIsChanging(true)}>
                    Change pictures
                </Button>
            }
        >
            <PlateElement {...props} className="py-2.5">
                <figure className="m-0" contentEditable={false}>
                    <div className={cn("rounded-xl", !readOnly && isSelected && isFocused && "ring-2 ring-ring ring-offset-2 ring-offset-background")}>
                        <Comparison before={before} after={after} onRelease={readOnly ? undefined : selectBlock} />
                    </div>
                    <Caption align="center">
                        <CaptionTextarea readOnly={readOnly} placeholder="Write a caption..." />
                    </Caption>
                </figure>
                {props.children}
            </PlateElement>
        </MediaToolbar>
    );
}
