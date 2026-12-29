import { LockIcon, UsersThreeIcon } from "@phosphor-icons/react";

interface PageAccessProps {
    locked: boolean;
    /** The page's author, when that is someone else. */
    author?: string;
    /** Opens the place to change it. */
    onOpen: () => void;
}

/** Says who can edit the page. On a project's page it's easy to think that only the project's own people can. */
export function PageAccess({ locked, author, onOpen }: PageAccessProps) {
    const Icon = locked ? LockIcon : UsersThreeIcon;

    return (
        <p className="mt-4 -mb-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Icon weight="duotone" className="size-4 shrink-0" />
            <span>
                {locked ? `Only ${author ?? "you"} and staff can edit this page.` : "Every Everthorn member can edit this page."}{" "}
                <button
                    type="button"
                    onClick={onOpen}
                    className="relative cursor-pointer rounded-sm text-foreground underline decoration-border underline-offset-4 transition-colors outline-none after:absolute after:-inset-2.5 hover:decoration-current focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                    Change
                </button>
            </span>
        </p>
    );
}
