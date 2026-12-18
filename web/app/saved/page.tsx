import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved products", robots: { index: false } };

export default async function SavedPage() {
  const lang = await getLang();
  const t = dict(lang);
  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.saved}</span>
      </nav>
      <section aria-labelledby="stitle">
        <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
          <div><h1 id="stitle" style={{ fontSize: "2.25rem" }}>{t.savedTitle}</h1><p className="note">{t.savedNote}</p></div>
        </div>
        <SavedList lang={lang} />
      </section>
    </main>
  );
}
