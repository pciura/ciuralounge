/** Where a recipe came from. */
export const SOURCE_TYPES = ["video", "book", "website", "person"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];
export const SOURCE_LABEL: Record<SourceType, string> = { video: "Video", book: "Book", website: "Website", person: "Person" };
