import { Separator } from "@/components/ui/separator.tsx";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar.tsx";

/**
 * Opens the sidebar from the top bar on phones, where it is a sheet. On
 * desktop the logo row in the sidebar is the toggle.
 */
export function AdminSidebarTrigger() {
    const { isMobile } = useSidebar();
    if (!isMobile) return null;

    return (
        <div className="flex items-center gap-2">
            <SidebarTrigger className="text-muted-foreground" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
        </div>
    );
}
