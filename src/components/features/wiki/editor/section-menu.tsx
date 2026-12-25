import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";

import { Tag } from "@/components/admin/tag.tsx";
import { categoryTextColour, getAssignableCategories, getCategory } from "@/components/features/wiki/config/wiki-options.ts";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { cn } from "@/lib/utils.ts";

/** The page's section tag, which opens the list of sections to move it to. */
export function SectionMenu({ category, isStaff, onChange }: { category: string; isStaff: boolean; onChange: (category: string) => void }) {
    const chosen = getCategory(category);
    const Icon = chosen?.icon;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={`Section: ${chosen?.label ?? category}. Change it`}
                className="relative inline-flex cursor-pointer rounded-sm bg-row outline-none transition-[filter] after:absolute after:-inset-2.5 hover:brightness-125 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
                <Tag className={cn("h-7 gap-1.5 px-2.5 text-[13px]", chosen?.tint)} icon={Icon && <Icon weight="bold" className="size-3.5" />}>
                    {chosen?.label ?? category}
                    <CaretDownIcon weight="bold" className="size-3" />
                </Tag>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={8} className="w-52">
                {getAssignableCategories(isStaff).map((option) => {
                    const OptionIcon = option.icon;
                    return (
                        <DropdownMenuItem key={option.slug} onSelect={() => onChange(option.slug)} className="h-9 gap-2.5 max-lg:h-11">
                            {OptionIcon && <OptionIcon weight="duotone" className={cn("size-4.5", categoryTextColour(option))} />}
                            {option.label}
                            {option.slug === chosen?.slug && <CheckIcon weight="bold" className="ml-auto size-3.5" />}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
