import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact & Shop Removal",
  description: "Contact Dam Koto for shop removal (takedown) requests, verified delivery fee updates, new shop suggestions, or wrong-price issues.",
};

const ISSUES_URL = "https://github.com/RalF-in/dam-koto/issues/new";

export default async function ContactPage() {
  const lang = await getLang();
  const t = dict(lang);
  const email = process.env.CONTACT_EMAIL?.trim() || null;

  const cards = lang === "bn"
    ? [
        {
          title: "দোকান বা ব্র্যান্ড অপসারণ (Takedown / Opt-out)",
          body: "আপনি কোনো দোকানের মালিক বা অনুমোদিত প্রতিনিধি হলে এবং চান যে দাম কত আপনার দোকান বা নির্দিষ্ট কোনো পণ্য না দেখাক, তাহলে নিচের ইমেইল বা GitHub-এ আপনার দোকানের ডোমেইন উল্লেখ করে জানান। আমরা সাধারণত ৪৮ ঘণ্টার মধ্যে আপনার দোকানটি তালিকা থেকে সরিয়ে দিই।",
        },
        {
          title: "ডেলিভারি চার্জ বা অফিসিয়াল স্টোর তথ্য হালনাগাদ",
          body: "আপনার দোকানের ঢাকার ভেতরে/বাইরে ডেলিভারি চার্জ, ফ্রি-ডেলিভারি সীমা, ক্যাশ অন ডেলিভারি নীতি বা অফিসিয়াল ব্র্যান্ড স্টোরের তথ্য হালনাগাদ করতে চাইলে আপনার সাইটের ডেলিভারি নীতিমালার লিংকসহ জানান।",
        },
        {
          title: "নতুন দোকান যুক্ত করার অনুরোধ",
          body: "আমরা বাংলাদেশের নির্দিষ্ট দামের অনলাইন দোকানগুলোকে যুক্ত করি যেগুলোর পাবলিক ওয়েবসাইটে স্পষ্ট টাকা (BDT) মূল্য রয়েছে। আপনার পছন্দের কোনো দোকান যুক্ত করতে চাইলে তার ওয়েবসাইট ঠিকানা পাঠান।",
        },
        {
          title: "ক্রেতাদের জন্য ভুল দাম রিপোর্ট",
          body: "কোনো পণ্যের দাম বা স্টক ভুল দেখলে সরাসরি সেই পণ্যের পেজে গিয়ে 'ভুল দাম রিপোর্ট করুন' বাটন ব্যবহার করুন—আমাদের স্বয়ংক্রিয় বট কয়েক ঘণ্টার মধ্যেই সেটি পুনরায় যাচাই করে ঠিক করে দেবে।",
        },
      ]
    : [
        {
          title: "Shop or brand removal (Takedown / Opt-out)",
          body: "If you own or officially represent a shop or brand and would like your store or specific listings removed from Dam Koto, contact us with your domain name and official contact details. We honor removal requests promptly — typically within 48 hours.",
        },
        {
          title: "Update delivery fees or official-store status",
          body: "Want us to mark your Inside/Outside Dhaka delivery fee, free-shipping threshold, COD availability, or first-party brand status as verified? Send us the link to your published shipping or policy page and we will update it.",
        },
        {
          title: "Suggest a Bangladesh shop to add",
          body: "We list fixed-price online retailers in Bangladesh with clear public prices in BDT. Share a shop's website URL if you'd like to see it compared on Dam Koto.",
        },
        {
          title: "Shoppers: reporting a wrong price",
          body: "For the fastest fix on an outdated price or out-of-stock item, use the Report button directly on that product's page — our re-check bot automatically re-fetches the shop page within a few hours.",
        },
      ];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.contactNav}</span>
      </nav>
      <section aria-labelledby="contact-title">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h1 id="contact-title" style={{ fontSize: "2.25rem" }}>{t.contactTitle}</h1>
            <p className="note" style={{ maxWidth: "58ch" }}>{t.contactIntro}</p>
          </div>
        </div>
        <div className="about-wrap">
          <article className="about-card glass">
            <h2>{lang === "bn" ? "যোগাযোগের মাধ্যম" : "How to reach us"}</h2>
            <p>
              {email
                ? lang === "bn"
                  ? "যেকোনো অপসারণ অনুরোধ, ডেলিভারি চার্জ সংশোধন বা মতামতের জন্য সরাসরি ইমেইল করুন অথবা GitHub-এ বার্তা দিন:"
                  : "For takedown requests, delivery fee updates, or feedback, email us directly or open a request on GitHub:"
                : lang === "bn"
                  ? "অপসারণ অনুরোধ, ডেলিভারি চার্জ সংশোধন বা মতামতের জন্য আমাদের GitHub Issues পাতায় বার্তা দিন:"
                  : "For takedown requests, delivery fee updates, or feedback, open a request on our GitHub Issues page:"}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-xs)", marginTop: "var(--space-sm)" }}>
              {email && (
                <a className="chip primary lift" href={`mailto:${email}?subject=Dam%20Koto%20Inquiry`}>
                  {email} ↗
                </a>
              )}
              <a
                className={`chip lift${email ? "" : " primary"}`}
                href={ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {lang === "bn" ? "GitHub-এ অনুরোধ পাঠান ↗" : "Send a request on GitHub ↗"}
              </a>
            </div>
          </article>

          {cards.map((c) => (
            <article className="about-card glass" key={c.title}>
              <h2>{c.title}</h2>
              <p>{c.body}</p>
            </article>
          ))}

          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-xs)" }}>
            <Link className="chip lift" href="/shops">{t.viewAllShops}</Link>
            <Link className="chip lift" href="/about">{t.about}</Link>
            <Link className="chip lift" href="/privacy">{t.privacyNav}</Link>
            <Link className="chip lift" href="/terms">{t.termsNav}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
