import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, getAdminSecret, verifyAdminToken } from "@/lib/admin-auth";
import { getAdminSnapshot } from "@/lib/admin-data";
import AdminConsole, { AdminSignIn } from "@/components/AdminConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const secret = getAdminSecret();
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  const authed = secret ? await verifyAdminToken(token, secret) : false;

  return (
    <main>
      <section aria-labelledby="adm-h">
        <div className="head">
          <div>
            <h1 id="adm-h" className="h2">Dam Koto Admin</h1>
            <p className="note">Private page for reviewing product matches, visitor reports, and shop health.</p>
          </div>
        </div>
        {!secret ? (
          <div className="glass adm-box adm-pad">
            <p><strong>Admin page is locked.</strong></p>
            <p className="note">
              Add an <code>ADMIN_SECRET</code> password (at least 12 characters) in GitHub repository secrets and re-deploy the website to unlock this page.
            </p>
          </div>
        ) : !authed ? (
          <AdminSignIn />
        ) : (
          <AdminConsole initial={await getAdminSnapshot()} />
        )}
      </section>
    </main>
  );
}
