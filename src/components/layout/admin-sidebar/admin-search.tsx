import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { ComingSoonBanner } from "@/components/admin/coming-soon.tsx";

interface AdminSearchContextValue {
    openSearch: () => void;
}

const AdminSearchContext = createContext<AdminSearchContextValue | null>(null);

/** Opens the admin search from anywhere in the admin area, e.g. the sidebar's Search button. */
function useAdminSearch(): AdminSearchContextValue {
    const context = useContext(AdminSearchContext);
    if (!context) throw new Error("useAdminSearch must be used inside AdminSearchProvider");
    return context;
}

/**
 * The admin area's search, opened by the sidebar button or ⌘K / Ctrl+K. It
 * will search quests, players, projects and more in one place; until NexusCore's
 * list endpoints filter and page the same way, it shows a Coming soon note.
 */
function AdminSearchProvider({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const value = useMemo(() => ({ openSearch: () => setOpen(true) }), []);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            // Browsers send a keydown without a key when they fill in a form
            if (event.key?.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen((current) => !current);
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    return (
        <AdminSearchContext.Provider value={value}>
            {children}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent data-slot="admin-search" className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Search</DialogTitle>
                        <DialogDescription className="sr-only">Search the admin area</DialogDescription>
                    </DialogHeader>
                    <ComingSoonBanner description="One search for quests, players, projects and more. It waits until NexusCore's list endpoints all filter and page the same way." />
                </DialogContent>
            </Dialog>
        </AdminSearchContext.Provider>
    );
}

export { AdminSearchProvider, useAdminSearch };
