import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { getShopCount } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "How Dam Koto works",
  description: "How Dam Koto compares fixed-price shops across Bangladesh, checks fake discounts, and verifies delivery fees.",
};

export default async function AboutPage() {
  const lang = await getLang();
  const t = dict(lang);
  const shopCount = await getShopCount();

  const sections = lang === "bn"
    ? [
        {
          title: `১. ${digits(shopCount, "bn")}টি নির্দিষ্ট দামের দোকান, প্রতি রাতে আপডেট`,
          body: "দাম কত বাংলাদেশের নির্দিষ্ট দামের অনলাইন দোকানগুলোর পাবলিক পেজ ও ফিড প্রতি রাতে পরীক্ষা করে। কোনো পণ্যের প্রতিটি দোকানের দাম সরাসরি তাদের মূল পেজে লিংক করা থাকে—আমরা কখনো পণ্য বিক্রি করি না।",
        },
        {
          title: "২. ডেলিভারি ও COD মিলিয়ে আসল মোট খরচ",
          body: "কম দাম দেখালেও ডেলিভারি খরচ যোগ করলে অনেক সময় অন্য দোকান সস্তা হয়। পণ্যের পেজ ও তুলনার পাতায় আপনি ঢাকার ভেতরে বা বাইরে, এবং ক্যাশ অন ডেলিভারি বা অনলাইন পেমেন্ট বেছে মোট খরচ দেখতে পারবেন।",
        },
        {
          title: "৩. নকল বা বাড়ানো ছাড় যাচাই",
          body: "দোকানগুলো মাঝেমধ্যে সেলের ঠিক আগে নিয়মিত দাম বাড়িয়ে দেয় বা এমন দাম কেটে দেখায় যেটাতে কখনো বিক্রি হয়নি। আমরা ৩০ দিনের দামের ইতিহাস দেখে আসল সাশ্রয় হিসাব করি এবং সন্দেহজনক ছাড় চিহ্নিত করি।",
        },
        {
          title: "৪. ভুল দাম রিপোর্ট ও স্বয়ংক্রিয় রি-চেক বট",
          body: "কোনো পণ্যের দাম বা স্টক ভুল মনে হলে পণ্যের পেজ থেকেই জানাতে পারেন। আমাদের রি-চেক বট কয়েক ঘণ্টার মধ্যে দোকানের পেজটি পুনরায় যাচাই করে দাম বদলালে সাইটে আপডেট করে দেয়।",
        },
        {
          title: "৫. তথ্যের স্বচ্ছতা ও যোগাযোগ",
          body: "দাম কত প্রতিটি দোকানের robots.txt মেনে চলে, বর্ণনা বা ছবির গ্যালারি কপি করে না এবং প্রতিটি দামের সাথে দোকানের মূল লিংক দেখায়। কোনো দোকান তথ্য সরাতে বা ডেলিভারি নীতি আপডেট করতে চাইলে GitHub Issues-এ যোগাযোগ করতে পারেন।",
        },
      ]
    : [
        {
          title: `1. ${shopCount} fixed-price shops, checked nightly`,
          body: "Dam Koto checks public product pages and official feeds across fixed-price Bangladeshi retailers every night. Every price links directly back to the shop's own page — Dam Koto never sells products or accepts paid ranking.",
        },
        {
          title: "2. Total cost with delivery & COD",
          body: "A lower sticker price is not always cheaper at checkout. On any product or comparison page, toggle Inside Dhaka, Outside Dhaka, Cash on Delivery, or Online payment to rank shops by your true landed total (including free-shipping thresholds).",
        },
        {
          title: "3. Fake-discount detection",
          body: "When a shop raises its regular price shortly before a sale, or crosses out a price nobody actually paid over the past 30 days, Dam Koto surfaces the facts from stored price snapshots so you can spot inflated discounts immediately.",
        },
        {
          title: "4. Wrong-price reports with a 6-hour re-check bot",
          body: "Spot an outdated price or stock mismatch? Report it straight from the product page. An automated bot re-fetches that shop's page within a few hours and updates the listing if it changed.",
        },
        {
          title: "5. Public-data posture & shop contact",
          body: "We respect each site's robots.txt, crawl politely, never republish full product descriptions or photo sets, and show factual attributes only. Shop owners wanting to update delivery fees, official-seller notes, or request removal can reach us via GitHub Issues.",
        },
      ];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.about}</span>
      </nav>
      <section aria-labelledby="about-title">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h1 id="about-title" style={{ fontSize: "2.25rem" }}>{t.aboutTitle}</h1>
            <p className="note" style={{ maxWidth: "58ch" }}>{t.aboutIntro}</p>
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
            <Link className="chip primary lift" href="/shops">{t.viewAllShops} →</Link>
            <Link className="chip lift" href="/deals">{t.deals}</Link>
            <a className="chip lift" href="https://github.com/RalF-in/dam-koto/issues" target="_blank" rel="noopener noreferrer">
              GitHub Issues ↗
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
