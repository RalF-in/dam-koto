import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_DEPARTMENTS,
  BEAUTY_AISLES,
  departmentOfSlug,
  departmentOfType,
  groupOf,
  isBeautyAisle,
  typeMatchesGroup,
  typesIn,
} from "./categories.ts";

test("active departments cover 5 shopping verticals and hide books", () => {
  assert.deepEqual(
    ACTIVE_DEPARTMENTS.map((d) => d.slug),
    ["beauty", "electronics", "clothing", "home", "grocery"],
  );
});

test("beauty department unifies all 7 beauty aisles while legacy aisle slugs still resolve", () => {
  const beautyTypes = typesIn("beauty");
  assert.ok(beautyTypes.includes("cleanser"));
  assert.ok(beautyTypes.includes("sunscreen"));
  assert.ok(beautyTypes.includes("lips"));
  assert.ok(beautyTypes.includes("shampoo"));
  assert.ok(beautyTypes.includes("body"));
  assert.ok(beautyTypes.includes("fragrance"));
  assert.ok(beautyTypes.includes("personal"));
  assert.equal(typesIn("skincare").includes("lips"), false);
  for (const a of BEAUTY_AISLES) {
    assert.ok(groupOf(a.slug), `legacy slug ${a.slug} should resolve`);
    assert.equal(isBeautyAisle(a.slug), true);
    assert.equal(departmentOfSlug(a.slug), "beauty");
  }
});

test("departmentOfType and typeMatchesGroup map types cleanly", () => {
  assert.equal(departmentOfType("cleanser"), "beauty");
  assert.equal(departmentOfType("laptop"), "electronics");
  assert.equal(departmentOfType("saree"), "clothing");
  assert.equal(departmentOfType("furniture"), "home");
  assert.equal(departmentOfType("staples"), "grocery");
  assert.equal(typeMatchesGroup("cleanser", "beauty"), true);
  assert.equal(typeMatchesGroup("cleanser", "skincare"), true);
  assert.equal(typeMatchesGroup("laptop", "beauty"), false);
});
