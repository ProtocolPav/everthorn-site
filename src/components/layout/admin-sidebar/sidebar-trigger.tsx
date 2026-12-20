import { Separator } from "@/components/ui/separator.tsx";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar.tsx";

/** Opens the sidebar from the top bar, on phones and while it is collapsed. */
export function AdminSidebarTrigger() {
    const { isMobile, state } = useSidebar();
    if (!isMobile && state === "expanded") return null;

    return (
        <div className="flex items-center gap-2">
            <SidebarTrigger className="text-muted-foreground" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
        </div>
    );
}
