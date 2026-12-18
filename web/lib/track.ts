/** Fire-and-forget anonymous click count for a shop's outbound link. Never blocks navigation. */
export function trackShopClick(shopSlug: string): void {
  if (!shopSlug || typeof window === "undefined") return;
  const payload = JSON.stringify({ shop: shopSlug });
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/out", blob)) return;
    }
    fetch("/api/out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
