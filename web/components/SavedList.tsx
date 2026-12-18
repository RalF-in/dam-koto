"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import Pic from "./Pic";
import { removeSaved, savedServer, savedSnapshot, setSavedTarget, subscribeSaved, buzz } from "@/lib/saved";
import { parseTargetPrice } from "@/lib/alerts";
import { cleanTitle } from "@/lib/format";
import { dict, digits, tk, type Lang } from "@/lib/i18n";

type LiveItem = {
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
};

type AlertsMeRes = {
  verified: boolean;
  managePath: string | null;
  alerts: { itemKey: string; curKey: string; targetPrice: number | null; status: string }[];
};

/** The saved watchlist: live prices, target-price badges, inline target editor, and side-by-side compare. */
export default function SavedList({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const list = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [liveMap, setLiveMap] = useState<Record<string, LiveItem>>({});
  const [managePath, setManagePath] = useState<string | null>(null);
  const [alertTargets, setAlertTargets] = useState<Record<string, number | null>>({});
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftTarget, setDraftTarget] = useState("");
  const [targetErr, setTargetErr] = useState<string | null>(null);

  const keysSig = list.map((x) => x.key).join(",");

  useEffect(() => {
    const keys = keysSig ? keysSig.split(",") : [];
    if (!keys.length) {
      setLiveMap({});
      return;
    }
    const ac = new AbortController();
    fetch("/api/items/prices", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ keys }),
      signal: ac.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items?: Record<string, LiveItem> } | null) => {
        if (data?.items) setLiveMap(data.items);
      })
      .catch(() => {});
    return () => ac.abort();
  }, [keysSig]);

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/alerts/me", { signal: ac.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AlertsMeRes | null) => {
        if (!data?.verified) return;
        setManagePath(data.managePath);
        const map: Record<string, number | null> = {};
        for (const a of data.alerts) {
          if (a.status === "active" || a.status === "pending") {
            map[a.itemKey] = a.targetPrice;
            map[a.curKey] = a.targetPrice;
          }
        }
        setAlertTargets(map);
      })
      .catch(() => {});
    return () => ac.abort();
  }, []);

  const sel = (picked ?? list.slice(0, 2).map((x) => x.key)).filter((k) => list.some((x) => x.key === k));
  if (!list.length) {
    return (
      <>
        <p className="notice">{t.savedEmpty}</p>
        <p className="notice">
          <Link className="chip small lift" href="/alerts">{t.trackManageLink} →</Link>
        </p>
      </>
    );
  }

  const flip = (k: string) => {
    buzz(6);
    setPicked(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k].slice(-20));
  };

  const droppedCount = list.reduce((acc, s) => {
    const live = liveMap[s.key];
    return acc + (live && live.anyStock && live.bestPrice < s.price ? 1 : 0);
  }, 0);

  const compareKeys = [...new Set(sel.map((k) => liveMap[k]?.key ?? k))];

  const startEdit = (key: string, currentTarget: number | null) => {
    setEditingKey(key);
    setDraftTarget(currentTarget != null ? String(currentTarget) : "");
    setTargetErr(null);
  };

  const saveEdit = (e: React.FormEvent, key: string) => {
    e.preventDefault();
    const parsed = parseTargetPrice(draftTarget);
    if (parsed === "invalid") {
      setTargetErr(t.trackTargetErr);
      return;
    }
    setSavedTarget(key, parsed);
    setEditingKey(null);
    setTargetErr(null);
    buzz(10);
  };

  return (
    <>
      {(droppedCount > 0 || managePath) && (
        <div className="saved-banner">
          {droppedCount > 0 ? (
            <span className="drop-badge">{t.savedSummaryDrops(digits(droppedCount, lang))}</span>
          ) : (
            <span className="note">{t.savedNote}</span>
          )}
          <Link className="chip small lift" href={managePath ?? "/alerts"}>{t.trackManageLink} →</Link>
        </div>
      )}

      <ul className="results saved">
        {list.map((s) => {
          const live = liveMap[s.key];
          const title = cleanTitle(live?.name ?? s.name);
          const href = live?.href ?? s.href;
          const curPrice = live ? live.bestPrice : s.price;
          const curShop = live ? live.bestShopName : s.shop;
          const diff = live ? s.price - live.bestPrice : 0;
          const target = s.target !== undefined ? s.target : (alertTargets[s.key] ?? (live ? alertTargets[live.key] : null) ?? null);
          const targetHit = Boolean(live && live.anyStock && target != null && live.bestPrice <= target);
          const isEditing = editingKey === s.key;
          const showSubmeta = targetHit || Boolean(live && live.anyStock && diff !== 0) || Boolean(live?.isLow30);

          return (
            <li className="result" key={s.key}>
              <label className="pickbox">
                <input type="checkbox" checked={sel.includes(s.key)} onChange={() => flip(s.key)} aria-label={`${t.compare}: ${title}`} />
              </label>

              <div className="saved-body">
                <Link href={href} className="res-link lift">
                  <Pic p={{ key: live?.key ?? s.key, brand: s.brand, name: title, image: s.image }} />
                  <span className="res-body">
                    <span className="pname">{title}</span>
                    <span className="pmeta">
                      {s.brand}
                      {live && !live.anyStock && <span className="stock"> · {t.outOfStock}</span>}
                    </span>
                    {showSubmeta && (
                      <span className="res-submeta">
                        {targetHit && <span className="drop-badge">{t.savedTargetHit(tk(target!, lang))}</span>}
                        {live && live.anyStock && diff > 0 && (
                          <span className="live-diff">{t.savedLess(tk(diff, lang))}</span>
                        )}
                        {live && live.anyStock && diff < 0 && (
                          <span className="live-diff up">{t.savedMore(tk(Math.abs(diff), lang))} · {t.savedWas(tk(s.price, lang))}</span>
                        )}
                        {live?.isLow30 && <span className="low-pill">{t.low30}</span>}
                      </span>
                    )}
                  </span>
                  <span className="pprice">
                    <b>{tk(curPrice, lang)}</b>
                    <small>{t.at(curShop)}</small>
                  </span>
                </Link>

                <div className="saved-target">
                  {isEditing ? (
                    <form className="target-edit" onSubmit={(e) => saveEdit(e, s.key)} noValidate>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={t.trackTargetLabel}
                        placeholder={String(Math.max(1, Math.round(curPrice * 0.9)))}
                        value={draftTarget}
                        aria-invalid={targetErr ? "true" : "false"}
                        onChange={(e) => {
                          setDraftTarget(e.target.value);
                          if (targetErr && parseTargetPrice(e.target.value) !== "invalid") setTargetErr(null);
                        }}
                      />
                      <button type="submit" className="chip small primary lift">{t.savedSaveTarget}</button>
                      <button
                        type="button"
                        className="chip small lift"
                        onClick={() => {
                          setSavedTarget(s.key, null);
                          setEditingKey(null);
                          setTargetErr(null);
                        }}
                      >
                        {t.savedClearTarget}
                      </button>
                      {targetErr && <span className="error-msg" role="alert">{targetErr}</span>}
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="chip small lift"
                      onClick={() => startEdit(s.key, target)}
                    >
                      {target != null ? t.savedTargetSet(tk(target, lang)) : t.savedSetTarget}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="icon lift rm"
                aria-label={`${t.remove}: ${title}`}
                onClick={() => { buzz(6); removeSaved(s.key); }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="comparebar">
        {compareKeys.length >= 2 ? (
          <Link className="chip primary lift" href={`/compare?k=${compareKeys.join(",")}`} onClick={() => buzz(12)}>
            {t.compareN(digits(compareKeys.length, lang))} →
          </Link>
        ) : (
          <span className="note">{t.savedNote}</span>
        )}
      </div>
    </>
  );
}
