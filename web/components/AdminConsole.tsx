"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminSnapshot } from "@/lib/admin-data";

function taka(v: number | null): string {
  return v == null ? "—" : `৳${v.toLocaleString("en-US")}`;
}

export function AdminSignIn() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      setPassword("");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="glass adm-login" onSubmit={onSubmit}>
      <label className="adm-label" htmlFor="admin-password">Admin password</label>
      <div className="adm-pw">
        <input
          id="admin-password"
          name="password"
          type={show ? "text" : "password"}
          autoComplete="current-password"
          enterKeyHint="done"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className="chip small"
          onClick={() => setShow((v) => !v)}
          aria-pressed={show}
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {error && <p className="adm-err" role="alert">{error}</p>}
      <button type="submit" className="chip primary" disabled={busy}>
        {busy ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export default function AdminConsole({ initial }: { initial: AdminSnapshot }) {
  const router = useRouter();
  const [matches, setMatches] = useState(initial.matches);
  const [reports, setReports] = useState(initial.reports);
  const [matchCount, setMatchCount] = useState(initial.reviewMatchCount);
  const [reportCount, setReportCount] = useState(initial.reviewReportCount);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const pct = Math.min(100, Math.round((initial.dbMb / initial.dbLimitMb) * 100));
  const staleShops = initial.shops.filter((s) => s.fresh_48h === 0);
  const healthyCount = initial.shops.length - staleShops.length;

  async function postAction(key: string, payload: Record<string, unknown>, onDone: () => void) {
    setBusyKey(key);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setMsg(data.error || "Action failed.");
        return;
      }
      onDone();
    } catch {
      setMsg("Network error. Please try again.");
    } finally {
      setBusyKey(null);
    }
  }

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="adm-wrap">
      <div className="adm-top">
        <p className="note">Changes save right away and appear on the public site after the next refresh.</p>
        <div className="adm-actions">
          <button type="button" className="chip small" onClick={() => router.refresh()}>Refresh</button>
          <button type="button" className="chip small" onClick={signOut}>Sign out</button>
        </div>
      </div>

      {msg && <p className="adm-err" role="alert">{msg}</p>}

      <section className="adm-grid" aria-label="System health">
        <div className="glass adm-stat">
          <span className="note">Database storage (free limit)</span>
          <strong className="num">{initial.dbMb} / {initial.dbLimitMb} MB ({pct}%)</strong>
          <div className="adm-bar" aria-hidden="true">
            <span className={pct >= 85 ? "crit" : pct >= 75 ? "warn" : ""} style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="glass adm-stat">
          <span className="note">Active shops updated (last 48h)</span>
          <strong className="num">{healthyCount} / {initial.shops.length}</strong>
          <span className="note">
            {staleShops.length === 0 ? "All active shops are updating" : `${staleShops.length} shop(s) returned 0 fresh items`}
          </span>
        </div>
        <div className="glass adm-stat">
          <span className="note">Waiting for review</span>
          <strong className="num">{matchCount} matches · {reportCount} reports</strong>
          <span className="note">Showing top 30 of each below</span>
        </div>
        <div className="glass adm-stat">
          <span className="note">Outbound shop clicks</span>
          <strong className="num">{initial.clicks7d.toLocaleString("en-US")} (7d) · {initial.clicks30d.toLocaleString("en-US")} (30d)</strong>
          <span className="note">
            {initial.topClickedShops.length > 0
              ? `Top: ${initial.topClickedShops.slice(0, 3).map((s) => `${s.name} (${s.clicks_7d})`).join(", ")}`
              : "Counts update anonymously when shoppers open a shop"}
          </span>
        </div>
      </section>

      {staleShops.length > 0 && (
        <section className="glass adm-box" aria-labelledby="stale-h">
          <h2 id="stale-h">Shops with zero updates in 48 hours</h2>
          <ul className="adm-stale">
            {staleShops.map((s) => (
              <li key={s.slug}>
                <strong>{s.name}</strong> ({s.slug}) — {s.total} saved items, last seen {s.last_seen ?? "never"}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="adm-section" aria-labelledby="matches-h">
        <div className="adm-sec-head">
          <h2 id="matches-h">Suggested product matches ({matchCount})</h2>
          <p className="note">Check if these two shop listings are the exact same product and size.</p>
        </div>
        {matches.length === 0 ? (
          <p className="glass adm-empty">No suggested matches waiting for review.</p>
        ) : (
          <div className="adm-list">
            {matches.map((m) => {
              const key = `m-${m.listing_a}-${m.listing_b}`;
              const busy = busyKey === key;
              return (
                <article key={key} className="glass adm-pair">
                  <div className="adm-pair-cols">
                    <div className="adm-item">
                      {m.image_a && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.image_a} alt="" className="adm-thumb" loading="lazy" referrerPolicy="no-referrer" />
                      )}
                      <div>
                        <span className="note">{m.shop_a}{m.size_a ? ` · ${m.size_a}` : ""}</span>
                        <a href={m.url_a} target="_blank" rel="noreferrer" className="adm-title">{m.title_a}</a>
                        <span className="num adm-price">{taka(m.price_a)}</span>
                      </div>
                    </div>
                    <div className="adm-item">
                      {m.image_b && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.image_b} alt="" className="adm-thumb" loading="lazy" referrerPolicy="no-referrer" />
                      )}
                      <div>
                        <span className="note">{m.shop_b}{m.size_b ? ` · ${m.size_b}` : ""}</span>
                        <a href={m.url_b} target="_blank" rel="noreferrer" className="adm-title">{m.title_b}</a>
                        <span className="num adm-price">{taka(m.price_b)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="adm-pair-foot">
                    <span className="note num">Match score: {m.score}</span>
                    <div className="adm-actions">
                      <button
                        type="button"
                        className="chip small primary"
                        disabled={busy}
                        onClick={() =>
                          postAction(
                            key,
                            { action: "match_approve", listing_a: m.listing_a, listing_b: m.listing_b },
                            () => {
                              setMatches((cur) => cur.filter((x) => !(x.listing_a === m.listing_a && x.listing_b === m.listing_b)));
                              setMatchCount((n) => Math.max(0, n - 1));
                            },
                          )
                        }
                      >
                        Same product
                      </button>
                      <button
                        type="button"
                        className="chip small"
                        disabled={busy}
                        onClick={() =>
                          postAction(
                            key,
                            { action: "match_reject", listing_a: m.listing_a, listing_b: m.listing_b },
                            () => {
                              setMatches((cur) => cur.filter((x) => !(x.listing_a === m.listing_a && x.listing_b === m.listing_b)));
                              setMatchCount((n) => Math.max(0, n - 1));
                            },
                          )
                        }
                      >
                        Not the same
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="adm-section" aria-labelledby="reports-h">
        <div className="adm-sec-head">
          <h2 id="reports-h">Visitor reports needing a look ({reportCount})</h2>
          <p className="note">Reports still waiting for the bot, or product/info issues the bot could not fix automatically.</p>
        </div>
        {reports.length === 0 ? (
          <p className="glass adm-empty">No visitor reports waiting for review.</p>
        ) : (
          <div className="adm-list">
            {reports.map((r) => {
              const key = `r-${r.id}`;
              const busy = busyKey === key;
              return (
                <article key={key} className="glass adm-report">
                  <div>
                    <span className="note">
                      {r.shop_name} · reason: <strong>{r.reason}</strong> · {r.n} report(s) · {r.outcome ? `bot: ${r.outcome}` : "pending bot"} · {r.last_at}
                    </span>
                    <a href={r.url} target="_blank" rel="noreferrer" className="adm-title">{r.title}</a>
                    <p className="note">
                      Reported price: {taka(r.seen_price)} · Current price: {taka(r.current_price)}
                      {r.note ? ` · Note: "${r.note}"` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="chip small"
                    disabled={busy}
                    onClick={() =>
                      postAction(key, { action: "report_resolve", id: r.id }, () => {
                        setReports((cur) => cur.filter((x) => x.id !== r.id));
                        setReportCount((n) => Math.max(0, n - 1));
                      })
                    }
                  >
                    Mark reviewed
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
