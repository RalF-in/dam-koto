"use client";
import Link from "next/link";
import { useId, useState } from "react";
import Pic from "./Pic";
import { dict, fmtDate, tk, type Lang } from "@/lib/i18n";
import { cleanTitle, itemHref } from "@/lib/format";
import { normalizeEmail, parseTargetPrice } from "@/lib/alerts";
import type { AlertRow } from "@/lib/alerts-db";

export default function AlertsManager({
  lang,
  subscriber,
  initialAlerts,
  verified,
  unsub,
  invalidToken,
}: {
  lang: Lang;
  subscriber: { email: string; manageToken: string } | null;
  initialAlerts: AlertRow[];
  verified: boolean;
  unsub: boolean;
  invalidToken: boolean;
}) {
  const t = dict(lang);
  const uid = useId();
  const emailId = `${uid}-email`;
  const emailHintId = `${uid}-hint`;
  const emailErrId = `${uid}-err`;

  const [alerts, setAlerts] = useState<AlertRow[]>(initialAlerts);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftTarget, setDraftTarget] = useState("");
  const [targetErr, setTargetErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [reqEmail, setReqEmail] = useState("");
  const [reqErr, setReqErr] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [reqBusy, setReqBusy] = useState(false);
  const [reqSent, setReqSent] = useState(false);

  const sendManageLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizeEmail(reqEmail)) {
      setReqErr(t.trackEmailErr);
      return;
    }
    setReqErr(null);
    setReqBusy(true);
    try {
      const r = await fetch("/api/alerts/manage-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: reqEmail.trim(), lang, website: honeypot }),
      });
      if (r.ok) setReqSent(true);
      else setReqErr(t.trackErrGeneric);
    } catch {
      setReqErr(t.trackErrGeneric);
    } finally {
      setReqBusy(false);
    }
  };

  const saveTarget = async (e: React.FormEvent, a: AlertRow) => {
    e.preventDefault();
    if (!subscriber) return;
    const parsed = parseTargetPrice(draftTarget);
    if (parsed === "invalid") {
      setTargetErr(t.trackTargetErr);
      return;
    }
    setBusyId(a.id);
    setTargetErr(null);
    try {
      const r = await fetch(`/api/alerts/${a.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetPrice: parsed, t: subscriber.manageToken }),
      });
      const data = (await r.json().catch(() => null)) as {
        ok?: boolean;
        alert?: { targetPrice: number | null; status: AlertRow["status"] };
      } | null;
      if (r.ok && data?.ok && data.alert) {
        setAlerts((prev) =>
          prev.map((x) => (x.id === a.id ? { ...x, targetPrice: data.alert!.targetPrice, lastNotifiedPrice: null } : x)),
        );
        setEditingId(null);
      } else {
        setTargetErr(t.trackErrGeneric);
      }
    } catch {
      setTargetErr(t.trackErrGeneric);
    } finally {
      setBusyId(null);
    }
  };

  const toggleStatus = async (a: AlertRow) => {
    if (!subscriber || a.status === "pending") return;
    const nextStatus = a.status === "active" ? "unsubscribed" : "active";
    setBusyId(a.id);
    try {
      const r = await fetch(`/api/alerts/${a.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: nextStatus, t: subscriber.manageToken }),
      });
      const data = (await r.json().catch(() => null)) as { ok?: boolean; alert?: { status: AlertRow["status"] } } | null;
      if (r.ok && data?.ok && data.alert) {
        setAlerts((prev) =>
          prev.map((x) => (x.id === a.id ? { ...x, status: data.alert!.status, lastNotifiedPrice: null } : x)),
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const removeAlert = async (a: AlertRow) => {
    if (!subscriber) return;
    setBusyId(a.id);
    try {
      const r = await fetch(`/api/alerts/${a.id}?t=${encodeURIComponent(subscriber.manageToken)}`, {
        method: "DELETE",
      });
      if (r.ok) {
        setAlerts((prev) => prev.filter((x) => x.id !== a.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="alerts-wrap">
      {verified && (
        <p className="alert-banner glass ok" role="status">{t.alertsVerifiedBanner}</p>
      )}
      {unsub && (
        <p className="alert-banner glass" role="status">{t.alertsUnsubBanner}</p>
      )}
      {invalidToken && (
        <p className="alert-banner glass err" role="alert">{t.alertsInvalidToken}</p>
      )}

      {!subscriber ? (
        <form className="tform glass alerts-req" onSubmit={sendManageLink} noValidate>
          <h2>{t.alertsNeedLinkTitle}</h2>
          <p className="note">{t.alertsNeedLinkNote}</p>
          <div className="tfield">
            <label htmlFor={emailId}>{t.trackEmailLabel}</label>
            <span id={emailHintId} className="hint">{t.trackEmailHint}</span>
            <input
              id={emailId}
              name="email"
              type="email"
              required
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={reqEmail}
              aria-invalid={reqErr ? "true" : "false"}
              aria-describedby={reqErr ? `${emailHintId} ${emailErrId}` : emailHintId}
              className={reqErr ? "field-invalid" : undefined}
              onChange={(e) => {
                setReqEmail(e.target.value);
                if (reqErr && normalizeEmail(e.target.value)) setReqErr(null);
              }}
            />
            {reqErr && (
              <div id={emailErrId} className="error-msg">
                <span role="img" aria-label="Error">!</span> {reqErr}
              </div>
            )}
          </div>
          <input
            type="text"
            name="website"
            tabIndex={-1}
            aria-hidden="true"
            className="sr"
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
          <div className="factions">
            <button type="submit" className="chip lift primary" disabled={reqBusy}>
              {t.alertsSendLink}
            </button>
          </div>
          {reqSent && <p className="note tstatus" role="status">{t.alertsLinkSent}</p>}
        </form>
      ) : (
        <>
          <p className="notice">{t.trackVerifiedAs(subscriber.email)}</p>
          {!alerts.length ? (
            <p className="notice">{t.alertsEmpty}</p>
          ) : (
            <ul className="alerts-list">
              {alerts.map((a) => {
                const name = cleanTitle(a.name ?? a.curKey);
                const href = itemHref({ key: a.curKey, name });
                const isEditing = editingId === a.id;
                const statusLabel =
                  a.status === "active"
                    ? t.alertsStatusActive
                    : a.status === "pending"
                    ? t.alertsStatusPending
                    : t.alertsStatusPaused;

                return (
                  <li className="alert-card glass" key={a.id}>
                    <Link href={href} className="alert-item lift">
                      <Pic p={{ key: a.curKey, brand: a.brand, name, image: a.image }} />
                      <span>
                        <span className="pname">{name}</span>
                        <span className="deal-meta">
                          <span className={`drop-badge${a.status === "active" ? "" : " low"}`}>{statusLabel}</span>
                          <span>
                            {a.targetPrice != null ? t.alertsTarget(tk(a.targetPrice, lang)) : t.alertsAnyDrop}
                          </span>
                          {a.bestPrice != null && !a.anyStock && <span className="flag">{t.outOfStock}</span>}
                          {a.lastNotifiedPrice != null && a.lastNotifiedAt && (
                            <span>{t.alertsLastNotified(tk(a.lastNotifiedPrice, lang), fmtDate(a.lastNotifiedAt, lang))}</span>
                          )}
                        </span>
                      </span>
                      <span className="pprice">
                        {a.bestPrice != null ? (
                          <>
                            <b>{tk(a.bestPrice, lang)}</b>
                            {a.bestShopName && <small>{t.at(a.bestShopName)}</small>}
                          </>
                        ) : (
                          <small>{t.savedUnavailable}</small>
                        )}
                      </span>
                    </Link>

                    <div className="alert-actions">
                      {isEditing ? (
                        <form className="target-edit" onSubmit={(e) => saveTarget(e, a)} noValidate>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={t.trackTargetLabel}
                            placeholder={t.alertsAnyDrop}
                            value={draftTarget}
                            onChange={(e) => {
                              setDraftTarget(e.target.value);
                              if (targetErr && parseTargetPrice(e.target.value) !== "invalid") setTargetErr(null);
                            }}
                          />
                          <button type="submit" className="chip small primary lift" disabled={busyId === a.id}>
                            {t.savedSaveTarget}
                          </button>
                          <button
                            type="button"
                            className="chip small lift"
                            onClick={() => { setEditingId(null); setTargetErr(null); }}
                          >
                            {t.savedClearTarget}
                          </button>
                          {targetErr && <span className="error-msg" role="alert">{targetErr}</span>}
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="chip small lift"
                            onClick={() => {
                              setEditingId(a.id);
                              setDraftTarget(a.targetPrice != null ? String(a.targetPrice) : "");
                              setTargetErr(null);
                            }}
                          >
                            {t.alertsUpdateTarget}
                          </button>
                          {a.status !== "pending" && (
                            <button
                              type="button"
                              className="chip small lift"
                              disabled={busyId === a.id}
                              onClick={() => toggleStatus(a)}
                            >
                              {a.status === "active" ? t.alertsPause : t.alertsResume}
                            </button>
                          )}
                          <button
                            type="button"
                            className="chip small lift"
                            disabled={busyId === a.id}
                            onClick={() => removeAlert(a)}
                          >
                            {t.alertsDelete}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
