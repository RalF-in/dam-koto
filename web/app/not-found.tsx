import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export default async function NotFound() {
  const t = dict(await getLang());
  return (
    <main>
      <section className="intro">
        <h1 style={{ fontSize: "2rem" }}>{t.notFound}</h1>
        <p style={{ marginTop: "var(--space-lg)" }}><Link className="chip lift" href="/">{t.home}</Link></p>
      </section>
    </main>
  );
}
