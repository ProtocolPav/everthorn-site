import { useMemo } from "react";
import { Clock } from "lucide-react";
import { StatChip } from "@/components/admin/stat-chip.tsx";
import {useGetGuildPlaytimeV1GuildsMePlaytimeGet} from "@/api/nexuscore/guilds/guilds.ts";

export function HoursChip() {
    const { data: playtime } = useGetGuildPlaytimeV1GuildsMePlaytimeGet();

    function formatPlaytime(totalSeconds: number): { value: string; subtext: string } {
        const totalHours = Math.floor(totalSeconds / 3600);
        const days = Math.floor(totalHours / 24);

        if (totalHours < 24) {
            return {
                value: `${totalHours}h`,
                subtext: "Total played",
            };
        }

        return {
            value: `${days.toLocaleString()}d`,
            subtext: `${totalHours.toLocaleString()} hours total`,
        };
    }

    const { value: formattedValue, subtext } = useMemo(() => {
        if (!playtime?.total_playtime) return { value: "0h", subtext: "Total played" };
        return formatPlaytime(playtime.total_playtime);
    }, [playtime?.total_playtime]);

    // Hours played so far, month by month, so the trend only ever climbs.
    const graph = useMemo(() => {
        if (!playtime?.monthly_playtime?.length) return undefined;

        let cumulative = 0;
        return playtime.monthly_playtime.map((d) => {
            cumulative += Math.round((d.total ?? 0) / 3600);
            return cumulative;
        });
    }, [playtime?.monthly_playtime]);

    return (
        <StatChip
            label="Playtime"
            value={formattedValue}
            subtext={subtext}
            icon={<Clock className="h-3.5 w-3.5" />}
            tone="yellow"
            graph={graph}
            graphLabel="Total hours played"
        />
    );
}