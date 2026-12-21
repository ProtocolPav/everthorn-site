import * as React from "react";

import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
} from "@/components/ui/sidebar.tsx";
import { AdminFooter } from "./footer.tsx";
import { AdminHeader } from "./header.tsx";
import { ExternalLinks, Navigation } from "./navigation.tsx";

/** The admin sidebar: shadcn Sidebar, collapsible to icons, a sheet on phones. */
export function AdminSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader>
                <AdminHeader />
            </SidebarHeader>
            <SidebarContent className="gap-0 overflow-hidden">
                <ScrollArea className="min-h-0 flex-1">
                    <Navigation />
                </ScrollArea>
                <ExternalLinks />
            </SidebarContent>
            <SidebarFooter>
                <AdminFooter />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
