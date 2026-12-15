"use client";
import { useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

type Shop = { listingId: number; shopName: string };

/** "Wrong price or info?" A small form under the shop list; reports go to /api/report and a bot re-checks the shop page. */
export default function ReportBox({ lang, shops }: { lang: Lang; shops: Shop[] }) {
  const t = dict(lang);
  const [state, setState] = useState<"idle" | "sending" | "done" | "fail">("idle");
  const reasons: [string, string][] = [["price", t.rPrice], ["stock", t.rStock], ["product", t.rProduct], ["other", t.rOther]];

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    try {
      const r = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listing: Number(f.get("listing")), reason: f.get("reason"), note: f.get("note") }),
      });
      setState(r.ok ? "done" : "fail");
    } catch {
      setState("fail");
    }
  };

  return (
    <details className="report">
      <summary className="chip small lift">{t.reportOpen}</summary>
      {state === "done" ? (
        <p className="note" role="status">{t.reportThanks}</p>
      ) : (
        <form className="rform glass" onSubmit={send}>
          {shops.length > 1 ? (
            <label>
              <span>{t.reportShop}</span>
              <select name="listing" required defaultValue="">
                <option value="" disabled>—</option>
                {shops.map((s) => <option key={s.listingId} value={s.listingId}>{s.shopName}</option>)}
              </select>
            </label>
          ) : (
            <input type="hidden" name="listing" value={shops[0]?.listingId} />
          )}
          <fieldset>
            <legend>{t.reportWhat}</legend>
            <div className="fchecks">
              {reasons.map(([v, l], i) => (
                <label className="check" key={v}><input type="radio" name="reason" value={v} required defaultChecked={i === 0} /><span>{l}</span></label>
              ))}
            </div>
          </fieldset>
          <label>
            <span>{t.reportNote}</span>
            <input name="note" maxLength={300} autoComplete="off" />
          </label>
          <div className="factions">
            <button className="chip lift primary" type="submit" disabled={state === "sending"}>{t.reportSend}</button>
            {state === "fail" && <span className="note" role="alert">{t.reportFail}</span>}
          </div>
        </form>
      )}
    </details>
  );
}
