import { createFileRoute } from '@tanstack/react-router'
import { MapEditor } from "@/components/features/map/editor/map-editor.tsx";
import { mapEditorSearchSchema } from "@/components/features/map/schemas/map-search.ts";

export const Route = createFileRoute('/admin/map')({
    staticData: {
        pageTitle: "Map Editor"
    },
    component: AdminMapPage,
    validateSearch: mapEditorSearchSchema,
    ssr: false,
})

function AdminMapPage() {
    const { mode } = Route.useSearch();
    return (
        // The page header is 3.5rem high, with a border
        <div className="h-[calc(100dvh-3.5rem-1px)] p-2">
            <div className="isolate h-full overflow-hidden rounded-xl">
                <MapEditor startMode={mode} />
            </div>
        </div>
    );
}
