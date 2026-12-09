import { readPhotoFile } from "@/server/photos";

/** Serves stored photos. File names change with every new photo, so they can be cached forever. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const data = await readPhotoFile((await params).file);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
