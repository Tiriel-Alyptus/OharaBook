import { getArcOfflineUrls, getArcs } from "@/lib/data";

/** Liste des adresses à mettre en cache pour lire un arc hors ligne. */
export async function GET(_request: Request, { params }: { params: Promise<{ arc: string }> }) {
  const urls = await getArcOfflineUrls((await params).arc);
  if (!urls) return Response.json({ error: "Arc introuvable" }, { status: 404 });
  return Response.json(urls);
}

export async function generateStaticParams() {
  return (await getArcs()).map((a) => ({ arc: a.slug }));
}
