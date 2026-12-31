import React from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import type { PinIn, PinOut, PinUpdate, ProjectIn, ProjectOut, ProjectUpdate } from "@/api/nexuscore/model";
import { createPinV1PinsPost, getListPinsV1PinsGetQueryKey, partialUpdatePinV1PinsPinIdPatch } from "@/api/nexuscore/pins/pins.ts";
import {
    createProjectV1GuildsMeProjectsPost,
    getListProjectsV1GuildsMeProjectsGetQueryKey,
    partialUpdateProjectV1GuildsMeProjectsProjectIdPatch,
} from "@/api/nexuscore/projects/projects.ts";
import { MAP_REGIONS_KEY } from "@/components/features/map/hooks/use-map-regions.ts";
import { EditHistory, type Edit } from "@/components/features/map/lib/edit-history.ts";
import { changePin, changeProject, previousFields, saveAll, type PlaceChange } from "@/components/features/map/lib/place-changes.ts";
import type { Region } from "@/components/features/map/types";
import { getApiErrorMessage } from "@/lib/nexuscore-errors.ts";

const PINS = getListPinsV1PinsGetQueryKey();
const PROJECTS = getListProjectsV1GuildsMeProjectsGetQueryKey();

function showError(action: string, error: unknown) {
    toast.error(`Couldn't save: ${action}`, { description: getApiErrorMessage(error, "Nothing was changed. Try again.") });
}

/** Changes places and regions on the map, and keeps a history of it. Everything is saved right away. */
export function useMapEdits() {
    const queryClient = useQueryClient();
    const [history] = React.useState(() => new EditHistory(showError));
    const state = React.useSyncExternalStore(history.subscribe, history.getState, history.getState);

    const edits = React.useMemo(() => {
        /** Shows a change at once, and takes it back if it can't be saved. Returns the change that undoes it. */
        async function patch<T extends object, C extends object>(key: QueryKey, isIt: (item: T) => boolean, changes: C, send: () => Promise<T>): Promise<C> {
            // An answer from before the change would put the old values back
            await queryClient.cancelQueries({ queryKey: key });
            const saved = queryClient.getQueryData<T[]>(key)?.find(isIt);
            if (!saved) throw new Error("It isn't on the map any more.");
            const show = (item: object) =>
                queryClient.setQueryData<T[]>(key, (items) => items?.map((other) => (isIt(other) ? { ...other, ...item } : other)));
            const before = previousFields(saved, changes);
            show(changes);
            try {
                show(await send());
            } catch (error) {
                show(before);
                throw error;
            } finally {
                void queryClient.invalidateQueries({ queryKey: key });
            }
            return before;
        }

        async function save(change: PlaceChange): Promise<PlaceChange> {
            const { type, id, changes } = change;
            if (type === "pin") {
                const before = await patch<PinOut, PinUpdate>(PINS, (pin) => pin.id === id, changes, () => partialUpdatePinV1PinsPinIdPatch(id, changes));
                return { type, id, changes: before };
            }
            const before = await patch<ProjectOut, ProjectUpdate>(PROJECTS, (project) => project.project_id === id, changes, () =>
                partialUpdateProjectV1GuildsMeProjectsProjectIdPatch(id, changes),
            );
            return { type, id, changes: before };
        }

        function placeEdit(label: string, changes: () => PlaceChange[]): Edit {
            let undo: PlaceChange[] = [];
            return {
                label,
                apply: async () => {
                    undo = await saveAll(changes(), save);
                },
                revert: async () => {
                    await saveAll(undo, save);
                },
            };
        }

        const setRegions = (change: (regions: Region[]) => Region[]) =>
            queryClient.setQueryData<Region[]>(MAP_REGIONS_KEY, (regions) => change(regions ?? []));

        async function addTo<T>(key: QueryKey, create: Promise<T>): Promise<T> {
            const added = await create;
            queryClient.setQueryData<T[]>(key, (items) => (items ? [...items, added] : items));
            void queryClient.invalidateQueries({ queryKey: key });
            return added;
        }

        return {
            updatePin: (pin: Pick<PinOut, "id">, changes: PinUpdate, label: string) =>
                history.run(placeEdit(label, () => changePin(pin.id, changes, queryClient.getQueryData<ProjectOut[]>(PROJECTS) ?? []))),
            updateProject: (project: Pick<ProjectOut, "project_id" | "pin_id">, changes: ProjectUpdate, label: string) =>
                history.run(placeEdit(label, () => changeProject(project, changes))),
            // Not in the history: the API can't delete them yet (nexuscore#197), so adding one can't be undone
            createPin: (pin: PinIn) => addTo(PINS, createPinV1PinsPost(pin)),
            createProject: (project: ProjectIn) => addTo(PROJECTS, createProjectV1GuildsMeProjectsPost(project)),
            /** Shows a region like this without saving it. `null` takes it off the map. */
            previewRegion: (id: string, region: Region | null) => {
                setRegions((regions) => {
                    if (!region) return regions.filter((other) => other.id !== id);
                    return regions.some((other) => other.id === id) ? regions.map((other) => (other.id === id ? region : other)) : [...regions, region];
                });
            },
            /** Adds a region or changes one. TODO: Save it once the API has regions (nexuscore#109). */
            saveRegion: (region: Region, label: string) => {
                let before: Region | undefined;
                return history.run({
                    label,
                    apply: () => {
                        setRegions((regions) => {
                            before = regions.find(({ id }) => id === region.id);
                            return before ? regions.map((other) => (other.id === region.id ? region : other)) : [...regions, region];
                        });
                    },
                    revert: () => {
                        setRegions((regions) =>
                            regions.flatMap((other) => (other.id !== region.id ? [other] : before ? [before] : [])),
                        );
                    },
                });
            },
        };
    }, [queryClient, history]);

    return { edits, history, ...state };
}

export type MapEdits = ReturnType<typeof useMapEdits>["edits"];
