import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms of using Dam Koto, our independent price-comparison disclaimer, and retailer trademark notice.",
};

export default async function TermsPage() {
  const lang = await getLang();
  const t = dict(lang);

  const sections = lang === "bn"
    ? [
        {
          title: "১. দাম কত একটি নিরপেক্ষ তথ্য-তুলনার মাধ্যম, বিক্রেতা নয়",
          body: "দাম কত কোনো পণ্য বিক্রি, মজুদ, ডেলিভারি বা পেমেন্ট গ্রহণ করে না। আমরা শুধু বাংলাদেশের নির্দিষ্ট দামের অনলাইন দোকানগুলোর প্রকাশিত দাম এক জায়গায় তুলনা করে দেখাই এবং আপনাকে সরাসরি দোকানের মূল পেজে পাঠিয়ে দিই।",
        },
        {
          title: "২. কেনার আগে দোকানের চেকআউটে দাম যাচাই করুন",
          body: "আমরা প্রতি রাতে দোকানের পাবলিক পেজ থেকে দাম, স্টক ও ডেলিভারি চার্জ সংগ্রহ করি। তবুও দোকানগুলো যেকোনো সময় দাম, ছাড় বা স্টক বদলাতে পারে। অর্ডার চূড়ান্ত করার আগে অবশ্যই সংশ্লিষ্ট দোকানের ওয়েবসাইটে চূড়ান্ত মূল্য, ডেলিভারি চার্জ ও ওয়ারেন্টি শর্ত দেখে নেবেন।",
        },
        {
          title: "৩. পণ্যের মান, ডেলিভারি ও রিটার্ন নীতি",
          body: "পণ্যের আসলতা, ওয়ারেন্টি, ডেলিভারি সময়, রিফান্ড বা রিটার্ন সম্পূর্ণভাবে আপনি যে দোকান থেকে কিনছেন তাদের দায়িত্ব। কোনো ক্রয়-সংক্রান্ত সমস্যার জন্য সরাসরি ওই দোকানের সাথে যোগাযোগ করতে হবে।",
        },
        {
          title: "৪. ব্র্যান্ড নাম ও ট্রেডমার্ক",
          body: "সাইটে দেখানো সব পণ্যের নাম, ব্র্যান্ড নাম, দোকানের নাম এবং পণ্যের ছবি সংশ্লিষ্ট মালিকদের সম্পত্তি। এগুলো শুধু পণ্য শনাক্ত করা ও ন্যায্য দাম তুলনা করার উদ্দেশ্যে ব্যবহৃত হয়। বিশেষভাবে উল্লেখ না থাকলে কোনো দোকানের সাথে দাম কত-এর কোনো বাণিজ্যিক অনুমোদন বা অংশীদারিত্ব নেই।",
        },
        {
          title: "৫. ন্যায্য ব্যবহার ও স্বয়ংক্রিয় স্ক্র্যাপিং নিষেধ",
          body: "ব্যক্তিগত কেনাকাটার তুলনার জন্য দাম কত বিনামূল্যে ব্যবহার করতে পারেন। তবে সাইটের ওপর অতিরিক্ত চাপ সৃষ্টি করা, স্বয়ংক্রিয়ভাবে ডেটা কপি করা বা ভুল রিপোর্ট দিয়ে স্প্যাম করা নিষিদ্ধ।",
        },
        {
          title: "৬. দোকান বা তথ্য অপসারণ",
          body: "আপনি যদি কোনো দোকানের মালিক বা ব্র্যান্ড প্রতিনিধি হন এবং কোনো তালিকা সংশোধন বা অপসারণ করতে চান, তাহলে আমাদের যোগাযোগ ও অপসারণ পাতায় জানালে আমরা দ্রুত ব্যবস্থা নেব।",
        },
      ]
    : [
        {
          title: "1. Independent comparison guide — not a seller",
          body: "Dam Koto is an independent price-comparison directory for Bangladesh. We do not sell, store, ship, or accept payments for any product. Every listing links directly to the retailer's own website where you buy from them directly.",
        },
        {
          title: "2. Always verify final price at the shop's checkout",
          body: "Prices, stock status, and delivery fees are collected periodically from public shop pages and may change between updates. Delivery fees marked as estimated are approximations until confirmed with the shop. Always confirm the final checkout price, shipping fee, and warranty terms on the retailer's own site before paying.",
        },
        {
          title: "3. Orders, authenticity, and returns",
          body: "Product authenticity, warranty coverage, delivery, and refunds are solely the responsibility of the retailer you buy from. Dam Koto cannot guarantee retailer fulfillment or be held liable for losses arising from purchases made on external websites.",
        },
        {
          title: "4. Trademarks and fair identification",
          body: "All product names, brand names, shop names, and product thumbnails belong to their respective owners and are used strictly to identify the products being compared. Listing a shop does not imply affiliation or endorsement.",
        },
        {
          title: "5. Acceptable use",
          body: "Dam Koto is free for personal shopping comparisons. Automated scraping of Dam Koto, flooding the wrong-price report form, or attempting to disrupt the service is not permitted.",
        },
        {
          title: "6. Shop updates and removal requests",
          body: "If you represent a shop or brand and want to correct delivery rules, update official-seller status, or opt out of being listed, please reach out through our Contact & Removal page.",
        },
      ];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.termsNav}</span>
      </nav>
      <section aria-labelledby="terms-title">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h1 id="terms-title" style={{ fontSize: "2.25rem" }}>{t.termsTitle}</h1>
            <p className="note" style={{ maxWidth: "58ch" }}>{t.termsIntro}</p>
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
            <Link className="chip lift" href="/privacy">{t.privacyNav}</Link>
            <Link className="chip lift" href="/about">{t.about}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
