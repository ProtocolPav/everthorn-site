import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface QuestTypeBadgeProps {
    type: string,
    className?: string
    /** "Story" instead of "Story Quest", for tables and dense rows. */
    short?: boolean
}

type Variants = 'neutral' | 'violet' | 'sky' | 'amber'

const typeConfig: { [k in string]: {variant: Variants, label: string} } = {
    minor: {
        variant: 'neutral' as const,
        label: 'Minor Quest',
    },
    story: {
        variant: 'violet' as const,
        label: 'Story Quest',
    },
    side: {
        variant: 'sky' as const,
        label: 'Side Quest',
    },
    weekly: {
        variant: 'sky' as const,
        label: 'Weekly Quest',
    },
    daily: {
        variant: 'amber' as const,
        label: 'Daily Quest',
    },
}

export function QuestTypeBadge({ type, className, short = false }: QuestTypeBadgeProps) {
    const config = typeConfig[type]

    if (!config) return null

    return (
        <Badge
            variant={config.variant}
            className={cn(
                "backdrop-blur-md bg-background/95 shadow-xl text-[10px] px-1.5 py-0.5 font-semibold tracking-wide gap-1",
                className
            )}
        >
            {short ? config.label.replace(/ Quest$/, "") : config.label}
        </Badge>
    )
}

/** "Story", "Minor", "Weekly": a quest type as a plain word. */
export function questTypeName(type: string): string {
    return typeConfig[type]?.label.replace(/ Quest$/, "") ?? type
}
