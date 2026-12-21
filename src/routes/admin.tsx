import { createFileRoute, Outlet, useMatches } from '@tanstack/react-router'
import { AdminSidebar } from "@/components/layout/admin-sidebar/sidebar.tsx";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { NotFoundScreen } from "@/components/errors/not-found.tsx";
import { useEverthornMember } from "@/hooks/use-everthorn-member.ts";
import { AccessDeniedScreen } from "@/components/errors/access-denied.tsx";
import { AdminSidebarTrigger } from "@/components/layout/admin-sidebar/sidebar-trigger.tsx";
import { QuestEditorProvider } from "@/components/features/quests/editor/quest-editor-dialog.tsx";
import { QuestSearchProvider } from "@/components/features/quests/search/quest-search.tsx";

export const Route = createFileRoute('/admin')({
    component: AdminRoot,
    notFoundComponent: NotFoundScreen
})

/** The quest editor and quest search dialogs can open from any admin screen. */
function AdminRoot() {
    return (
        <QuestEditorProvider>
            <QuestSearchProvider>
                <AdminLayout />
            </QuestSearchProvider>
        </QuestEditorProvider>
    )
}

function AdminLayout() {
    const matches = useMatches()
    const currentMatch = matches[matches.length - 1]
    const { pageTitle, headerActions } = currentMatch?.staticData ?? {}

    const { isCM, isLoading } = useEverthornMember();

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-dvh bg-background">
                <span className="animate-pulse">Loading admin access...</span>
            </div>
        );
    }

    if (!isCM) {
        return <AccessDeniedScreen/>
    }

    return (
        <SidebarProvider style={{ '--sidebar-width': '14.5rem' } as React.CSSProperties}>
            <AdminSidebar/>
            {/* min-w-0 so wide content (tables) scrolls inside the page instead of stretching it past the screen. */}
            <SidebarInset className={'flex flex-col h-dvh min-w-0'}>
                <header className="sticky top-0 z-10 shrink-0 border-b bg-background/80 backdrop-blur-sm">
                    <div className="flex h-14 items-center justify-between gap-2 px-4 md:px-6">
                        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                            <AdminSidebarTrigger/>
                            {typeof pageTitle === 'string'
                                ? <h1 className="truncate text-base font-bold">{pageTitle}</h1>
                                : pageTitle}
                        </div>
                        {headerActions && (
                            <div className="flex shrink-0 items-center gap-2">
                                {typeof headerActions === 'function' ? headerActions() : headerActions}
                            </div>
                        )}
                    </div>
                </header>

                {/* flex-col so the viewport shrinks to this area; its height: 100% doesn't resolve against a flex-sized parent */}
                <ScrollArea className="flex-1 min-h-0 flex flex-col">
                    <div className="h-full">
                        <Outlet />
                    </div>
                </ScrollArea>
            </SidebarInset>
        </SidebarProvider>
    )
}

export default AdminLayout