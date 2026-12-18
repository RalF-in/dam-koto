import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanTitle, itemHref, keyFromParam, sizeLabel } from "./format.ts";

test("cleanTitle removes trailing scrape date stamps while keeping product model years", () => {
  assert.equal(
    cleanTitle("Laneige Radian-C Sun Cream SPF50+ PA++++(50ml) 2026-12-27"),
    "Laneige Radian-C Sun Cream SPF50+ PA++++(50ml)",
  );
  assert.equal(
    cleanTitle("Mixsoon Galactomyces Ferment Essence (100ml) (2026-11-22)"),
    "Mixsoon Galactomyces Ferment Essence (100ml)",
  );
  assert.equal(cleanTitle("Apple MacBook Pro M4 2026"), "Apple MacBook Pro M4 2026");
});

test("itemHref, keyFromParam, and sizeLabel format cleanly", () => {
  const href = itemHref({ key: "p42", name: "Cetaphil Gentle Cleanser" });
  assert.equal(href, "/p/p42-cetaphil-gentle-cleanser");
  assert.equal(keyFromParam("p42-cetaphil-gentle-cleanser"), "p42");
  assert.equal(sizeLabel(250, "ml", "bn"), "২৫০\u00a0ml");
});
