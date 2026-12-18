import { test } from "node:test";
import assert from "node:assert/strict";
import { expandQuery, transliterate } from "./search.ts";

test("Banglish typos map to title words", () => {
  assert.deepEqual(expandQuery("sunscrin"), ["sunscreen"]);
  assert.deepEqual(expandQuery("lipstik"), ["lipstick"]);
  assert.deepEqual(expandQuery("fesh wash"), ["face", "wash"]);
  assert.deepEqual(expandQuery("hedfon"), ["headphone"]);
  assert.deepEqual(expandQuery("laptap"), ["laptop"]);
  assert.deepEqual(expandQuery("ghori"), ["watch"]);
});
test("Bangla script maps to English across categories", () => {
  assert.deepEqual(expandQuery("ফেসওয়াশ"), ["face", "wash"]);
  assert.deepEqual(expandQuery("নিভিয়া ক্রিম"), ["nivea", "cream"]);
  assert.deepEqual(expandQuery("সানস্ক্রিন দাম কত"), ["sunscreen"]);
  assert.deepEqual(expandQuery("ল্যাপটপ"), ["laptop"]);
  assert.deepEqual(expandQuery("পাঞ্জাবি"), ["panjabi"]);
  assert.deepEqual(expandQuery("মধু"), ["honey"]);
});
test("plain English passes through, stop words drop", () => {
  assert.deepEqual(expandQuery("The Ordinary Niacinamide 10%"), ["ordinary", "niacinamide", "10%"]);
  assert.deepEqual(expandQuery("cosrx price in bd"), ["cosrx"]);
  assert.deepEqual(expandQuery("   "), []);
});
test("unknown Bangla words are transliterated", () => {
  assert.equal(transliterate("কসমেটিক"), "kosometik");
  assert.ok(expandQuery("মিনিমালিস্ট")[0].startsWith("minimal"));
});
