import { getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import { startersFor, type Starter } from "@/components/features/wiki/lib/starters.ts";
import { Button } from "@/components/ui/button.tsx";

interface StarterPagesProps {
    isProject: boolean;
    onChoose: (starter: Starter) => void;
}

/** Layouts to begin with, for as long as the page has no text at all. */
export function StarterPages({ isProject, onChoose }: StarterPagesProps) {
    return (
        <div data-slot="starter-pages" className="space-y-2.5">
            <p className="text-sm text-muted-foreground">Or start with a layout</p>
            <div className="flex flex-wrap gap-2">
                {startersFor(isProject).map((starter) => {
                    const Icon = getCategory(starter.category)?.icon;
                    return (
                        <Button key={starter.id} variant="outline" className="font-normal max-lg:h-11" onClick={() => onChoose(starter)}>
                            {Icon && <Icon />}
                            {starter.label}
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}
