import { useId, useState } from "react";
import { SpinnerIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";

interface LinkFormProps {
    label: string;
    placeholder: string;
    /** What is wrong with a link, or null when it can be used. */
    check: (link: string) => string | null | Promise<string | null>;
    onChange: (link: string) => void;
}

/** A field for a link that is checked before it's used. */
function LinkForm({ label, placeholder, check, onChange }: LinkFormProps) {
    const id = useId();
    const [link, setLink] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [isChecking, setIsChecking] = useState(false);

    const useLink = async (event: React.FormEvent) => {
        event.preventDefault();
        const url = link.trim();
        setIsChecking(true);
        const wrong = await check(url);
        setIsChecking(false);
        setProblem(wrong);
        if (!wrong) onChange(url);
    };

    return (
        <form data-slot="link-form" onSubmit={useLink} className="space-y-2">
            <div className="flex gap-2">
                <Input
                    aria-label={label}
                    aria-invalid={!!problem}
                    aria-describedby={problem ? id : undefined}
                    inputMode="url"
                    placeholder={placeholder}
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

export { LinkForm };
