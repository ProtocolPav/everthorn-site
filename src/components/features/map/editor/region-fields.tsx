import React from "react";

import { Slider } from "@/components/ui/slider.tsx";
import { EditorButton } from "@/components/features/map/editor/editor-parts.tsx";
import { cn } from "@/lib/utils.ts";

export function Hint({ children }: { children: React.ReactNode }) {
    return <p className="px-1 text-xs leading-4 text-pretty text-white/70">{children}</p>;
}

interface PanelSectionProps {
    label: string;
    /** What it's set to, readable without opening it. */
    value: React.ReactNode;
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}

/** A line with a setting and its value, which opens to change it. */
export function PanelSection({ label, value, isOpen, onToggle, children }: PanelSectionProps) {
    const contentId = React.useId();
    const ref = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        if (isOpen) ref.current?.scrollIntoView({ block: "nearest" });
    }, [isOpen]);
    return (
        <div ref={ref} data-slot="map-panel-section" className={cn("shrink-0 rounded-lg transition-colors duration-150", isOpen && "bg-white/8")}>
            <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? contentId : undefined}
                onClick={onToggle}
                className="flex h-8 w-full cursor-pointer touch-manipulation items-center justify-between gap-3 rounded-lg px-2.5 text-xs text-white outline-none hover:bg-white/8 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset pointer-coarse:h-10"
            >
                <span className="font-minecraft-seven">{label}</span>
                <span className="flex min-w-0 items-center gap-1.5 truncate text-white/70">{value}</span>
            </button>
            {isOpen && (
                <div id={contentId} role="group" aria-label={label} className="flex flex-col gap-2 px-1.5 pt-0.5 pb-2">
                    {children}
                </div>
            )}
        </div>
    );
}

interface AmountProps {
    label: string;
    /** How the value reads, e.g. "16 blocks". */
    shown: string;
    value: number;
    min: number;
    max: number;
    step: number;
    onPreview: (value: number) => void;
    onCommit: () => void;
}

/** A slider on one line. It saves when it's let go. */
export function Amount({ label, shown, value, onPreview, onCommit, ...range }: AmountProps) {
    const labelId = React.useId();
    return (
        <div className="flex h-6 items-center gap-2 px-1 text-xs text-white/70 pointer-coarse:h-8">
            <span id={labelId} className="w-14 shrink-0">
                {label}
            </span>
            <Slider
                aria-labelledby={labelId}
                value={[value]}
                onValueChange={([next]) => onPreview(next)}
                onValueCommit={onCommit}
                className="[&_[data-slot=slider-range]]:bg-white [&_[data-slot=slider-track]]:bg-white/20"
                {...range}
            />
            <span className="w-14 shrink-0 text-right tabular-nums">{shown}</span>
        </div>
    );
}

interface ChoicesProps<T extends string> {
    label: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    /** Its columns, as a class. */
    className: string;
}

/** A few options, all in view. */
export function Choices<T extends string>({ label, value, options, onChange, className }: ChoicesProps<T>) {
    return (
        <div role="group" aria-label={label} className={cn("grid gap-1", className)}>
            {options.map((option) => (
                <EditorButton
                    key={option.value}
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className="h-7 min-w-0 rounded-md px-0 pointer-coarse:h-9"
                >
                    {option.label}
                </EditorButton>
            ))}
        </div>
    );
}
