"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { dict, tk, type Lang } from "@/lib/i18n";
import { normalizeEmail, parseTargetPrice } from "@/lib/alerts";
import { buzz, upsertSaved } from "@/lib/saved";

type TrackItem = {
  key: string;
  name: string;
  brand: string | null;
  image: string | null;
  bestPrice: number;
  bestShopName: string;
  anyStock: boolean;
  low30: number | null;
  href: string;
};

type AlertMeRes = {
  verified: boolean;
  email: string | null;
  managePath: string | null;
  alerts: { itemKey: string; curKey: string; targetPrice: number | null; status: string }[];
};

export default function TrackButton({ item, lang }: { item: TrackItem; lang: Lang }) {
  const t = dict(lang);
  const uid = useId();
  const panelId = `${uid}-panel`;
  const targetId = `${uid}-target`;
  const targetHintId = `${uid}-target-hint`;
  const targetErrId = `${uid}-target-err`;
  const emailId = `${uid}-email`;
  const emailHintId = `${uid}-email-hint`;
  const emailErrId = `${uid}-email-err`;

  const targetRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [loadedMe, setLoadedMe] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [managePath, setManagePath] = useState<string | null>(null);
  const [useOtherEmail, setUseOtherEmail] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

  const [targetVal, setTargetVal] = useState("");
  const [emailVal, setEmailVal] = useState("");
  const [emailDirty, setEmailDirty] = useState(false);
  const [targetErr, setTargetErr] = useState<string | null>(null);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "active" | "pending" | "error"; msg: string; manage?: string } | null>(null);

  useEffect(() => {
    if (loadedMe) return;
    let alive = true;
    fetch("/api/alerts/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AlertMeRes | null) => {
        if (!alive || !data) return;
        setLoadedMe(true);
        if (data.verified && data.email) {
          setVerifiedEmail(data.email);
          setManagePath(data.managePath);
          const match = data.alerts.find(
            (a) => (a.itemKey === item.key || a.curKey === item.key) && a.status === "active",
          );
          if (match) {
            setIsTracking(true);
            if (match.targetPrice != null) setTargetVal(String(match.targetPrice));
          }
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [item.key, loadedMe]);

  const needEmailInput = !verifiedEmail || useOtherEmail;
  const preset10 = Math.max(1, Math.round(item.bestPrice * 0.9));
  const showLow30Preset = item.low30 != null && item.low30 > 0 && item.low30 < item.bestPrice && item.low30 !== preset10;

  const validateTarget = (raw: string) => {
    const parsed = parseTargetPrice(raw);
    if (parsed === "invalid") {
      setTargetErr(t.trackTargetErr);
      return false;
    }
    setTargetErr(null);
    return true;
  };

  const validateEmail = (raw: string) => {
    if (!needEmailInput) {
      setEmailErr(null);
      return true;
    }
    if (!normalizeEmail(raw)) {
      setEmailErr(t.trackEmailErr);
      return false;
    }
    setEmailErr(null);
    return true;
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResult(null);

    const tOk = validateTarget(targetVal);
    const eOk = validateEmail(emailVal);
    if (!tOk) {
      targetRef.current?.focus();
      return;
    }
    if (!eOk) {
      emailRef.current?.focus();
      return;
    }

    const parsedTarget = parseTargetPrice(targetVal);
    const finalTarget = parsedTarget === "invalid" ? null : parsedTarget;
    const submitEmail = needEmailInput ? emailVal.trim() : verifiedEmail!;

    setBusy(true);
    try {
      const r = await fetch("/api/alerts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: item.key,
          email: submitEmail,
          targetPrice: finalTarget,
          lang,
          website: honeypot,
        }),
      });
      const data = (await r.json().catch(() => null)) as {
        ok?: boolean;
        status?: "active" | "pending";
        email?: string;
        managePath?: string;
        error?: string;
      } | null;

      if (!r.ok || !data?.ok) {
        setResult({ kind: "error", msg: t.trackErrGeneric });
        return;
      }

      upsertSaved({
        key: item.key,
        name: item.name,
        brand: item.brand,
        image: item.image,
        price: item.bestPrice,
        shop: item.bestShopName,
        href: item.href,
        target: finalTarget,
      });

      const usedEmail = data.email ?? submitEmail;
      if (data.status === "active") {
        setIsTracking(true);
        if (data.managePath) setManagePath(data.managePath);
        setVerifiedEmail(usedEmail);
        setUseOtherEmail(false);
        setResult({ kind: "active", msg: t.trackActiveMsg(usedEmail), manage: data.managePath });
      } else {
        setResult({ kind: "pending", msg: t.trackPendingMsg(usedEmail) });
      }
      buzz(12);
    } catch {
      setResult({ kind: "error", msg: t.trackErrGeneric });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="trackwrap">
      <button
        type="button"
        className={`savebtn trackbtn lift${isTracking ? " on" : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          buzz(6);
          setOpen((v) => !v);
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill={isTracking ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span>{isTracking ? t.trackingOn : t.track}</span>
      </button>

      {open && (
        <form id={panelId} className="tform glass" onSubmit={submit} noValidate aria-label={t.track}>
          <p className="note">{t.trackNote}</p>

          <div className="tfield">
            <label htmlFor={targetId}>{t.trackTargetLabel}</label>
            <span id={targetHintId} className="hint">{t.trackTargetHint}</span>
            <input
              ref={targetRef}
              id={targetId}
              name="targetPrice"
              type="text"
              inputMode="numeric"
              enterKeyHint="next"
              placeholder={String(preset10)}
              value={targetVal}
              aria-invalid={targetErr ? "true" : "false"}
              aria-describedby={targetErr ? `${targetHintId} ${targetErrId}` : targetHintId}
              className={targetErr ? "field-invalid" : undefined}
              onChange={(e) => {
                setTargetVal(e.target.value);
                if (targetErr && parseTargetPrice(e.target.value) !== "invalid") setTargetErr(null);
              }}
              onBlur={(e) => validateTarget(e.target.value)}
            />
            {targetErr && (
              <div id={targetErrId} className="error-msg">
                <span role="img" aria-label="Error">!</span> {targetErr}
              </div>
            )}
            <div className="tpresets">
              <button
                type="button"
                className="chip small lift"
                aria-pressed={targetVal === String(preset10)}
                onClick={() => {
                  setTargetVal(String(preset10));
                  setTargetErr(null);
                }}
              >
                {t.trackPreset10(tk(preset10, lang))}
              </button>
              {showLow30Preset && (
                <button
                  type="button"
                  className="chip small lift"
                  aria-pressed={targetVal === String(item.low30)}
                  onClick={() => {
                    setTargetVal(String(item.low30!));
                    setTargetErr(null);
                  }}
                >
                  {t.trackPresetLow30(tk(item.low30!, lang))}
                </button>
              )}
            </div>
          </div>

          {needEmailInput ? (
            <div className="tfield">
              <label htmlFor={emailId}>
                {t.trackEmailLabel} <span aria-hidden="true">*</span>
              </label>
              <span id={emailHintId} className="hint">{t.trackEmailHint}</span>
              <input
                ref={emailRef}
                id={emailId}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                value={emailVal}
                aria-invalid={emailErr ? "true" : "false"}
                aria-describedby={emailErr ? `${emailHintId} ${emailErrId}` : emailHintId}
                className={emailErr ? "field-invalid" : undefined}
                onChange={(e) => {
                  setEmailDirty(true);
                  setEmailVal(e.target.value);
                  if (emailErr && normalizeEmail(e.target.value)) setEmailErr(null);
                }}
                onBlur={(e) => { if (emailDirty) validateEmail(e.target.value); }}
              />
              {emailErr && (
                <div id={emailErrId} className="error-msg">
                  <span role="img" aria-label="Error">!</span> {emailErr}
                </div>
              )}
            </div>
          ) : (
            <div className="tverified">
              <span className="note">{t.trackVerifiedAs(verifiedEmail!)}</span>
              <button type="button" className="chip small lift" onClick={() => setUseOtherEmail(true)}>
                {t.trackUseOtherEmail}
              </button>
            </div>
          )}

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
            <button type="submit" className="chip lift primary" disabled={busy}>
              {busy ? t.trackSaving : t.trackSubmit}
            </button>
            {managePath && (
              <Link className="chip small lift" href={managePath}>
                {t.trackManageLink} →
              </Link>
            )}
          </div>

          {result && (
            <p className={`tstatus note${result.kind === "error" ? " err" : ""}`} role={result.kind === "error" ? "alert" : "status"}>
              {result.msg}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
