import { useMediaQuery } from "@/hooks/use-media-query.ts";

/** True on touch-first devices (phones, tablets), where the primary pointer is a finger. */
export function useCoarsePointer() {
    return useMediaQuery("(pointer: coarse)");
}
