import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

interface ToolbarChoiceProps<T extends string> {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}

/** One of a few, in the toolbar of a block. */
export function ToolbarChoice<T extends string>({ label, options, value, onChange }: ToolbarChoiceProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex">
            {options.map((option) => (
                <Button
                    key={option.value}
                    size="sm"
                    variant="ghost"
                    aria-pressed={option.value === value}
                    className={cn("px-2.5 text-muted-foreground", option.value === value && "bg-accent text-foreground dark:bg-accent")}
                    onClick={() => onChange(option.value)}
                >
                    {option.label}
                </Button>
            ))}
        </div>
    );
}
