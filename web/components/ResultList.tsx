import Link from "next/link";
import Pic from "./Pic";
import Morph from "./Morph";
import QuickSave from "./QuickSave";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { cleanTitle, itemHref, sizeLabel } from "@/lib/format";
import { perUnit } from "@/lib/cost";
import type { Item } from "@/lib/data";

export default function ResultList({ items, lang, empty }: { items: Item[]; lang: Lang; empty?: React.ReactNode }) {
  const t = dict(lang);
  const unitLabel = (l: string) => (lang === "bn" ? l.replace("piece", "পিস").replace(/\d+/, (n) => digits(n, "bn")) : l);

  if (!items.length) return <ul className="results"><li className="empty">{empty}</li></ul>;
  return (
    <ul className="results">
      {items.map((it, i) => {
        const title = cleanTitle(it.name);
        const size = sizeLabel(it.sizeValue, it.sizeUnit, lang);
        const pu = perUnit(it.bestPrice, it.sizeValue, it.sizeUnit);
        const isLow = it.daysTracked >= 7 && it.low30 != null && it.bestPrice <= it.low30;
        const hasSale = it.bestWas != null && it.bestWas > it.bestPrice;
        const pctOff = hasSale ? Math.round(((it.bestWas! - it.bestPrice) * 100) / it.bestWas!) : 0;
        const href = itemHref(it);
        const prefix = [it.brand, size].filter(Boolean).join(" · ");

        return (
          <li className="result" key={it.key}>
            <div className="res-item lift" style={{ ["--i" as string]: Math.min(i, 12) }}>
              <Link href={href} className="res-link">
                <Morph id={it.key}><Pic p={{ key: it.key, brand: it.brand, name: title, image: it.image }} /></Morph>
                <span className="res-body">
                  <span className="pname">{title}</span>
                  <span className="pmeta">
                    {prefix}
                    {prefix ? " · " : ""}
                    {it.shopCount > 1 ? (
                      <span className="shop-count-pill">{t.shops(it.shopCount).replace(/\d+/, (n) => digits(n, lang))}</span>
                    ) : (
                      t.onlyAt(it.bestShopName)
                    )}
                    {!it.anyStock && <span className="stock"> · {t.outOfStock}</span>}
                  </span>
                  {(pu || isLow) && (
                    <span className="res-submeta">
                      {pu && <span>{t.perUnitShort(tk(pu.value, lang), unitLabel(pu.label))}</span>}
                      {isLow && <span className="low-pill">{t.low30}</span>}
                    </span>
                  )}
                </span>
                <span className="pprice">
                  <b>{tk(it.bestPrice, lang)}</b>
                  {hasSale && (
                    <span className="pwas">
                      <s>{tk(it.bestWas!, lang)}</s>
                      {pctOff >= 3 && <em className="offpill">{t.offPct(digits(pctOff, lang))}</em>}
                    </span>
                  )}
                  <small>{t.at(it.bestShopName)}</small>
                </span>
              </Link>
              <QuickSave
                lang={lang}
                item={{ key: it.key, name: title, brand: it.brand, image: it.image, price: it.bestPrice, shop: it.bestShopName, href }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
