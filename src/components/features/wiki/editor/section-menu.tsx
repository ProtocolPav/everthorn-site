import { CaretDownIcon, CheckIcon, LockKeyIcon } from "@phosphor-icons/react";

import { Tag } from "@/components/admin/tag.tsx";
import { categoryTextColour, getAssignableCategories, getCategory, type CategoryOption } from "@/components/features/wiki/config/wiki-options.ts";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { cn } from "@/lib/utils.ts";

/** The page's section tag, which opens the list of sections to move it to. Staff see which ones only they get. */
export function SectionMenu({ category, isStaff, onChange }: { category: string; isStaff: boolean; onChange: (category: string) => void }) {
    const chosen = getCategory(category);
    const Icon = chosen?.icon;
    const options = getAssignableCategories(isStaff);
    const staffOptions = options.filter((option) => option.adminOnly);

    const item = (option: CategoryOption) => {
        const OptionIcon = option.icon;
        return (
            <DropdownMenuItem key={option.slug} onSelect={() => onChange(option.slug)} className="h-9 gap-2.5 max-lg:h-11">
                {OptionIcon && <OptionIcon weight="duotone" className={cn("size-4.5", categoryTextColour(option))} />}
                {option.label}
                {option.slug === chosen?.slug && <CheckIcon weight="bold" className="ml-auto size-3.5" />}
            </DropdownMenuItem>
        );
    };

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
                {options.filter((option) => !option.adminOnly).map(item)}
                {staffOptions.length > 0 && (
                    <DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel className="flex items-center gap-1.5 pt-1.5 pb-1 text-xs font-normal text-muted-foreground">
                            <LockKeyIcon className="size-3.5" />
                            Only staff can choose
                        </DropdownMenuLabel>
                        {staffOptions.map(item)}
                    </DropdownMenuGroup>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
