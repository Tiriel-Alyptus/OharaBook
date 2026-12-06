import { createReadStream, promises as fs } from "node:fs";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { getVolumeFile } from "@/lib/local-library";

/**
 * Sert le PDF d'un tome de la bibliothèque locale, avec les requêtes partielles
 * (`Range`) : la liseuse ne télécharge que les morceaux des pages affichées.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ serie: string; tome: string }> }) {
  const { serie, tome } = await ctx.params;
  const number = Number(tome);
  const file = Number.isInteger(number) ? await getVolumeFile(serie, number) : null;
  if (!file) return new Response("Tome introuvable", { status: 404 });

  const { size } = await fs.stat(file);
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-cache",
  });

  let start = 0;
  let end = size - 1;
  const range = req.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (!match[1] && !match[2])) return rangeError(size);
    if (match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(Number(match[2]), size - 1);
    } else {
      start = Math.max(0, size - Number(match[2]));
    }
    if (start > end || start >= size) return rangeError(size);
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));

  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range ? 206 : 200, headers });
}

function rangeError(size: number) {
  return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
}
