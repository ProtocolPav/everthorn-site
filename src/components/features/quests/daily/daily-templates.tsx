import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { DiceFiveIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon, StackIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group.tsx";
import { EmptyState } from "@/components/admin/empty-state.tsx";
import { TemplateCard } from "@/components/features/quests/daily/template-card.tsx";
import { DeleteTemplateDialog } from "@/components/features/quests/daily/delete-template-dialog.tsx";
import { PreviewTemplateDialog } from "@/components/features/quests/daily/preview-template-dialog.tsx";
import { SectionLabel } from "@/components/features/quests/daily/daily-schedule.tsx";
import { getTargetLabel, templateToInput } from "@/lib/daily-quests.ts";
import type { DailyTemplateOut } from "@/api/nexuscore/model";

const GRID = "grid grid-cols-1 gap-2 @2xl:grid-cols-2 @5xl:grid-cols-3";

function matchesTemplate(template: DailyTemplateOut, query: string): boolean {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return [template.name, template.title, template.objective_type, ...template.targets.map((target) => getTargetLabel(target))].some(
        (value) => value.toLowerCase().includes(needle),
    );
}

/** The share of days each enabled template gets, by weight. */
export function templateShares(templates: DailyTemplateOut[]): Map<number, number> {
    const enabled = templates.filter((template) => template.enabled ?? true);
    const total = enabled.reduce((sum, template) => sum + (template.weight ?? 1), 0);
    return new Map(enabled.map((template) => [template.template_id, total > 0 ? (template.weight ?? 1) / total : 0]));
}

function TemplateActions({ template }: { template: DailyTemplateOut }) {
    return (
        <>
            <PreviewTemplateDialog
                name={template.name}
                getTemplate={() => templateToInput(template)}
                trigger={
                    <Button variant="ghost" size="xs">
                        <DiceFiveIcon />
                        Preview
                    </Button>
                }
            />
            <Button variant="ghost" size="xs" asChild>
                <Link to="/admin/quests/daily/templates/$templateId" params={{ templateId: `${template.template_id}` }}>
                    <PencilSimpleIcon />
                    Edit
                </Link>
            </Button>
            <DeleteTemplateDialog template={template} />
        </>
    );
}

/** Every template, on then off, with search. Each day is rolled from the ones that are on. */
function DailyTemplates({ templates }: { templates: DailyTemplateOut[] }) {
    const [query, setQuery] = useState("");
    const shares = useMemo(() => templateShares(templates), [templates]);
    const { enabled, disabled } = useMemo(() => {
        const list = templates.filter((template) => matchesTemplate(template, query)).sort((a, b) => a.name.localeCompare(b.name));
        return {
            enabled: list.filter((template) => template.enabled ?? true),
            disabled: list.filter((template) => !(template.enabled ?? true)),
        };
    }, [templates, query]);

    const card = (template: DailyTemplateOut) => (
        <TemplateCard
            key={template.template_id}
            template={template}
            share={shares.get(template.template_id) ?? 0}
            actions={<TemplateActions template={template} />}
            renderName={(name) => (
                <Link
                    to="/admin/quests/daily/templates/$templateId"
                    params={{ templateId: `${template.template_id}` }}
                    className="underline-offset-4 hover:underline"
                >
                    {name}
                </Link>
            )}
        />
    );

    return (
        <div data-slot="daily-templates" className="@container flex flex-col gap-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionLabel title={`On · ${enabled.length}`}>Each day is rolled from these. Weight sets how often each comes up.</SectionLabel>
                <div className="flex items-center gap-2">
                    <InputGroup className="h-8 w-56">
                        <InputGroupAddon>
                            <MagnifyingGlassIcon />
                        </InputGroupAddon>
                        <InputGroupInput
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search name, title or target"
                            aria-label="Search templates"
                        />
                    </InputGroup>
                    <Button size="sm" asChild>
                        <Link to="/admin/quests/daily/templates/$templateId" params={{ templateId: "new" }}>
                            <PlusIcon />
                            New template
                        </Link>
                    </Button>
                </div>
            </div>

            {templates.length === 0 ? (
                <EmptyState icon={<StackIcon />} title="No templates yet" description="Create one so each day has something to roll." />
            ) : enabled.length + disabled.length === 0 ? (
                <EmptyState
                    icon={<MagnifyingGlassIcon />}
                    title="No templates match"
                    description={`Nothing found for “${query}”.`}
                    action={
                        <Button size="sm" variant="outline" onClick={() => setQuery("")}>
                            Clear search
                        </Button>
                    }
                />
            ) : (
                <>
                    {enabled.length === 0 ? (
                        <p className="rounded-xl bg-row px-3 py-4 text-center text-xs text-amber-500">None on, so no new days can be rolled.</p>
                    ) : (
                        <div className={GRID}>{enabled.map(card)}</div>
                    )}
                    {disabled.length > 0 && (
                        <>
                            <SectionLabel title={`Turned off · ${disabled.length}`}>Not used for new days. Days already rolled from them are kept.</SectionLabel>
                            <div className={GRID}>{disabled.map(card)}</div>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

export { DailyTemplates };
