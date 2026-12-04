import * as React from "react"
import { CalendarDotsIcon, CheckIcon } from "@phosphor-icons/react"

import { cn } from "@/lib/utils"
import type { EventScheduleStep } from "@/config/events.ts"

type StepState = "done" | "open" | "upcoming"

function getStepState(step: EventScheduleStep, now: Date): StepState {
    if (now < step.opens) return "upcoming"
    if (step.closes && now >= step.closes) return "done"
    return "open"
}

function formatDay(date: Date) {
    return {
        month: date.toLocaleDateString("en-US", { month: "short" }),
        day: date.toLocaleDateString("en-US", { day: "numeric" }),
    }
}

function formatMoment(date: Date, dateOnly?: boolean) {
    return date.toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        ...(dateOnly ? {} : { hour: "numeric", minute: "2-digit" }),
    })
}

interface EventScheduleProps extends React.ComponentProps<"section"> {
    steps: EventScheduleStep[]
    title?: string
}

function EventSchedule({ steps, title = "Schedule", className, ...props }: EventScheduleProps) {
    const now = new Date()

    return (
        <section data-slot="event-schedule" className={cn(className)} {...props}>
            <div className="flex items-center gap-2.5 mb-2">
                <CalendarDotsIcon className="h-5 w-5 text-primary" weight="duotone"/>
                <h2 className="text-xl font-bold">{title}</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">Times are shown in your time zone.</p>

            <ol data-slot="event-schedule-list" className="relative">
                {steps.map((step, index) => {
                    const state = getStepState(step, now)
                    const closes = step.closes
                    const { month, day } = formatDay(step.opens)
                    const isLast = index === steps.length - 1

                    return (
                        <li
                            key={step.title}
                            data-slot="event-schedule-step"
                            data-state={state}
                            className="relative grid grid-cols-[3.5rem_1.5rem_1fr] gap-x-3 sm:gap-x-4"
                        >
                            {/* Calendar tile */}
                            <div
                                data-slot="event-schedule-date"
                                className={cn(
                                    "flex flex-col items-center justify-center h-14 rounded-lg border bg-card leading-none",
                                    state === "open" && "border-emerald-500/60 bg-emerald-500/10",
                                    state === "done" && "opacity-60"
                                )}
                            >
                                <span className="text-[11px] font-semibold text-muted-foreground">{month}</span>
                                <span className="text-xl font-bold tabular-nums mt-1">{day}</span>
                            </div>

                            {/* Rail */}
                            <div data-slot="event-schedule-rail" className="relative flex justify-center">
                                {!isLast && (
                                    <span
                                        className={cn(
                                            "absolute top-7 -bottom-5 w-px",
                                            state === "done" ? "bg-primary/50" : "bg-border"
                                        )}
                                    />
                                )}
                                <span
                                    className={cn(
                                        "relative z-10 mt-5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-background",
                                        state === "done" && "bg-primary text-primary-foreground",
                                        state === "open" && "bg-emerald-500",
                                        state === "upcoming" && "border-2 border-border bg-background"
                                    )}
                                >
                                    {state === "done" && <CheckIcon className="h-2.5 w-2.5" weight="bold"/>}
                                    {state === "open" && <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-60 motion-reduce:hidden"/>}
                                </span>
                            </div>

                            {/* Details */}
                            <div data-slot="event-schedule-body" className={cn("pb-8 pt-1", isLast && "pb-0")}>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <h3 className={cn("font-bold leading-snug", state === "done" && "text-muted-foreground")}>
                                        {step.title}
                                    </h3>
                                    {state === "open" && (
                                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                            Open now
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {formatMoment(step.opens, step.dateOnly)}
                                    {closes && ` until ${formatMoment(closes)}`}
                                </p>
                                {step.description && (
                                    <p className="text-sm text-muted-foreground leading-relaxed mt-2 max-w-prose">
                                        {step.description}
                                    </p>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ol>
        </section>
    )
}

export { EventSchedule }
