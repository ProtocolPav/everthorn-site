import { useQueryClient } from "@tanstack/react-query";
import { formatDate, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import type { UserOut } from "@/api/nexuscore/model";
import {
    getGetUserV1GuildsMeUsersThornyIdGetQueryKey,
    usePartialUpdateUserV1GuildsMeUsersThornyIdPatch,
} from "@/api/nexuscore/users/users.ts";
import { cn } from "@/lib/utils.ts";
import { Switch } from "@/components/ui/switch.tsx";
import { AdminCard, AdminCardHeader } from "@/components/admin/card.tsx";
import { Tag } from "@/components/admin/tag.tsx";

const ATTRIBUTES = ["agility", "valor", "strength", "charisma", "creativity", "ingenuity"] as const;
const ATTRIBUTE_MAX = 6;

/** A label and value pair inside a details panel. */
function Detail({ label, children, mono = false }: { label: string; children: React.ReactNode; mono?: boolean }) {
    return (
        <>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className={cn("min-w-0 truncate text-sm", mono && "font-mono")}>{children ?? <span className="text-muted-foreground">—</span>}</dd>
        </>
    );
}

function DetailList({ children, className }: { children: React.ReactNode; className?: string }) {
    return <dl className={cn("grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-xl bg-row p-3", className)}>{children}</dl>;
}

/** Their character from the profile: who they play, their attributes and about text. */
export function PlayerCharacterCard({ user, className }: { user: UserOut; className?: string }) {
    const profile = user.profile;

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Character" description="From their profile" />
            <div className="grid gap-2 md:grid-cols-2">
                <DetailList>
                    <Detail label="Name">{profile?.character_name || null}</Detail>
                    <Detail label="Race">{profile?.character_race || null}</Detail>
                    <Detail label="Role">{profile?.character_role || null}</Detail>
                    <Detail label="Age">{profile?.character_age || null}</Detail>
                    <Detail label="Origin">{profile?.character_origin || null}</Detail>
                    <Detail label="Beliefs">{profile?.character_beliefs || null}</Detail>
                </DetailList>
                <div className="flex flex-col justify-center gap-2.5 rounded-xl bg-row p-3">
                    {ATTRIBUTES.map((attribute) => {
                        const value = Math.max(0, Math.min(ATTRIBUTE_MAX, profile?.[attribute] ?? 0));
                        return (
                            <div key={attribute} className="grid grid-cols-[6rem_minmax(0,1fr)_1rem] items-center gap-3 text-sm">
                                <span className="text-muted-foreground capitalize">{attribute}</span>
                                <span className="flex gap-1" role="meter" aria-label={attribute} aria-valuemin={0} aria-valuemax={ATTRIBUTE_MAX} aria-valuenow={value}>
                                    {Array.from({ length: ATTRIBUTE_MAX }, (_, index) => (
                                        <span key={index} className={cn("h-1.5 flex-1 rounded-full", index < value ? "bg-violet-400" : "bg-muted")} />
                                    ))}
                                </span>
                                <span className="text-right tabular-nums">{value}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
            {(profile?.aboutme || profile?.lore) && (
                <div className="flex flex-col gap-1 rounded-xl bg-row p-3">
                    <p className="text-xs text-muted-foreground">About</p>
                    <p className="text-sm whitespace-pre-line">{profile.aboutme || profile.lore}</p>
                </div>
            )}
        </AdminCard>
    );
}

/** Discord and Minecraft details, and whether they show on the live map. */
export function PlayerAccountCard({ user, className }: { user: UserOut; className?: string }) {
    const queryClient = useQueryClient();
    const update = usePartialUpdateUserV1GuildsMeUsersThornyIdPatch();

    function setShownOnMap(shown: boolean) {
        update.mutate(
            { thornyId: user.thorny_id, data: { hidden: !shown } },
            {
                onSuccess: () => {
                    queryClient.invalidateQueries({ queryKey: getGetUserV1GuildsMeUsersThornyIdGetQueryKey(user.thorny_id) });
                    toast.success(shown ? "They show on the live map again" : "Hidden from the live map");
                },
                onError: () => toast.error("Couldn't change that. Try again in a moment."),
            },
        );
    }

    return (
        <AdminCard className={className}>
            <AdminCardHeader title="Account" description="Discord and Minecraft details" />
            <DetailList>
                <Detail label="ThornyID" mono>
                    {user.thorny_id}
                </Detail>
                <Detail label="Gamertag">{user.gamertag}</Detail>
                <Detail label="Whitelist">
                    {user.whitelist && (
                        <span className="inline-flex items-center gap-2">
                            {user.whitelist}
                            <Tag tone="green">Whitelisted</Tag>
                        </span>
                    )}
                </Detail>
                <Detail label="XUID" mono>
                    {user.xuid}
                </Detail>
                <Detail label="Discord ID" mono>
                    {user.user_id}
                </Detail>
                <Detail label="Joined">{formatDate(new Date(user.join_date), "MMM d, yyyy")}</Detail>
                <Detail label="Birthday">{user.birthday ? formatDate(new Date(user.birthday), "MMM d") : null}</Detail>
                <Detail label="Last XP">
                    {user.last_message ? formatDistanceToNow(new Date(user.last_message), { addSuffix: true }) : null}
                </Detail>
                <Detail label="Location" mono>
                    {user.location?.join(", ")}
                </Detail>
            </DetailList>
            <label className="flex items-center justify-between gap-3 rounded-xl bg-row p-3">
                <span>
                    <span className="block text-sm">Show on the live map</span>
                    <span className="block text-xs text-muted-foreground">Players can hide themselves from the map</span>
                </span>
                <Switch checked={!user.hidden} onCheckedChange={setShownOnMap} disabled={update.isPending} />
            </label>
        </AdminCard>
    );
}
