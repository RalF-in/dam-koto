import "server-only";
import { tk, type Lang } from "./i18n";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseSender(): { formatted: string; name: string; email: string } {
  const raw = (process.env.ALERT_FROM_EMAIL ?? "").trim();
  const m = /^(?:"?([^"<]+?)"?\s*)?<([^>\s]+@[^>\s]+)>$/.exec(raw);
  if (m) {
    const name = (m[1] || "Dam Koto").trim();
    const email = m[2].trim();
    return { formatted: `${name} <${email}>`, name, email };
  }
  if (raw && raw.includes("@")) {
    return { formatted: `Dam Koto <${raw}>`, name: "Dam Koto", email: raw };
  }
  return { formatted: "Dam Koto <alerts@damkoto.local>", name: "Dam Koto", email: "alerts@damkoto.local" };
}

export type SendResult = { ok: true; dryRun?: boolean } | { ok: false; error: string };

/** Sends a transactional email via Brevo or Resend over HTTP. Logs safely in dev if neither key is set. */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}): Promise<SendResult> {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const sender = parseSender();

  if (brevoKey) {
    try {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": brevoKey,
        },
        body: JSON.stringify({
          sender: { name: sender.name, email: sender.email },
          to: [{ email: opts.to }],
          subject: opts.subject,
          htmlContent: opts.html,
          textContent: opts.text,
          ...(opts.headers ? { headers: opts.headers } : {}),
        }),
      });
      if (!r.ok) {
        const msg = await r.text().catch(() => r.statusText);
        console.error("Brevo send failed", r.status, msg.slice(0, 300));
        return { ok: false, error: `Brevo ${r.status}` };
      }
      return { ok: true };
    } catch (e) {
      console.error("Brevo network error", e);
      return { ok: false, error: "Brevo network error" };
    }
  }

  if (resendKey) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${resendKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: sender.formatted,
          to: [opts.to],
          subject: opts.subject,
          html: opts.html,
          text: opts.text,
          ...(opts.headers ? { headers: opts.headers } : {}),
        }),
      });
      if (!r.ok) {
        const msg = await r.text().catch(() => r.statusText);
        console.error("Resend send failed", r.status, msg.slice(0, 300));
        return { ok: false, error: `Resend ${r.status}` };
      }
      return { ok: true };
    } catch (e) {
      console.error("Resend network error", e);
      return { ok: false, error: "Resend network error" };
    }
  }

  console.info("[email dry-run] No BREVO_API_KEY or RESEND_API_KEY set", {
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
  });
  return { ok: true, dryRun: true };
}

function wrapEmail(lang: Lang, title: string, bodyHtml: string, footerHtml: string): string {
  return `<!doctype html>
<html lang="${lang}">
<body style="margin:0;padding:24px 12px;background:#F5EFE3;color:#1D1A16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:1px solid #DFD2BA;border-radius:18px;padding:28px 24px;">
    <p style="margin:0 0 12px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#76561F;font-weight:700;">Dam Koto · দাম কত</p>
    <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#1D1A16;">${title}</h1>
    ${bodyHtml}
    <hr style="border:0;border-top:1px solid #E6DEC9;margin:24px 0 14px;" />
    <div style="font-size:12px;color:#5E574C;">${footerHtml}</div>
  </div>
</body>
</html>`;
}

export function buildVerifyEmail(opts: {
  lang: Lang;
  productName: string;
  currentPrice: number;
  targetPrice: number | null;
  verifyUrl: string;
  manageUrl: string;
}) {
  const { lang, productName, currentPrice, targetPrice, verifyUrl, manageUrl } = opts;
  const nameEsc = escapeHtml(productName);
  const priceStr = tk(currentPrice, lang);
  const targetStr = targetPrice != null ? tk(targetPrice, lang) : null;

  if (lang === "bn") {
    const subject = `দাম কত: আপনার প্রাইস অ্যালার্ট নিশ্চিত করুন`;
    const ruleText = targetStr
      ? `দাম ${targetStr} বা তার নিচে নামলে আপনাকে জানানো হবে (বর্তমান দাম ${priceStr})।`
      : `বর্তমান দাম ${priceStr} থেকে উল্লেখযোগ্যভাবে কমলে আপনাকে জানানো হবে।`;
    const html = wrapEmail(
      "bn",
      "আপনার প্রাইস অ্যালার্ট চালু করুন",
      `<p style="margin:0 0 12px;">আপনি <strong>${nameEsc}</strong> পণ্যটির দাম নজরে রাখতে চেয়েছেন।</p>
       <p style="margin:0 0 20px;color:#5E574C;">${escapeHtml(ruleText)}</p>
       <p style="margin:0 0 20px;">
         <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#1D1A16;color:#F5EFE3;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;">ইমেইল ভেরিফাই ও অ্যালার্ট চালু করুন</a>
       </p>
       <p style="margin:0;font-size:13px;color:#5E574C;">ভেরিফাই করার পর এই ব্রাউজারে আপনার ভবিষ্যতের অ্যালার্টগুলো সরাসরি চালু হবে।</p>`,
      `<p style="margin:0 0 6px;">আপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।</p>
       <p style="margin:0;"><a href="${escapeHtml(manageUrl)}" style="color:#5E574C;">সব অ্যালার্ট দেখুন বা বন্ধ করুন</a></p>`,
    );
    const text = `Dam Koto · দাম কত\n\n${productName}\n${ruleText}\n\nঅ্যালার্ট চালু করতে এই লিংকে যান:\n${verifyUrl}\n\nসব অ্যালার্ট দেখুন: ${manageUrl}`;
    return { subject, html, text };
  }

  const subject = `Confirm your Dam Koto price alert`;
  const ruleText = targetStr
    ? `We'll email you when the lowest in-stock price drops to ${targetStr} or less (currently ${priceStr}).`
    : `We'll email you whenever the lowest in-stock price drops meaningfully from ${priceStr}.`;
  const html = wrapEmail(
    "en",
    "Confirm your price alert",
    `<p style="margin:0 0 12px;">You asked to watch <strong>${nameEsc}</strong>.</p>
     <p style="margin:0 0 20px;color:#5E574C;">${escapeHtml(ruleText)}</p>
     <p style="margin:0 0 20px;">
       <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#1D1A16;color:#F5EFE3;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;">Verify email &amp; activate alert</a>
     </p>
     <p style="margin:0;font-size:13px;color:#5E574C;">Once verified, future alerts from this browser turn on immediately.</p>`,
    `<p style="margin:0 0 6px;">If you did not ask for this alert, you can safely ignore this email.</p>
     <p style="margin:0;"><a href="${escapeHtml(manageUrl)}" style="color:#5E574C;">Manage your alerts</a></p>`,
  );
  const text = `Dam Koto\n\nWatching: ${productName}\n${ruleText}\n\nVerify and activate:\n${verifyUrl}\n\nManage your alerts: ${manageUrl}`;
  return { subject, html, text };
}

export function buildManageLinkEmail(opts: { lang: Lang; manageUrl: string }) {
  const { lang, manageUrl } = opts;
  if (lang === "bn") {
    const subject = "দাম কত: আপনার প্রাইস অ্যালার্ট লিংক";
    const html = wrapEmail(
      "bn",
      "আপনার প্রাইস অ্যালার্ট দেখুন",
      `<p style="margin:0 0 18px;">আপনার সব নজরে রাখা পণ্য ও কাঙ্ক্ষিত দাম দেখতে নিচের লিংকে যান:</p>
       <p style="margin:0 0 18px;">
         <a href="${escapeHtml(manageUrl)}" style="display:inline-block;background:#1D1A16;color:#F5EFE3;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;">আমার অ্যালার্ট খুলুন</a>
       </p>`,
      `<p style="margin:0;">আপনি এই লিংক না চাইলে ইমেইলটি উপেক্ষা করতে পারেন।</p>`,
    );
    const text = `আপনার দাম কত প্রাইস অ্যালার্ট লিংক:\n${manageUrl}`;
    return { subject, html, text };
  }
  const subject = "Your Dam Koto price alerts link";
  const html = wrapEmail(
    "en",
    "Manage your price alerts",
    `<p style="margin:0 0 18px;">Open your private page to view live prices, update target prices, or pause alerts:</p>
     <p style="margin:0 0 18px;">
       <a href="${escapeHtml(manageUrl)}" style="display:inline-block;background:#1D1A16;color:#F5EFE3;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;">Open my alerts</a>
     </p>`,
    `<p style="margin:0;">If you did not request this link, you can safely ignore this email.</p>`,
  );
  const text = `Manage your Dam Koto price alerts:\n${manageUrl}`;
  return { subject, html, text };
}
