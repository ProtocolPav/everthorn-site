import {ObjectiveFormValues, questCreateFormSchema, questFormSchema, QuestFormValues} from "@/components/features/quests/schemas/quest-form.tsx";
import {revalidateLogic, useStore} from "@tanstack/react-form";
import {toast} from "sonner";
import {formatDate} from "date-fns";
import {Button} from "@/components/ui/button.tsx";
import {convertApiToZod} from "@/components/features/quests/editor/lib/quest-schema-conversion.ts";
import {Separator} from "@/components/ui/separator.tsx";
import {useQuestForm} from "@/components/features/quests/editor/quest-form.ts";
import {QuestObjectiveCard} from "@/components/features/quests/editor/fields/objective.tsx";
import {LockSimpleIcon, MapTrifoldIcon, PlusIcon} from "@phosphor-icons/react";
import {Sortable, SortableContent, SortableItem} from "@/components/ui/sortable.tsx";
import {arrayMove} from "@dnd-kit/sortable";
import {useCallback, useEffect, useMemo, useState} from "react";
import {useEverthornMember} from "@/hooks/use-everthorn-member.ts";
import {QuestFormFooter, SubmitStatus} from "@/components/features/quests/editor/footer/quest-form-footer.tsx";
import {useNavigate} from "@tanstack/react-router";
import {QuestOut} from "@/api/nexuscore/model";
import {getSubmitErrorMessage} from "@/components/features/quests/lib/quest-orval-errors.ts";
import {getValidationErrors} from "@/components/features/quests/lib/quest-form-errors.ts";
import {DAILY_QUEST_TYPE} from "@/components/features/quests/config/constants.ts";
import {createObjective} from "@/components/features/quests/editor/lib/create-objective.ts";
import {QuestMapButton} from "@/components/features/quests/editor/map/quest-map-button.tsx";
import {QuestMapProvider} from "@/components/features/quests/editor/map/quest-map-context.ts";

interface QuestEditFormProps {
    quest?: QuestOut
    /** Prefills a *new* quest (e.g. Duplicate). Ignored when `quest` is set. */
    defaultValues?: QuestFormValues
    onSubmit: (value: QuestFormValues) => Promise<QuestOut>
    /** Called after a successful save. Without it, creating a quest returns to the quest list. */
    onSaved?: (quest: QuestOut) => void
    /** Reports whether the form has unsaved changes, e.g. so a dialog can warn before closing. */
    onDirtyChange?: (dirty: boolean) => void
    /** In a fixed-height container (the editor dialog): the fields scroll and the footer stays at the bottom. */
    docked?: boolean
}

export function QuestEditForm({quest, defaultValues, onSubmit, onSaved, onDirtyChange, docked = false}: QuestEditFormProps) {
    const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
    const everthornMember = useEverthornMember();
    const navigate = useNavigate();

    const isDaily = quest?.quest_type === DAILY_QUEST_TYPE;

    const creatorId = everthornMember.thornyUser?.thorny_id
    // Built once per quest: a blank objective gets a random target id, and new
    // default values on every render make the form reset itself in a loop.
    const defaults: QuestFormValues = useMemo(
        () =>
            quest
                ? convertApiToZod(quest)
                : defaultValues
                    ? defaultValues
                    : ({
                        created_by: creatorId,
                        range: {},
                        objectives: [createObjective([])],
                    } as QuestFormValues),
        [quest, defaultValues, creatorId],
    )

    const form = useQuestForm({
        defaultValues: defaults,
        validationLogic: revalidateLogic({ mode: 'change' }),
        validators: {
            // @ts-ignore
            onDynamic: quest ? questFormSchema : questCreateFormSchema,
        },
        onSubmit: async ({ value }) => {
            setSubmitStatus('loading')

            try {
                const saved = await onSubmit(value)

                setSubmitStatus('success')

                if (quest) {
                    toast.success(
                        `"${value.title}" has been updated. Changes take up to 5 minutes to propagate in-game.`,
                    )
                } else {
                    toast.success(
                        `"${value.title}" is scheduled for release on ${formatDate(
                            value.range.start,
                            'PPP HH:mm',
                        )}!`,
                    )

                    if (!onSaved) {
                        await navigate({
                            to: '/admin/quests',
                        })
                    }
                }

                onSaved?.(saved)

                window.setTimeout(() => {
                    setSubmitStatus('idle')
                }, 2000)
            } catch (error) {
                setSubmitStatus('idle')

                toast.error('Failed to save quest', {
                    description: getSubmitErrorMessage(error),
                })
            }
        },
    })

    // The map changes every objective at once
    const questMap = useMemo(
        () => ({
            getObjectives: () => form.state.values.objectives ?? [],
            setObjectives: (objectives: ObjectiveFormValues[]) => form.setFieldValue('objectives', objectives),
        }),
        [form],
    )

    const isDirty = useStore(form.store, (state) => state.isDirty && submitStatus !== 'success')
    useEffect(() => {
        onDirtyChange?.(isDirty)
    }, [isDirty, onDirtyChange])

    const applyParsedJson = useCallback((parsed: object) => {
        const fieldNames = Object.keys(parsed) as (keyof QuestFormValues)[];
        for (const key of fieldNames) {
            // @ts-ignore
            form.setFieldValue(key, parsed[key]);
        }
    }, [form]);

    return (
        <QuestMapProvider value={questMap}>
        <form
            id="quest-editor"
            className={docked ? 'flex min-h-0 flex-1 flex-col' : 'flex flex-col'}
            onSubmit={async (e) => {
                e.preventDefault()
                e.stopPropagation()
                await form.handleSubmit()
            }}
        >
            <div className={docked ? 'min-h-0 flex-1 overflow-y-auto p-4 sm:p-6' : undefined}>
                <div className={'flex flex-col gap-3 pb-3'}>
                    <form.AppField
                        name="title"
                        children={(field) => <field.QuestTitleField />}
                    />

                    <div className={'flex flex-wrap gap-2'}>
                        <form.AppField
                            name="quest_type"
                            children={(field) => <field.QuestTypeField disabled={isDaily}/>}
                        />

                        <form.AppField
                            name="range"
                            children={(field) => <field.QuestTimeField disabled={isDaily}/>}
                        />
                    </div>

                    {isDaily && (
                        <p className="text-hint flex items-center gap-1.5 px-0.5">
                            <LockSimpleIcon className="size-3.5 shrink-0" />
                            Type and dates are set by the daily.
                        </p>
                    )}

                    <form.AppField
                        name="description"
                        children={(field) => <field.QuestDescriptionField/>}
                    />

                    <form.AppField
                        name="tags"
                        children={(field) => <field.QuestTagsField/>}
                    />

                    <div>
                        <div className={'text-section-label flex gap-3 items-center mb-2'}>
                            Objectives <Separator className={'flex-1'} />
                            <QuestMapButton
                                trigger={
                                    <Button variant="outline" size="sm" type="button" className="gap-1.5 normal-case tracking-normal">
                                        <MapTrifoldIcon />
                                        Edit on map
                                    </Button>
                                }
                            />
                        </div>

                        <form.AppField name="objectives" mode="array">
                            {(field) => (
                                <div className="flex flex-col gap-1.5">
                                    <form.Subscribe
                                        selector={(state) => state.values.objectives}
                                        children={(objectives) => (
                                            <Sortable
                                                getItemValue={(item) => item.objective_id}
                                                value={objectives}
                                                onMove={({ activeIndex, overIndex }) => {
                                                    const reordered = arrayMove(objectives, activeIndex, overIndex);

                                                    const withUpdatedIndices = reordered.map((item, index) => ({
                                                        ...item,
                                                        order_index: index
                                                    }));

                                                    field.setValue(withUpdatedIndices);
                                                }}
                                            >
                                                <SortableContent className={'grid gap-1.5'}>
                                                    {objectives.map((v, i) => (
                                                        <SortableItem value={v.objective_id} key={v.objective_id} asChild>
                                                            <div className={'relative group'}>
                                                                <QuestObjectiveCard
                                                                    form={form}
                                                                    onRemove={() => {field.removeValue(i)}}
                                                                    index={i}
                                                                />
                                                            </div>
                                                        </SortableItem>
                                                    ))}
                                                </SortableContent>
                                            </Sortable>
                                        )}
                                    />

                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        type="button"
                                        className="w-fit text-muted-foreground"
                                        onClick={() => field.pushValue(createObjective(field.state.value))}
                                    >
                                        <PlusIcon />
                                        Add Objective
                                    </Button>
                                </div>
                            )}
                        </form.AppField>
                    </div>
                </div>
            </div>

            <form.Subscribe
                selector={(state) => ({
                    fieldMeta: state.fieldMeta,
                })}
            >
                {({fieldMeta}) => {
                    const validationErrors = getValidationErrors(fieldMeta)

                    return (
                        <QuestFormFooter
                            docked={docked}
                            isEditing={Boolean(quest)}
                            submitStatus={submitStatus}
                            formValues={form.state.values}
                            onApplyValues={applyParsedJson}
                            validationErrors={validationErrors}
                        />
                    )
                }}
            </form.Subscribe>
        </form>
        </QuestMapProvider>
    )
}
