import { useId, useRef, useState } from "react";
import { ImageIcon, SpinnerIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";

import { EditorPanel, PanelPart } from "@/components/features/wiki/editor/panel.tsx";
import { COVER_TYPES, coverLinkProblem, loadsAsImage } from "@/components/features/wiki/lib/cover-image.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";

interface CoverMenuProps {
    cover: string | null;
    onChange: (cover: string | null) => void;
    onUpload: (file: File) => void;
    isUploading: boolean;
    /** How far the upload is, in percent. */
    progress: number;
}

const NOT_AN_IMAGE = "That link doesn't lead to an image. Right-click the picture itself and choose “Copy image address”.";

/** A cover from a link, which has to load as an image before it goes on the page. */
function CoverLink({ onChange }: { onChange: (cover: string) => void }) {
    const id = useId();
    const [link, setLink] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [isChecking, setIsChecking] = useState(false);

    const useLink = async (event: React.FormEvent) => {
        event.preventDefault();
        const url = link.trim();
        const wrong = coverLinkProblem(url);
        if (wrong) return setProblem(wrong);

        setIsChecking(true);
        const loads = await loadsAsImage(url);
        setIsChecking(false);
        if (loads) onChange(url);
        else setProblem(NOT_AN_IMAGE);
    };

    return (
        <form onSubmit={useLink} className="space-y-2">
            <div className="flex gap-2">
                <Input
                    aria-label="Link to an image"
                    aria-invalid={!!problem}
                    aria-describedby={problem ? id : undefined}
                    inputMode="url"
                    placeholder="https://"
                    value={link}
                    onChange={(event) => {
                        setLink(event.target.value);
                        setProblem(null);
                    }}
                    className="max-lg:h-11"
                />
                <Button type="submit" variant="outline" disabled={!link.trim() || isChecking} className="font-normal max-lg:h-11">
                    {isChecking && <SpinnerIcon className="animate-spin" />}
                    {isChecking ? "Checking" : "Use link"}
                </Button>
            </div>
            {problem && (
                <p id={id} role="alert" className="text-[13px] leading-snug text-destructive">
                    {problem}
                </p>
            )}
        </form>
    );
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
                    accept={COVER_TYPES.join(",")}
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
                <CoverLink onChange={choose} />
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
