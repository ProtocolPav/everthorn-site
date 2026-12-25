import { SeamlessSelect } from "@/components/common/seamless-select.tsx";
import { WIKI_SORT_OPTIONS, type WikiSort } from "@/components/features/wiki/config/wiki-options.ts";

interface WikiSortMenuProps {
    sort: WikiSort;
    onSortChange: (sort: WikiSort) => void;
}

export function WikiSortMenu({ sort, onSortChange }: WikiSortMenuProps) {
    return (
        <SeamlessSelect
            value={sort}
            options={WIKI_SORT_OPTIONS}
            className="h-9 flex-1 px-3 text-sm font-normal md:w-[176px] md:flex-none"
            onValueChange={(value) => onSortChange(value as WikiSort)}
        />
    );
}
