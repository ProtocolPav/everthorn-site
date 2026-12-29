import { useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils.ts";
import { Button } from "@/components/ui/button.tsx";
import { Sheet, SheetTrigger } from "@/components/ui/sheet.tsx";
import { WikiBottomSheet } from "@/components/features/wiki/bottom-sheet.tsx";
import type { WikiSectionsProps } from "@/components/features/wiki/category-tabs.tsx";
import { openSection, wikiSections } from "@/components/features/wiki/lib/sections.ts";

/** The sections on a phone or tablet: a button that says which one is open, and opens all of them at once. */
export function WikiSectionPicker({ active, onChoose, counts }: WikiSectionsProps) {
    const [isOpen, setIsOpen] = useState(false);
    const current = openSection(active);
    const countOf = (slug?: string) => (slug && counts && slug !== "drafts" ? (counts[slug] ?? 0) : undefined);

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
                <Button variant="outline" className="h-10 min-w-0 flex-1 justify-start px-3 font-normal md:max-w-72 lg:hidden">
                    <span className="sr-only">Section:</span>
                    <current.icon weight="fill" className={cn("size-4.5", current.colour)} />
                    <span className="truncate">{current.label}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{countOf(active)}</span>
                    <CaretDownIcon className="ml-auto size-3.5 text-muted-foreground" />
                </Button>
            </SheetTrigger>
            <WikiBottomSheet title="Sections">
                <div className="grid grid-cols-2 gap-2 overflow-y-auto px-5 pt-0.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:grid-cols-4">
                    {wikiSections(active).map(({ slug, label, icon: Icon, colour }) => {
                        const isActive = slug === active;
                        const count = countOf(slug);

                        return (
                            <button
                                key={label}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => {
                                    setIsOpen(false);
                                    onChoose(slug);
                                }}
                                className={cn(
                                    "flex h-12 cursor-pointer items-center gap-2.5 rounded-lg px-3.5 text-[15px] outline-none transition-[background-color,scale] active:scale-97 focus-visible:ring-2 focus-visible:ring-ring",
                                    isActive ? "bg-muted ring-1 ring-foreground/20 ring-inset" : "bg-row text-foreground/85 hover:bg-row-live",
                                )}
                            >
                                <span className={cn("flex min-w-0 items-center gap-2.5", count === 0 && !isActive && "opacity-50")}>
                                    <Icon weight={isActive ? "fill" : "regular"} className={cn("size-5 shrink-0", colour)} />
                                    <span className="truncate">{label}</span>
                                </span>
                                <span className="ml-auto text-[13px] text-muted-foreground tabular-nums">{count}</span>
                            </button>
                        );
                    })}
                </div>
            </WikiBottomSheet>
        </Sheet>
    );
}
