import { useRef, useState } from "react";
import { ImageIcon, SpinnerIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";

import { ImageLinkForm } from "@/components/common/image-link-form.tsx";
import { EditorPanel, PanelPart } from "@/components/features/wiki/editor/panel.tsx";
import { Button } from "@/components/ui/button.tsx";
import { IMAGE_TYPES } from "@/lib/images.ts";

interface CoverMenuProps {
    cover: string | null;
    onChange: (cover: string | null) => void;
    onUpload: (file: File) => void;
    isUploading: boolean;
    /** How far the upload is, in percent. */
    progress: number;
}

/** The button on the cover, with the ways to change it. */
export function CoverMenu({ cover, onChange, onUpload, isUploading, progress }: CoverMenuProps) {
    const [open, setOpen] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);

    const choose = (next: string | null) => {
        onChange(next);
        setOpen(false);
    };

    return (
        <EditorPanel
            title={cover ? "Change the cover" : "Add a cover"}
            open={open}
            onOpenChange={setOpen}
            className="w-96"
            trigger={
                <Button variant="outline" disabled={isUploading} className="bg-background/85 font-normal hover:bg-background max-lg:h-10 dark:bg-background/85 dark:hover:bg-background">
                    {isUploading ? <SpinnerIcon className="animate-spin" /> : <ImageIcon />}
                    {isUploading ? `Uploading ${progress}%` : cover ? "Change cover" : "Add a cover"}
                </Button>
            }
        >
            <div className="space-y-2">
                <Button className="h-10 w-full font-normal max-lg:h-11" onClick={() => fileInput.current?.click()}>
                    <UploadSimpleIcon />
                    Upload an image
                </Button>
                <p className="text-[13px] leading-snug text-muted-foreground">
                    PNG, JPG, WebP or GIF.<span className="max-lg:hidden"> You can also drop one onto the cover.</span>
                </p>
                <input
                    ref={fileInput}
                    type="file"
                    accept={IMAGE_TYPES.join(",")}
                    className="hidden"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setOpen(false);
                        onUpload(file);
                    }}
                />
            </div>
            <PanelPart title="Or use a link">
                <ImageLinkForm onChange={choose} />
            </PanelPart>
            {cover && (
                <Button variant="ghost" className="-ml-3 font-normal text-muted-foreground max-lg:h-11" onClick={() => choose(null)}>
                    <TrashIcon />
                    Remove the cover
                </Button>
            )}
        </EditorPanel>
    );
}
