import { useState } from "react";

export interface Tag {
    id: string;
    label: string;
    color?: string;
}

interface UseTagsProps {
    onChange?: (tags: Tag[]) => void;
    defaultTags?: Tag[];
    maxTags?: number;
    defaultColors?: string[];
}

export function useTags({
    onChange,
    defaultTags = [],
    maxTags = 10,
    defaultColors = [
        "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
        "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
        "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
        "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    ],
}: UseTagsProps = {}) {
    const [tags, setTags] = useState<Tag[]>(defaultTags);

    function addTags(added: Tag[]) {
        const newTags = [...tags];
        for (const tag of added) {
            if (newTags.length >= maxTags) break;
            if (newTags.some((t) => t.id === tag.id)) continue;
            newTags.push({ ...tag, color: tag.color || defaultColors[newTags.length % defaultColors.length] });
        }
        if (newTags.length === tags.length) return;

        setTags(newTags);
        onChange?.(newTags);
        return newTags;
    }

    function addTag(tag: Tag) {
        return addTags([tag]);
    }

    function removeTag(tagId: string) {
        const newTags = tags.filter((t) => t.id !== tagId);
        setTags(newTags);
        onChange?.(newTags);
        return newTags;
    }

    function removeLastTag() {
        if (tags.length === 0) return;
        return removeTag(tags[tags.length - 1].id);
    }

    return {
        tags,
        setTags,
        addTag,
        addTags,
        removeTag,
        removeLastTag,
        hasReachedMax: tags.length >= maxTags,
    };
}