import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import { getItem } from "@/lib/data";
import CompareBoard, { type CompareItem } from "@/components/CompareBoard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare side by side", robots: { index: false } };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const keys = [...new Set(((await searchParams).k ?? "").split(",").filter((k) => /^[pl]\d+$/.test(k)))].slice(0, 20);
  if (keys.length < 1) notFound();
  const lang = await getLang();
  const t = dict(lang);
  const found = (await Promise.all(keys.map((k) => getItem(k)))).filter((d) => d != null);
  if (!found.length) notFound();

  const items: CompareItem[] = found.map((d) => ({
    key: d.item.key,
    name: d.item.name,
    brand: d.item.brand,
    image: d.item.image,
    sizeValue: d.item.sizeValue,
    sizeUnit: d.item.sizeUnit,
    anyStock: d.item.anyStock,
    offers: d.offers,
  }));

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <Link href="/saved">{t.saved}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.compare}</span>
      </nav>
      <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
        <div><h1 style={{ fontSize: "2.25rem" }}>{t.compareTitle}</h1><p className="note">{t.compareNote}</p></div>
      </div>
      <CompareBoard items={items} lang={lang} />
    </main>
  );
}
