import { getItemsByKeysMap } from "@/lib/data";
import { itemHref } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { keys?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!Array.isArray(body.keys)) {
    return Response.json({ ok: false }, { status: 400 });
  }
  const keys = body.keys.filter((k): k is string => typeof k === "string" && /^[pl]\d{1,15}$/.test(k)).slice(0, 50);
  if (!keys.length) return Response.json({ ok: true, items: {} });

  try {
    const map = await getItemsByKeysMap(keys);
    const items: Record<string, {
      key: string;
      name: string;
      brand: string | null;
      bestPrice: number;
      bestShopName: string;
      anyStock: boolean;
      dropAmt: number | null;
      low30: number | null;
      isLow30: boolean;
      href: string;
    }> = {};
    for (const [reqKey, it] of Object.entries(map)) {
      items[reqKey] = {
        key: it.key,
        name: it.name,
        brand: it.brand,
        bestPrice: it.bestPrice,
        bestShopName: it.bestShopName,
        anyStock: it.anyStock,
        dropAmt: it.dropAmt,
        low30: it.low30,
        isLow30: it.isLow30,
        href: itemHref(it),
      };
    }
    return Response.json({ ok: true, items });
  } catch (e) {
    console.error("batch item lookup failed", e);
    return Response.json({ ok: false }, { status: 503 });
  }
}
