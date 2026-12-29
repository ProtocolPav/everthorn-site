import { NotePencilIcon, PlusIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button.tsx";

/** What members can do beside reading. It stands by the search box, so the toolbar is only for finding pages. */
export function WikiMemberActions({ onShowDrafts }: { onShowDrafts: () => void }) {
    return (
        <div data-slot="wiki-member-actions" className="flex shrink-0 animate-in items-center gap-1 duration-300 fade-in-0 motion-reduce:animate-none">
            <Button asChild className="h-12 rounded-xl px-5 font-normal has-[>svg]:px-5">
                <Link to="/wiki/new">
                    <PlusIcon weight="bold" />
                    Write a page
                </Link>
            </Button>
            <Button variant="ghost" onClick={onShowDrafts} className="h-12 rounded-xl px-4 font-normal has-[>svg]:px-4">
                <NotePencilIcon />
                My Drafts
            </Button>
        </div>
    );
}
