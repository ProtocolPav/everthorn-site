import { useState } from "react";
import { NodeApi, type TElement } from "platejs";
import { PlateElement, useEditorRef, useReadOnly, type PlateElementProps } from "platejs/react";
import { ImageIcon, PlusIcon } from "@phosphor-icons/react";

import { type Side, sideOf } from "@/components/editor/beside-text.ts";
import { placeBlock } from "@/components/editor/move-blocks.ts";
import { GrowingTextarea } from "@/components/common/growing-textarea.tsx";
import { PictureViewer } from "@/components/common/picture-viewer.tsx";
import { addRow, focusLabel, type RowElement } from "@/components/features/wiki/blocks/labelled-rows.ts";
import { NotText } from "@/components/features/wiki/blocks/not-text.tsx";
import { RowLabel } from "@/components/features/wiki/blocks/row-label.tsx";
import { hasContent } from "@/components/features/wiki/lib/page-content.ts";
import { oneLine } from "@/components/features/wiki/lib/page-draft.ts";
import { Button } from "@/components/ui/button.tsx";
import { MediaPositionButtons } from "@/components/ui/media-position-buttons.tsx";
import { MediaToolbar } from "@/components/ui/media-toolbar.tsx";
import { PictureSource } from "@/components/ui/picture-source.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { UploadingPicture } from "@/components/ui/uploading-picture.tsx";
import { cn } from "@/lib/utils.ts";

interface FactBoxElement extends TElement {
    picture?: string;
    /** Who or what the facts are about. */
    name?: string;
    float?: Side;
}

const NAME = "font-almendra text-xl leading-tight [word-spacing:0.1em]";

/** A picture with the main facts, beside the start of the text as on other wikis. On phones it goes above it. */
export function FactBoxBlock(props: PlateElementProps<FactBoxElement>) {
    const { element } = props;
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const [upload, setUpload] = useState<File | null>(null);
    const [isAdding, setIsAdding] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const { picture, name = "" } = element;
    const side = sideOf(element) ?? "right";
    if (readOnly && !hasContent([element])) return <PlateElement {...props} className="hidden" />;

    const setPicture = (url: string | undefined) => {
        editor.tf.setNodes<FactBoxElement>({ picture: url }, { at: editor.api.findPath(element) });
        setIsAdding(false);
        setUpload(null);
    };

    return (
        <MediaToolbar
            hasCaption={false}
            actions={
                <>
                    <MediaPositionButtons
                        value={side}
                        positions={["left", "right"]}
                        onChange={(position) => placeBlock(editor, editor.api.findPath(element)!, position)}
                    />
                    <Button size="sm" variant="ghost" onClick={() => addRow(editor, editor.api.findPath(element)!)}>
                        <PlusIcon />
                        Add a fact
                    </Button>
                    {picture ? (
                        <Button size="sm" variant="ghost" onClick={() => setPicture(undefined)}>
                            Remove picture
                        </Button>
                    ) : (
                        <Popover open={isAdding} onOpenChange={setIsAdding}>
                            <PopoverTrigger asChild>
                                <Button size="sm" variant="ghost">
                                    <ImageIcon />
                                    Add a picture
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-88 max-w-[calc(100vw-2rem)] p-3" onKeyDown={(event) => event.stopPropagation()}>
                                <PictureSource
                                    className="sm:flex-col sm:items-stretch"
                                    onChoose={([file]) => {
                                        setUpload(file);
                                        setIsAdding(false);
                                    }}
                                    onLink={setPicture}
                                />
                            </PopoverContent>
                        </Popover>
                    )}
                </>
            }
        >
            <PlateElement
                {...props}
                attributes={{ ...props.attributes, "data-float": side }}
                // The text's own box lies over it, so it has to be on top to be clicked
                className={cn("z-10 py-2 sm:clear-both sm:w-72", side === "left" ? "sm:float-left sm:mr-6" : "sm:float-right sm:ml-6")}
            >
                <div className="overflow-hidden rounded-xl border bg-card">
                    {(picture || upload) && (
                        <NotText className="relative select-none">
                            {picture ? (
                                <button
                                    type="button"
                                    aria-label="Open picture"
                                    tabIndex={readOnly ? undefined : -1}
                                    className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset enabled:cursor-zoom-in"
                                    disabled={!readOnly}
                                    onClick={() => setIsOpen(true)}
                                >
                                    <img src={picture} alt="" draggable={false} className="max-h-60 w-full object-cover sm:max-h-88" />
                                </button>
                            ) : (
                                upload && (
                                    <div className="relative aspect-4/3 bg-muted">
                                        <UploadingPicture file={upload} onRemove={() => setUpload(null)} onUploaded={setPicture} />
                                    </div>
                                )
                            )}
                        </NotText>
                    )}
                    {readOnly
                        ? name && <div className={cn("px-4 pt-3", NAME)}>{name}</div>
                        : (
                              <NotText className={cn("px-4 pt-3", NAME)}>
                                  <GrowingTextarea
                                      aria-label="Who or what the facts are about"
                                      placeholder="Name"
                                      value={name}
                                      maxLength={80}
                                      className="-mx-2"
                                      onChange={(event) =>
                                          editor.tf.setNodes<FactBoxElement>({ name: oneLine(event.target.value) }, { at: editor.api.findPath(element) })
                                      }
                                      onKeyDown={(event) => {
                                          if (event.key !== "Enter" && (event.key !== "Tab" || event.shiftKey)) return;
                                          event.preventDefault();
                                          focusLabel(editor, [...editor.api.findPath(element)!, 0]);
                                      }}
                                  />
                              </NotText>
                          )}
                    <div className="space-y-1.5 px-4 py-3">{props.children}</div>
                </div>
                {readOnly && picture && <PictureViewer pictures={[picture]} start={isOpen ? 0 : null} onClose={() => setIsOpen(false)} />}
            </PlateElement>
        </MediaToolbar>
    );
}

export function Fact(props: PlateElementProps<RowElement>) {
    const readOnly = useReadOnly();
    const { element } = props;
    const isEmpty = !NodeApi.string(element);
    if (readOnly && isEmpty) return <PlateElement {...props} className="hidden" />;

    return (
        <PlateElement {...props} className="grid grid-cols-[4.75rem_1fr] gap-x-3 text-sm leading-snug">
            <RowLabel row={element} name="What kind of fact" placeholder="Label" className="text-[13px] leading-[1.48] text-muted-foreground" />
            <div className="min-w-0" data-hint={!readOnly && isEmpty ? "Fact" : undefined}>
                {props.children}
            </div>
        </PlateElement>
    );
}
