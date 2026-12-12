import type { Metadata } from "next";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved products", robots: { index: false } };

export default async function SavedPage() {
  const lang = await getLang();
  const t = dict(lang);
  return (
    <main>
      <section aria-labelledby="stitle">
        <div className="head">
          <div><h1 id="stitle" className="h2">{t.savedTitle}</h1><p className="note">{t.savedNote}</p></div>
        </div>
        <SavedList lang={lang} />
      </section>
      <p className="foot">{t.foot}</p>
    </main>
  );
}
