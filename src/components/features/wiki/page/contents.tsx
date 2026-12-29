import { useState } from "react";
import { CaretDownIcon, ListBulletsIcon } from "@phosphor-icons/react";

import { useOpenHeading } from "@/components/features/wiki/hooks/use-open-heading.ts";
import type { ContentsItem } from "@/components/features/wiki/lib/contents.ts";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import { cn } from "@/lib/utils.ts";

const INDENT = ["pl-4", "pl-8", "pl-12"];

function ContentsLinks({ items, onGo }: { items: ContentsItem[]; onGo?: () => void }) {
    const { open, goTo } = useOpenHeading();
    // Headings without text aren't listed, so the open one can be between two that are.
    const current = items.filter((item) => item.index <= open).at(-1)?.index;

    return (
        <ul className="border-l border-border">
            {items.map((item) => (
                <li key={item.index}>
                    <button
                        type="button"
                        aria-current={item.index === current ? "location" : undefined}
                        onClick={() => {
                            onGo?.();
                            goTo(item.index);
                        }}
                        className={cn(
                            "-ml-px block w-full cursor-pointer border-l border-transparent py-1.5 pr-2 text-left text-sm leading-snug text-muted-foreground transition-colors max-lg:py-2.5",
                            "rounded-r-md outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current]:border-foreground aria-[current]:text-foreground",
                            INDENT[item.depth],
                        )}
                    >
                        {item.text}
                    </button>
                </li>
            ))}
        </ul>
    );
}

/** The page's headings beside its text, with the one being read marked. */
function PageContents({ items }: { items: ContentsItem[] }) {
    return (
        <nav data-slot="page-contents" aria-labelledby="page-contents-title">
            <h2 id="page-contents-title" className="mb-3 font-almendra text-xl leading-tight font-normal [word-spacing:0.1em]">
                On this page
            </h2>
            <ContentsLinks items={items} />
        </nav>
    );
}

/** The same above the text, folded up, where there's no room beside it. */
function FoldedContents({ items, className }: { items: ContentsItem[]; className?: string }) {
    const [isOpen, setOpen] = useState(false);

    return (
        <Collapsible open={isOpen} onOpenChange={setOpen} className={cn("rounded-lg border bg-card", className)}>
            <CollapsibleTrigger className="group flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-lg px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <ListBulletsIcon className="size-4.5 text-muted-foreground" />
                On this page
                <span className="text-[13px] text-muted-foreground">{items.length} parts</span>
                <CaretDownIcon className="ml-auto size-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <nav aria-label="On this page" className="px-4 pt-1 pb-4">
                    <ContentsLinks items={items} onGo={() => setOpen(false)} />
                </nav>
            </CollapsibleContent>
        </Collapsible>
    );
}

export { FoldedContents, PageContents };
