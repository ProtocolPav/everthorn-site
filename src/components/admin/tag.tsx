import { cn } from "@/lib/utils.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { toneTint, type Tone } from "./tone.ts";

interface TagProps extends React.ComponentProps<typeof Badge> {
    tone?: Tone;
    /** A small leading icon, e.g. a trend arrow. */
    icon?: React.ReactNode;
    /** A leading dot instead of an icon, e.g. for "Live". */
    dot?: boolean;
}

/** A shadcn Badge in the tint recipe, 20px high. One colour, one meaning. */
function Tag({ tone = "grey", icon, dot = false, className, children, ...props }: TagProps) {
    return (
        <Badge
            data-tone={tone}
            className={cn(
                "h-5 gap-1 rounded-sm border-transparent px-1.5 py-0 text-xs leading-none font-normal",
                toneTint[tone],
                className,
            )}
            {...props}
        >
            {dot && <span data-slot="tag-dot" className="size-1.5 rounded-full bg-current" />}
            {icon}
            {children}
        </Badge>
    );
}

/** A player's role. Staff roles get a tag; members are plain text. */
function RoleTag({ role, className }: { role: string | null | undefined; className?: string }) {
    if (!role) return null;
    if (role === "Community Manager") return <Tag tone="violet" className={className}>{role}</Tag>;
    if (role === "Owner") return <Tag className={cn("text-foreground", className)}>{role}</Tag>;
    return <span data-slot="role" className={cn("text-xs font-light text-muted-foreground", className)}>{role}</span>;
}

export { RoleTag, Tag };
export type { TagProps };
