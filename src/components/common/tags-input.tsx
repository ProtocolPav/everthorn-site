import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { Tag, useTags } from "@/hooks/use-tags.ts";
import {Button} from "@/components/ui/button.tsx";
import {PlusIcon, TagIcon} from "@phosphor-icons/react";
import {knownSpelling, suggestTags} from "@/lib/tag-suggestions.ts";

interface TagsInputProps {
    maxTags: number;
    onChange: (tags: Tag[]) => void;
    className?: string;
    /** Tags to offer, best first. Typing narrows them down. */
    suggestions?: string[];
    suggestionsLabel?: string;
    /** Show the suggestions under the field all the time, instead of over what is below it. */
    inlineSuggestions?: boolean;
    /** One quiet colour for every tag. */
    plain?: boolean;
    defaultTags?: string[]
}

export function TagsInput({
    maxTags,
    onChange,
    className,
    defaultTags = [],
    suggestions = [],
    suggestionsLabel = "Suggestions",
    inlineSuggestions = false,
    plain = false,
}: TagsInputProps) {
    const [inputValue, setInputValue] = useState("");
    const [showSuggestions, setShowSuggestions] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const { tags, addTags, removeTag, removeLastTag, hasReachedMax } = useTags({
        maxTags: maxTags,
        onChange: (tags) => onChange(tags),
        defaultTags: defaultTags.map(
            (t) => ({id: t.trim().toLowerCase(), label: t})
        ),
        ...(plain && { defaultColors: [] }),
    });

    const availableSuggestions = suggestTags(inputValue, suggestions, tags.map((tag) => tag.label));

    const showSuggestionsDropdown = !inlineSuggestions && showSuggestions && availableSuggestions.length > 0 && !hasReachedMax;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setShowSuggestions(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const addLabels = (labels: string[]) => addTags(labels.map((label) => ({ id: label.toLowerCase(), label })));

    const addTyped = () => {
        addLabels([knownSpelling(inputValue, suggestions)]);
        setInputValue("");
    };

    // A comma ends a tag. Read from the text, because phone keyboards don't say which key was pressed.
    const handleTyping = (text: string) => {
        const parts = text.split(",");
        const rest = parts.pop() ?? "";
        const done = parts.map((part) => knownSpelling(part, suggestions)).filter(Boolean);
        if (done.length > 0) addLabels(done);
        setInputValue(parts.length > 0 ? rest.trimStart() : rest);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !inputValue) {
            e.preventDefault();
            removeLastTag();
        }
        if (e.key === "Enter" && inputValue.trim()) {
            e.preventDefault();
            addTyped();
        }
        if (e.key === "Escape") {
            setShowSuggestions(false);
            inputRef.current?.blur();
        }
    };

    const handleSuggestionClick = (label: string) => {
        addLabels([label]);
        setInputValue("");
        // On a phone the keyboard would jump up again after every tap.
        if (!inlineSuggestions) inputRef.current?.focus();
    };

    const field = (
        <div
            ref={containerRef}
            className={cn(
                "w-full relative rounded-lg border border-input bg-background p-1.5 transition-all",
                showSuggestionsDropdown && "rounded-b-none",
                className
            )}
        >
            <div className="flex flex-wrap gap-1.5 items-center">
                <TagIcon className={'ml-1 mr-1 text-muted-foreground'}/>
                {tags.map((tag) => (
                    <span
                        key={tag.id}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium transition-colors",
                            tag.color || "bg-primary/10 text-primary hover:bg-primary/15"
                        )}
                    >
                        {tag.label}
                        <button
                            type="button"
                            onClick={() => removeTag(tag.id)}
                            className="relative rounded-full p-0.5 after:absolute after:-inset-1.5 hover:bg-black/10 dark:hover:bg-white/20 transition-colors"
                            aria-label={`Remove ${tag.label}`}
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}
                <input
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => handleTyping(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => {
                        // A tag someone typed but didn't confirm counts too.
                        if (inlineSuggestions && inputValue.trim()) addTyped();
                    }}
                    aria-label="Add a tag"
                    enterKeyHint="done"
                    placeholder={hasReachedMax ? "Max tags reached" : "Add tag..."}
                    disabled={hasReachedMax}
                    className="flex-1 bg-transparent px-2 py-1 text-sm max-md:text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed min-w-[120px]"
                />
            </div>

            {showSuggestionsDropdown && (
                <div className="absolute -left-px -right-px top-full z-50 border border-input border-t-transparent bg-muted p-1.5 rounded-b-lg shadow-lg animate-in slide-in-from-top-1 duration-200">
                    <p className="text-xs font-medium text-muted-foreground mb-2 px-1">
                        {suggestionsLabel}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {availableSuggestions.map((suggestion) => (
                            <Button
                                type="button"
                                variant={'outline'}
                                size={'sm'}
                                key={suggestion}
                                onClick={() => handleSuggestionClick(suggestion)}
                            >
                                {suggestion}
                            </Button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );

    if (!inlineSuggestions) return field;

    return (
        <div className="space-y-2.5">
            {field}
            {availableSuggestions.length > 0 && !hasReachedMax && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-0.5 text-xs text-muted-foreground">{suggestionsLabel}</span>
                    {availableSuggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            // Keeps what was typed from being added as a tag of its own first.
                            onPointerDown={(event) => event.preventDefault()}
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-dashed px-2 text-[13px] text-foreground/85 outline-none transition-colors hover:border-solid hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 max-lg:h-9 max-lg:px-3"
                        >
                            <PlusIcon className="size-3" />
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
