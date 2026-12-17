import { ADMIN_COOKIE, isSameOriginRequest, readCookie, verifyAdminToken } from "@/lib/admin-auth";
import { q, writeTx } from "@/lib/db";

export const dynamic = "force-dynamic";

async function requireAdmin(req: Request): Promise<Response | null> {
  if (!isSameOriginRequest(req)) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  const token = readCookie(req.headers.get("cookie"), ADMIN_COOKIE);
  if (!(await verifyAdminToken(token))) {
    return Response.json({ ok: false, error: "Please sign in again." }, { status: 401 });
  }
  return null;
}

function posInt(v: unknown): number | null {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const action = String(body.action ?? "");
  try {
    if (action === "match_reject") {
      const a = posInt(body.listing_a);
      const b = posInt(body.listing_b);
      if (!a || !b || a === b) return Response.json({ ok: false, error: "Invalid pair." }, { status: 400 });
      await q(
        `update match_candidates set status = 'rejected'
         where (listing_a = $1 and listing_b = $2) or (listing_a = $2 and listing_b = $1)`,
        [a, b],
      );
      return Response.json({ ok: true });
    }

    if (action === "match_approve") {
      const a = posInt(body.listing_a);
      const b = posInt(body.listing_b);
      if (!a || !b || a === b) return Response.json({ ok: false, error: "Invalid pair." }, { status: 400 });

      // Mark candidate confirmed, then link the two listings into a canonical product if possible.
      const existing = await q<{ listing_id: number; product_id: number; shop_id: number }>(
        `select l.id::int as listing_id, m.product_id::int as product_id, l.shop_id::int as shop_id
         from listings l left join matches m on m.listing_id = l.id
         where l.id in ($1, $2)`,
        [a, b],
      );
      const rowA = existing.find((r) => r.listing_id === a);
      const rowB = existing.find((r) => r.listing_id === b);
      if (!rowA || !rowB) return Response.json({ ok: false, error: "Listing not found." }, { status: 404 });

      const pa = rowA.product_id;
      const pb = rowB.product_id;
      if (!pa && !pb) {
        const created = await q<{ id: number }>(
          `insert into products (category_id, brand, name, size_value, size_unit)
           select category_id, brand, title, size_value, size_unit from listings where id = $1
           returning id::int as id`,
          [a],
        );
        const pid = created[0]?.id;
        if (pid) {
          await writeTx([
            [
              `update match_candidates set status = 'confirmed'
               where (listing_a = $1 and listing_b = $2) or (listing_a = $2 and listing_b = $1)`,
              [a, b],
            ],
            [
              `insert into matches (listing_id, product_id, confidence, confirmed_by, confirmed_at)
               values ($1, $3, 1.0, 'human', now()), ($2, $3, 1.0, 'human', now())
               on conflict (listing_id) do nothing`,
              [a, b, pid],
            ],
          ]);
        }
      } else if (pa && !pb) {
        await writeTx([
          [
            `update match_candidates set status = 'confirmed'
             where (listing_a = $1 and listing_b = $2) or (listing_a = $2 and listing_b = $1)`,
            [a, b],
          ],
          [
            `insert into matches (listing_id, product_id, confidence, confirmed_by, confirmed_at)
             select $1, $2, 1.0, 'human', now()
             where not exists (
               select 1 from matches m join listings l on l.id = m.listing_id
               where m.product_id = $2 and l.shop_id = $3
             )
             on conflict (listing_id) do nothing`,
            [b, pa, rowB.shop_id],
          ],
        ]);
      } else if (!pa && pb) {
        await writeTx([
          [
            `update match_candidates set status = 'confirmed'
             where (listing_a = $1 and listing_b = $2) or (listing_a = $2 and listing_b = $1)`,
            [a, b],
          ],
          [
            `insert into matches (listing_id, product_id, confidence, confirmed_by, confirmed_at)
             select $1, $2, 1.0, 'human', now()
             where not exists (
               select 1 from matches m join listings l on l.id = m.listing_id
               where m.product_id = $2 and l.shop_id = $3
             )
             on conflict (listing_id) do nothing`,
            [a, pb, rowA.shop_id],
          ],
        ]);
      } else {
        await q(
          `update match_candidates set status = 'confirmed'
           where (listing_a = $1 and listing_b = $2) or (listing_a = $2 and listing_b = $1)`,
          [a, b],
        );
      }
      return Response.json({ ok: true });
    }

    if (action === "report_resolve") {
      const id = posInt(body.id);
      if (!id) return Response.json({ ok: false, error: "Invalid report." }, { status: 400 });
      await q(
        `update reports
         set reviewed_at = now(), checked_at = coalesce(checked_at, now())
         where id = $1`,
        [id],
      );
      return Response.json({ ok: true });
    }

    return Response.json({ ok: false, error: "Unknown action." }, { status: 400 });
  } catch (e) {
    console.error("admin action failed", action, e);
    return Response.json({ ok: false, error: "Could not save change." }, { status: 503 });
  }
}
