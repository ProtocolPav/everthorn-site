/** Colours to pick from, by hue. A region can also have any other one. */
export const REGION_COLOURS = [
    { value: "#e11d48", label: "Crimson" },
    { value: "#dc2626", label: "Red" },
    { value: "#ea580c", label: "Orange" },
    { value: "#f59e0b", label: "Amber" },
    { value: "#facc15", label: "Yellow" },
    { value: "#a3e635", label: "Lime" },
    { value: "#65a30d", label: "Olive" },
    { value: "#10b981", label: "Emerald" },
    { value: "#0f766e", label: "Teal" },
    { value: "#22d3ee", label: "Aqua" },
    { value: "#0891b2", label: "Cyan" },
    { value: "#2563eb", label: "Blue" },
    { value: "#4f46e5", label: "Indigo" },
    { value: "#7c3aed", label: "Violet" },
    { value: "#c4b5fd", label: "Lavender" },
    { value: "#c026d3", label: "Purple" },
    { value: "#d41788", label: "Magenta" },
    { value: "#f9a8d4", label: "Pink" },
    { value: "#92400e", label: "Brown" },
    { value: "#d6b27c", label: "Sand" },
    { value: "#f8fafc", label: "White" },
    { value: "#64748b", label: "Slate" },
    { value: "#1f2937", label: "Charcoal" },
];

/** A colour for a new region. Regions added one after another look nothing alike. */
export function nextRegionColour(count: number): string {
    return REGION_COLOURS[(count * 7) % REGION_COLOURS.length].value;
}
