import { useMemo } from "react";

import { BaseMap } from "@/components/features/map/base-map.tsx";
import { useQuestExtension } from "@/components/features/map/hooks/use-quest-extension.tsx";

/** The public map. */
export default function WorldMap() {
    const { extension, controls } = useQuestExtension();
    const extensions = useMemo(() => [extension], [extension]);
    return <BaseMap extensions={extensions} quests={controls} remembers hidesPending />;
}
