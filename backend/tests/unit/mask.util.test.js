import test from "node:test";
import assert from "node:assert/strict";
import { maskDestinationNumber } from "../../src/utils/mask.util.js";

test("menyisakan 4 karakter terakhir", () => {
  assert.equal(maskDestinationNumber("1234567890"), "******7890");
});

test("nomor pendek disensor seluruhnya", () => {
  assert.equal(maskDestinationNumber("1234"), "****");
  assert.equal(maskDestinationNumber("12"), "**");
});

test("nilai kosong aman", () => {
  assert.equal(maskDestinationNumber(""), "");
  assert.equal(maskDestinationNumber(null), "");
});
