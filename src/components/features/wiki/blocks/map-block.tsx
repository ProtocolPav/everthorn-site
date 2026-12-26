import { useState } from "react";
import type { TElement } from "platejs";
import { PlateElement, useEditorRef, useFocused, useReadOnly, useSelected, type PlateElementProps } from "platejs/react";
import { MapTrifoldIcon } from "@phosphor-icons/react";

import { useGetWikiPageV1GuildsMeWikiSlugGet } from "@/api/nexuscore/wiki-pages/wiki-pages.ts";
import { FIRST_VIEW, MapFrameDialog, MapFrameInPage, type MapFrameView } from "@/components/features/map/embed/map-frame-dialog.tsx";
import { useWikiLinkContext } from "@/components/features/wiki/editor/wiki-link-context.tsx";
import { AddBlockCard } from "@/components/ui/add-block-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Caption, CaptionTextarea } from "@/components/ui/caption.tsx";
import { MediaToolbar } from "@/components/ui/media-toolbar.tsx";
import { dimensionLayer } from "@/lib/dimensions.ts";
import { cn } from "@/lib/utils.ts";

interface MapElement extends TElement {
    view?: MapFrameView;
}

/** Where a new map begins: at the project the page is about, or else in the middle of the world. */
function useFirstView(): MapFrameView {
    const { currentSlug } = useWikiLinkContext();
    const { data } = useGetWikiPageV1GuildsMeWikiSlugGet(currentSlug ?? "", { query: { enabled: !!currentSlug } });
    if (!data?.project) return FIRST_VIEW;
    const { coordinates, dimension } = data.project;
    return { ...FIRST_VIEW, x: Math.round(coordinates[0]), z: Math.round(coordinates[2]), layer: dimensionLayer(dimension) };
}

/** A piece of the world map that stays as the writer set it up. New builds and pins do show up in it. */
export function MapBlock(props: PlateElementProps<MapElement>) {
    const { view } = props.element;
    const editor = useEditorRef();
    const readOnly = useReadOnly();
    const isSelected = useSelected();
    const isFocused = useFocused();
    const firstView = useFirstView();
    const [isChoosing, setIsChoosing] = useState(false);

    const dialog = !readOnly && (
        // What is typed in the dialog is not for the page's text
        <div contentEditable={false} onKeyDown={(event) => event.stopPropagation()} onPaste={(event) => event.stopPropagation()}>
            <MapFrameDialog
                view={view ?? firstView}
                open={isChoosing}
                onOpenChange={setIsChoosing}
                onSave={(next) => {
                    editor.tf.setNodes<MapElement>({ view: next }, { at: editor.api.findPath(props.element) });
                    setIsChoosing(false);
                }}
            />
        </div>
    );

    if (!view) {
        if (readOnly) return <PlateElement {...props} className="hidden" />;
        return (
            <PlateElement {...props} className="py-2.5">
                <div contentEditable={false} className="select-none">
                    <AddBlockCard element={props.element} icon={<MapTrifoldIcon />} title="Add a piece of the map">
                        <Button variant="outline" className="font-normal max-lg:h-11" onClick={() => setIsChoosing(true)}>
                            Choose what it shows
                        </Button>
                    </AddBlockCard>
                    {dialog}
                </div>
                {props.children}
            </PlateElement>
        );
    }

    return (
        <MediaToolbar
            actions={
                <Button size="sm" variant="ghost" onClick={() => setIsChoosing(true)}>
                    Change the map
                </Button>
            }
        >
            <PlateElement {...props} className="py-2.5">
                <figure className="m-0" contentEditable={false}>
                    <MapFrameInPage
                        view={view}
                        className={cn(
                            !readOnly && "[&_a]:pointer-events-none",
                            !readOnly && isSelected && isFocused && "ring-2 ring-ring ring-offset-2 ring-offset-background",
                        )}
                    />
                    <Caption align="center">
                        <CaptionTextarea readOnly={readOnly} placeholder="Write a caption..." />
                    </Caption>
                    {dialog}
                </figure>
                {props.children}
            </PlateElement>
        </MediaToolbar>
    );
}
