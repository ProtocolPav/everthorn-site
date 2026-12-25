import { MagnifyingGlassIcon, XCircleIcon } from "@phosphor-icons/react";

import { useUrlSearchText } from "@/hooks/use-url-search-text.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";

interface WikiSearchBoxProps {
    ref?: React.Ref<HTMLInputElement>;
    query: string;
    onSearch: (query: string) => void;
    /** Enter: the results are already there, so go and look at them. */
    onSubmit: () => void;
}

export function WikiSearchBox({ ref, query, onSearch, onSubmit }: WikiSearchBoxProps) {
    const [text, setText] = useUrlSearchText(query, onSearch, 200);

    return (
        <form
            role="search"
            data-slot="wiki-search-box"
            className="relative max-w-xl min-w-[min(100%,18rem)] flex-1"
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
            }}
        >
            <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-[oklch(0.44_0.14_52)] dark:text-[oklch(0.72_0.12_60)]" />
            <Input
                ref={ref}
                type="text"
                enterKeyHint="search"
                aria-label="Search the wiki"
                placeholder="Search pages, tags and people"
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="h-12 rounded-xl border-[oklch(0.44_0.14_52)]/30 bg-background/60 pr-12 pl-12 text-base md:text-base dark:border-[oklch(0.72_0.12_60)]/30 dark:bg-black/35"
            />
            {text && (
                <Button
                    type="button"
                    variant="invisible"
                    size="icon"
                    aria-label="Clear the search"
                    onClick={() => {
                        setText("", true);
                        onSearch("");
                    }}
                    className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
                >
                    <XCircleIcon weight="fill" className="size-5" />
                </Button>
            )}
        </form>
    );
}
