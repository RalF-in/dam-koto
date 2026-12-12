import { searchItems } from "@/lib/data";
import { itemHref } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Top matches for the search box dropdown: photo, name, best price and shop. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80).trim();
  if (q.length < 2) return Response.json({ items: [] });
  const { items, total } = await searchItems({ q, limit: 6 });
  return Response.json(
    {
      total,
      items: items.map((i) => ({
        key: i.key, name: i.name, brand: i.brand, image: i.image,
        price: i.bestPrice, shop: i.bestShopName, shops: i.shopCount, href: itemHref(i),
      })),
    },
    { headers: { "cache-control": "public, max-age=300" } },
  );
}
