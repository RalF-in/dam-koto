import {
  adminCookieHeader,
  clearAdminCookieHeader,
  createAdminToken,
  getAdminSecret,
  isSameOriginRequest,
  verifyAdminPassword,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function isSecureReq(req: Request): boolean {
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  const secret = getAdminSecret();
  if (!secret) {
    return Response.json({ ok: false, error: "Admin password is not configured yet." }, { status: 503 });
  }
  let body: { password?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (!(await verifyAdminPassword(password, secret))) {
    return Response.json({ ok: false, error: "Wrong password." }, { status: 401 });
  }
  const token = await createAdminToken(secret);
  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": adminCookieHeader(token, isSecureReq(req)),
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function DELETE(req: Request) {
  if (!isSameOriginRequest(req)) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": clearAdminCookieHeader(isSecureReq(req)),
        "Cache-Control": "no-store",
      },
    },
  );
}
