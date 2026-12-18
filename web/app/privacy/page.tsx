import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Dam Koto handles your privacy, saved items, optional price alerts, and aggregate analytics.",
};

export default async function PrivacyPage() {
  const lang = await getLang();
  const t = dict(lang);

  const sections = lang === "bn"
    ? [
        {
          title: "১. ব্রাউজ করতে কোনো অ্যাকাউন্ট লাগে না",
          body: "দাম কত-তে পণ্য খুঁজতে, দাম তুলনা করতে বা প্রিয় পণ্য সেভ করে রাখতে কোনো সাইন-আপ বা অ্যাকাউন্টের প্রয়োজন নেই। আপনার সেভ করা পণ্য, ভাষা, থিম ও ডেলিভারি পছন্দ শুধু আপনার নিজের ব্রাউজারেই (localStorage) সংরক্ষিত থাকে—আমাদের সার্ভারে পাঠানো হয় না।",
        },
        {
          title: "২. ঐচ্ছিক প্রাইস-ড্রপ ইমেইল অ্যালার্ট",
          body: "আপনি নিজে থেকে কোনো পণ্যের দাম কমলে ইমেইল অ্যালার্ট চালু করলে, আমরা শুধু আপনার ইমেইল ঠিকানা ও নির্বাচিত পণ্যের তালিকা সংরক্ষণ করি যাতে দাম কমলে আপনাকে জানাতে পারি। আমরা কখনো আপনার ইমেইল বিক্রি, ভাড়া বা মার্কেটিং স্প্যামে ব্যবহার করি না। প্রতিটি ইমেইলের নিচে এক-ক্লিক আনসাবস্ক্রাইব লিংক আছে এবং আপনি /alerts পাতা থেকে যেকোনো সময় সব অ্যালার্ট মুছে ফেলতে পারেন।",
        },
        {
          title: "৩. ভুল দাম রিপোর্ট",
          body: "কোনো পণ্যের দাম বা স্টক ভুল বলে রিপোর্ট করলে আমরা শুধু পণ্যের আইডি, রিপোর্টের কারণ ও আপনার ঐচ্ছিক মন্তব্য সংরক্ষণ করি যাতে আমাদের রি-চেক বট সেটি যাচাই করতে পারে। কোনো ব্যক্তিগত পরিচয় রাখা হয় না এবং সমাধান হওয়া রিপোর্ট ৩০ দিন পর স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়।",
        },
        {
          title: "৪. কুকি-মুক্ত পরিসংখ্যান ও দোকান ক্লিক গণনা",
          body: "সাইটটি কেমন চলছে তা বোঝার জন্য আমরা কুকি-মুক্ত ভিজিটর অ্যানালিটিক্স (Cloudflare Web Analytics) এবং প্রতিটি দোকানে দৈনিক মোট কতবার ক্লিক হয়েছে তার সাধারণ সংখ্যা ব্যবহার করতে পারি। এতে কোনো ব্যক্তিগত ট্র্যাকিং কুকি বা তৃতীয় পক্ষের বিজ্ঞাপন পিক্সেল নেই।",
        },
        {
          title: "৫. বাইরের অনলাইন দোকানের ওয়েবসাইট",
          body: "দাম কত থেকে কোনো দোকানের লিংকে ক্লিক করলে আপনি সরাসরি সেই দোকানের ওয়েবসাইটে চলে যান। সেই ওয়েবসাইটে আপনার তথ্য কীভাবে ব্যবহৃত হবে তা তাদের নিজস্ব প্রাইভেসি পলিসি দ্বারা নির্ধারিত হয়।",
        },
        {
          title: "৬. যোগাযোগ ও তথ্য মুছে ফেলা",
          body: "আপনার অ্যালার্ট ইমেইল বা প্রাইভেসি সংক্রান্ত যেকোনো অনুরোধের জন্য আমাদের যোগাযোগ পাতায় বার্তা পাঠাতে পারেন।",
        },
      ]
    : [
        {
          title: "1. No account required to browse",
          body: "You can search, compare prices, and save products on Dam Koto without creating an account. Your saved watchlist, language, theme, and delivery preferences stay in your own browser storage and are not sent to our servers.",
        },
        {
          title: "2. Optional price-drop email alerts",
          body: "If you choose to set up a price-drop alert, we store only your email address and the product alert settings needed to verify and notify you when prices fall. We never sell, rent, or use your email for unrelated marketing. Every email includes a one-click unsubscribe link, and you can delete your alerts anytime from the Price Alerts page.",
        },
        {
          title: "3. Wrong-price reports",
          body: "When you report an outdated price or stock issue, we store only the listing reference, reason, and your optional note so our automated re-check bot can verify it. We do not collect personal details with reports, and resolved reports are automatically deleted after 30 days.",
        },
        {
          title: "4. Cookie-free analytics and aggregate shop clicks",
          body: "To understand which categories and shops help shoppers most, we may use privacy-first, cookie-free page analytics (Cloudflare Web Analytics) and simple daily aggregate click counts per shop. We do not use advertising pixels, cross-site trackers, or sell visitor data.",
        },
        {
          title: "5. External retailer websites",
          body: "Clicking a shop link takes you directly to that Bangladeshi retailer's own website. Any purchases or data you enter on a retailer's site are governed by that retailer's privacy policy.",
        },
        {
          title: "6. Questions or data removal",
          body: "If you have questions about privacy or want an alert email removed immediately, reach us anytime through the Contact page.",
        },
      ];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.privacyNav}</span>
      </nav>
      <section aria-labelledby="privacy-title">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h1 id="privacy-title" style={{ fontSize: "2.25rem" }}>{t.privacyTitle}</h1>
            <p className="note" style={{ maxWidth: "58ch" }}>{t.privacyIntro}</p>
          </div>
        </div>
        <div className="about-wrap">
          {sections.map((s) => (
            <article className="about-card glass" key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </article>
          ))}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-xs)" }}>
            <Link className="chip primary lift" href="/contact">{t.contactNav} →</Link>
            <Link className="chip lift" href="/terms">{t.termsNav}</Link>
            <Link className="chip lift" href="/alerts">{t.alertsNav}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
