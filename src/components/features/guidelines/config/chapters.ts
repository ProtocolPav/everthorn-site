/** The chapters of the Guidelines page, in reading order. Their ids are the page's `#links`, so don't change them. */
export const CHAPTERS = [
    { id: "essentials", label: "The short version" },
    { id: "joining", label: "Getting in" },
    { id: "conduct", label: "Being a good neighbour" },
    { id: "world", label: "How the world works" },
    { id: "projects", label: "Your first project" },
    { id: "things-to-do", label: "Things to do" },
    { id: "warnings", label: "When rules are broken" },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const CHAPTER_IDS: readonly ChapterId[] = CHAPTERS.map(({ id }) => id);
