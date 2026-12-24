import React from "react";
import { EyedropperIcon } from "@phosphor-icons/react";

import { REGION_COLOURS } from "@/components/features/map/config/region-colours.ts";
import { MOST_WANDER, REGION_LOOKS } from "@/components/features/map/config/region-looks.ts";
import { EditorButton } from "@/components/features/map/editor/editor-parts.tsx";
import { Amount, Choices } from "@/components/features/map/editor/region-fields.tsx";
import type { RegionDraft } from "@/components/features/map/hooks/use-region-draft.ts";
import type { Region, RegionStyle } from "@/components/features/map/types";
import { cn } from "@/lib/utils.ts";

const LINES: { value: RegionStyle["line"]; label: string }[] = [
    { value: "solid", label: "Solid" },
    { value: "double", label: "Double" },
    { value: "dashed", label: "Dashed" },
    { value: "dotted", label: "Dotted" },
    { value: "none", label: "None" },
];
const FILLS: { value: RegionStyle["fill"]; label: string }[] = [
    { value: "glow", label: "Glow" },
    { value: "edge", label: "Edge" },
    { value: "plain", label: "Plain" },
    { value: "striped", label: "Stripes" },
    { value: "crossed", label: "Crossed" },
    { value: "dotted", label: "Dots" },
    { value: "none", label: "None" },
];

/** The same but for the colour of the border, which a look doesn't set. */
const sameLook = (a: RegionStyle, b: RegionStyle) =>
    a.line === b.line && a.width === b.width && a.fill === b.fill && a.strength === b.strength && a.wander === b.wander;

const labelOf = (options: { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label ?? "Custom";

/** What a region's look is set to, in words. */
export function describeLook({ color, style }: Region) {
    return {
        colour: labelOf(REGION_COLOURS, color),
        style: REGION_LOOKS.find((look) => sameLook(look.style, style))?.label ?? "Custom",
        border: labelOf(LINES, style.line),
        fill: labelOf(FILLS, style.fill),
    };
}

const SWATCH = "h-6 w-full cursor-pointer touch-manipulation rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white/70 pointer-coarse:h-8";
const PICKED = "ring-2 ring-white ring-inset inset-ring-4 inset-ring-black/70";

const WAVY = "M8 10 Q22 4 36 7 T76 6 Q71 17 77 27 T70 41 Q52 38 38 42 T11 40 Q15 27 8 10Z";
const STRAIGHT = "M9 8 L74 5 L77 40 L14 42Z";
/** A piece of land in a look. */
function LookPicture({ style, color }: { style: RegionStyle; color: string }) {
    const id = React.useId();
    const isPattern = style.fill === "striped" || style.fill === "crossed" || style.fill === "dotted";
    const line = style.line_color ?? color;
    const path = style.wander > 0 ? WAVY : STRAIGHT;
    return (
        <svg viewBox="0 0 84 48" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full *:[vector-effect:non-scaling-stroke]">
            <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                {style.fill === "dotted" ? <circle cx="3.5" cy="3.5" r="1.4" fill={color} /> : <rect width="2.2" height="7" fill={color} />}
                {style.fill === "crossed" && <rect width="7" height="2.2" fill={color} />}
            </pattern>
            <clipPath id={`${id}-land`}>
                <path d={path} />
            </clipPath>
            {style.fill !== "none" && style.fill !== "edge" && (
                <path d={path} fill={isPattern ? `url(#${id})` : color} fillOpacity={Math.min(1, (isPattern ? 0.65 : 0.3) * style.strength)} />
            )}
            {(style.fill === "edge" || style.fill === "glow") && (
                <path d={path} clipPath={`url(#${id}-land)`} fill="none" stroke={color} strokeWidth="11" strokeOpacity={Math.min(1, 0.35 * style.strength)} />
            )}
            {style.line !== "none" && (
                <path
                    d={path}
                    fill="none"
                    stroke={line}
                    strokeWidth={style.line === "double" ? style.width * 2.5 : style.width}
                    strokeLinecap={style.line === "dotted" ? "round" : undefined}
                    strokeDasharray={style.line === "dashed" ? "6 4" : style.line === "dotted" ? `0 ${style.width * 2}` : undefined}
                />
            )}
            {style.line === "double" && <path d={path} fill="none" stroke="black" strokeWidth={style.width * 0.9} />}
        </svg>
    );
}

interface ColourWellProps {
    label: string;
    value: string;
    isPicked: boolean;
    onPreview: (colour: string) => void;
    onCommit: () => void;
    className?: string;
}

/** Any colour, from the browser's own picker. */
function ColourWell({ label, value, isPicked, onPreview, onCommit, className }: ColourWellProps) {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const latest = React.useRef(onCommit);
    latest.current = onCommit;
    React.useEffect(() => {
        // React's onChange fires for every colour on the way. The browser's own fires once, at the end
        const input = inputRef.current;
        const handleChange = () => latest.current();
        input?.addEventListener("change", handleChange);
        return () => input?.removeEventListener("change", handleChange);
    }, []);
    return (
        <label
            title={label}
            style={{ backgroundColor: isPicked ? value : undefined }}
            className={cn(SWATCH, "relative grid place-items-center bg-white/8 text-white hover:bg-white/15 has-focus-visible:ring-2 has-focus-visible:ring-white/70", isPicked && PICKED, className)}
        >
            <EyedropperIcon weight="bold" className="size-3.5 drop-shadow-[0_0_2px_black]" />
            <input
                ref={inputRef}
                type="color"
                aria-label={label}
                value={value}
                onChange={(event) => onPreview(event.target.value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
        </label>
    );
}

export function ColourSection({ draft: { color }, preview, commit, change }: RegionDraft) {
    return (
        <div className="grid grid-cols-8 gap-1">
            {REGION_COLOURS.map(({ value, label }) => (
                <button
                    key={value}
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-pressed={color === value}
                    onClick={() => change({ color: value })}
                    style={{ backgroundColor: value }}
                    className={cn(SWATCH, color === value && PICKED)}
                />
            ))}
            <ColourWell
                label="Another colour"
                value={color}
                isPicked={!REGION_COLOURS.some(({ value }) => value === color)}
                onPreview={(next) => preview({ color: next })}
                onCommit={commit}
            />
        </div>
    );
}

/** Whole looks to start from. The one that's picked is named in the section's own line. */
export function StyleSection({ draft: { style, color }, change }: RegionDraft) {
    return (
        <div className="grid grid-cols-4 gap-1">
            {REGION_LOOKS.map((look) => {
                // A border colour of its own is kept
                const shown = { ...look.style, line_color: style.line_color };
                return (
                    <button
                        key={look.id}
                        type="button"
                        aria-label={look.label}
                        title={look.label}
                        aria-pressed={sameLook(look.style, style)}
                        onClick={() => change({ style: shown })}
                        className="relative h-10 cursor-pointer touch-manipulation overflow-hidden rounded-md bg-black/30 outline-none hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-white/70 aria-pressed:ring-2 aria-pressed:ring-white"
                    >
                        <LookPicture style={shown} color={color} />
                    </button>
                );
            })}
        </div>
    );
}

export function BorderSection({ draft: { style, color }, preview, commit, change }: RegionDraft) {
    const restyled = (changes: Partial<RegionStyle>) => ({ style: { ...style, ...changes } });
    return (
        <>
            <Choices label="Line" value={style.line} options={LINES} onChange={(line) => change(restyled({ line }))} className="grid-cols-5" />
            <div>
                <Amount
                    label="Wander"
                    shown={style.wander === 0 ? "Straight" : `${style.wander} blocks`}
                    value={style.wander}
                    min={0}
                    max={MOST_WANDER}
                    step={2}
                    onPreview={(wander) => preview(restyled({ wander }))}
                    onCommit={commit}
                />
                {style.line !== "none" && (
                    <Amount
                        label="Thickness"
                        shown={`${style.width} px`}
                        value={style.width}
                        min={1}
                        max={8}
                        step={1}
                        onPreview={(width) => preview(restyled({ width }))}
                        onCommit={commit}
                    />
                )}
            </div>
            {style.line !== "none" && (
                <div role="group" aria-label="Border colour" className="grid grid-cols-2 gap-1">
                    <EditorButton
                        aria-pressed={style.line_color === null}
                        onClick={() => change(restyled({ line_color: null }))}
                        className="h-7 rounded-md px-0 pointer-coarse:h-9"
                    >
                        Region colour
                    </EditorButton>
                    <ColourWell
                        label="Another border colour"
                        value={style.line_color ?? color}
                        isPicked={style.line_color !== null}
                        onPreview={(line_color) => preview(restyled({ line_color }))}
                        onCommit={commit}
                        className="h-7 pointer-coarse:h-9"
                    />
                </div>
            )}
        </>
    );
}

export function FillSection({ draft: { style }, preview, commit, change }: RegionDraft) {
    const restyled = (changes: Partial<RegionStyle>) => ({ style: { ...style, ...changes } });
    return (
        <>
            <Choices label="Fill" value={style.fill} options={FILLS} onChange={(fill) => change(restyled({ fill }))} className="grid-cols-4" />
            {style.fill !== "none" && (
                <Amount
                    label="Strength"
                    shown={`${Math.round(style.strength * 100)}%`}
                    value={style.strength}
                    min={0.2}
                    max={3}
                    step={0.1}
                    onPreview={(strength) => preview(restyled({ strength }))}
                    onCommit={commit}
                />
            )}
        </>
    );
}
