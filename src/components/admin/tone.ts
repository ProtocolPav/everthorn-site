/**
 * The status and data colours of the admin design language, each with one
 * meaning (see docs/design/admin.md, Colour). Class strings are written out in
 * full so Tailwind can find them.
 */
export type Tone =
    | "green"
    | "red"
    | "amber"
    | "sky"
    | "violet"
    | "pink"
    | "yellow"
    | "grey"
    | "patron"
    /** Project statuses, in the colours of the map's project pins. */
    | "project-ongoing"
    | "project-completed"
    | "project-available";

/** Full-strength text and icon colour. */
export const toneText: Record<Tone, string> = {
    green: "text-green-500",
    red: "text-red-500",
    amber: "text-amber-500",
    sky: "text-sky-500",
    violet: "text-violet-400",
    pink: "text-pink-500",
    yellow: "text-yellow-500",
    grey: "text-muted-foreground",
    patron: "text-patron",
    "project-ongoing": "text-project-ongoing",
    "project-completed": "text-project-completed",
    "project-available": "text-project-available",
};

/** The tint recipe: the colour at 10% behind full-strength text. */
export const toneTint: Record<Tone, string> = {
    green: "bg-green-500/10 text-green-500",
    red: "bg-red-500/10 text-red-500",
    amber: "bg-amber-500/10 text-amber-500",
    sky: "bg-sky-500/10 text-sky-500",
    violet: "bg-violet-400/10 text-violet-400",
    pink: "bg-pink-500/10 text-pink-500",
    yellow: "bg-yellow-500/10 text-yellow-500",
    grey: "bg-muted text-muted-foreground",
    patron: "bg-patron/10 text-patron",
    "project-ongoing": "bg-project-ongoing/10 text-project-ongoing",
    "project-completed": "bg-project-completed/10 text-project-completed",
    "project-available": "bg-project-available/10 text-project-available",
};

/** Solid fill, for bars, segments and dots. */
export const toneFill: Record<Tone, string> = {
    green: "bg-green-500",
    red: "bg-red-500",
    amber: "bg-amber-500",
    sky: "bg-sky-500",
    violet: "bg-violet-400",
    pink: "bg-pink-500",
    yellow: "bg-yellow-500",
    grey: "bg-muted-foreground/40",
    patron: "bg-patron",
    "project-ongoing": "bg-project-ongoing",
    "project-completed": "bg-project-completed",
    "project-available": "bg-project-available",
};

/** Indicator colour for a shadcn Progress, set from its root. */
export const toneProgress: Record<Tone, string> = {
    green: "[&>[data-slot=progress-indicator]]:bg-green-500",
    red: "[&>[data-slot=progress-indicator]]:bg-red-500",
    amber: "[&>[data-slot=progress-indicator]]:bg-amber-500",
    sky: "[&>[data-slot=progress-indicator]]:bg-sky-500",
    violet: "[&>[data-slot=progress-indicator]]:bg-violet-400",
    pink: "[&>[data-slot=progress-indicator]]:bg-pink-500",
    yellow: "[&>[data-slot=progress-indicator]]:bg-yellow-500",
    grey: "[&>[data-slot=progress-indicator]]:bg-muted-foreground",
    patron: "[&>[data-slot=progress-indicator]]:bg-patron",
    "project-ongoing": "[&>[data-slot=progress-indicator]]:bg-project-ongoing",
    "project-completed": "[&>[data-slot=progress-indicator]]:bg-project-completed",
    "project-available": "[&>[data-slot=progress-indicator]]:bg-project-available",
};

/** Quest types: Story violet, Weekly yellow, Side sky, Daily pink, Minor grey. */
export function questTypeTone(type: string | null | undefined): Tone {
    switch (type) {
        case "story":
            return "violet";
        case "weekly":
            return "yellow";
        case "side":
            return "sky";
        case "daily":
            return "pink";
        default:
            return "grey";
    }
}

/** Project statuses in the map pins' colours; Pending stays amber (waiting on you), the rest grey. */
export function projectStatusTone(status: string | null | undefined): Tone {
    switch (status) {
        case "pending":
            return "amber";
        case "ongoing":
            return "project-ongoing";
        case "completed":
            return "project-completed";
        case "abandoned":
            return "project-available";
        default:
            return "grey";
    }
}
