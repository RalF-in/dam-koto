import Link from "next/link";
import Pic from "./Pic";
import Morph from "./Morph";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { itemHref, sizeLabel } from "@/lib/format";
import type { Item } from "@/lib/data";

export default function ResultList({ items, lang, empty }: { items: Item[]; lang: Lang; empty?: React.ReactNode }) {
  const t = dict(lang);
  if (!items.length) return <ul className="results"><li className="empty">{empty}</li></ul>;
  return (
    <ul className="results">
      {items.map((it, i) => {
        const size = sizeLabel(it.sizeValue, it.sizeUnit, lang);
        return (
          <li className="result" key={it.key}>
            <Link href={itemHref(it)} style={{ ["--i" as string]: Math.min(i, 12) }} className="lift">
              <Morph id={it.key}><Pic p={{ key: it.key, brand: it.brand, name: it.name, image: it.image }} /></Morph>
              <span>
                <span className="pname">{it.name}</span>
                <br />
                <span className="pmeta">
                  {[it.brand, size, it.shopCount > 1 ? t.shops(it.shopCount).replace(/\d+/, (n) => digits(n, lang)) : t.onlyAt(it.bestShopName)]
                    .filter(Boolean)
                    .join(", ")}
                  {!it.anyStock && <span className="stock">, {t.outOfStock}</span>}
                </span>
              </span>
              <span className="pprice">
                <b>{tk(it.bestPrice, lang)}</b>
                <small>{t.at(it.bestShopName)}</small>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
