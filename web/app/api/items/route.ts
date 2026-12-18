import { getItemsByKeys } from "@/lib/data";
import { itemHref } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Refresh saved list items with live prices and stock status. */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("k") ?? "";
  const keys = [...new Set(raw.split(",").filter((k) => /^[pl]\d+$/.test(k)))].slice(0, 40);
  if (!keys.length) return Response.json({ items: {} });
  const items = await getItemsByKeys(keys);
  const byKey = Object.fromEntries(
    items.map((it) => [
      it.key,
      {
        key: it.key,
        name: it.name,
        brand: it.brand,
        image: it.image,
        price: it.bestPrice,
        was: it.bestWas,
        shop: it.bestShopName,
        shops: it.shopCount,
        anyStock: it.anyStock,
        href: itemHref(it),
      },
    ]),
  );
  return Response.json({ items: byKey }, { headers: { "cache-control": "public, max-age=120" } });
}
