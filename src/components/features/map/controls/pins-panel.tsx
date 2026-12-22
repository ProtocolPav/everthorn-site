import React from "react";

import type { OnlineMember, PinOut, ProjectOut } from "@/api/nexuscore/model";
import type { Toggle } from "@/components/features/map/types";
import { cn } from "@/lib/utils";
import { PinsScene } from "./pins-scene";
import { PinsSlots } from "./pins-slots";
import { PinsWindows } from "./pins-windows";

export interface PinsConceptProps {
    pins: Toggle[];
    /** Shows or hides a kind of pin. */
    toggle_pin: (id: string) => void;
    /** Undefined until it's known. */
    online_players?: number;
    /** Ids of the pins whose data couldn't be loaded or refreshed. */
    failed_pins: string[];
    /** The map layer being viewed. */
    layer: string;
    projects: ProjectOut[];
    players: OnlineMember[];
    places: PinOut[];
}

// TEMPORARY: compares the pins concepts live. Once one is picked, it becomes PinsPanel and the rest go.
const CONCEPTS = { windows: PinsWindows, scene: PinsScene, slots: PinsSlots };
type ConceptId = keyof typeof CONCEPTS;
const CONCEPT_KEY = "everthorn-map-pins-concept";

function savedConcept(): ConceptId {
    const saved = localStorage.getItem(CONCEPT_KEY);
    return saved && saved in CONCEPTS ? (saved as ConceptId) : "windows";
}

export function PinsPanel(props: PinsConceptProps) {
    const [concept, setConcept] = React.useState(savedConcept);
    const Concept = CONCEPTS[concept];

    return (
        <>
            <Concept {...props} />
            <div role="group" aria-label="Pins concept" className="mt-1 flex justify-center gap-1 text-xs">
                {(Object.keys(CONCEPTS) as ConceptId[]).map((id) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={id === concept}
                        onClick={() => {
                            localStorage.setItem(CONCEPT_KEY, id);
                            setConcept(id);
                        }}
                        className={cn(
                            "cursor-pointer rounded-md px-2 py-1 capitalize outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70",
                            id === concept ? "bg-white/15 text-white" : "text-white/60",
                        )}
                    >
                        {id}
                    </button>
                ))}
            </div>
        </>
    );
}
