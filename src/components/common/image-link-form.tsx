import { useId, useState } from "react";
import { SpinnerIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { NOT_AN_IMAGE_LINK, imageLinkProblem, loadsAsImage } from "@/lib/images.ts";

/** An image from a link, which has to load as an image before it's used. */
function ImageLinkForm({ onChange }: { onChange: (link: string) => void }) {
    const id = useId();
    const [link, setLink] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [isChecking, setIsChecking] = useState(false);

    const useLink = async (event: React.FormEvent) => {
        event.preventDefault();
        const url = link.trim();
        const wrong = imageLinkProblem(url);
        if (wrong) return setProblem(wrong);

        setIsChecking(true);
        const loads = await loadsAsImage(url);
        setIsChecking(false);
        if (loads) onChange(url);
        else setProblem(NOT_AN_IMAGE_LINK);
    };

    return (
        <form data-slot="image-link-form" onSubmit={useLink} className="space-y-2">
            <div className="flex gap-2">
                <Input
                    aria-label="Link to an image"
                    aria-invalid={!!problem}
                    aria-describedby={problem ? id : undefined}
                    inputMode="url"
                    placeholder="Paste a link to one"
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

export { ImageLinkForm };
