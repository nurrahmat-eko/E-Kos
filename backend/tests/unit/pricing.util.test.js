import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPriceSimulation,
  calculateTotalRent,
} from "../../src/utils/pricing.util.js";

test("1.500.000 x 6 bulan x diskon 5% = 8.550.000", () => {
  assert.equal(calculateTotalRent(1_500_000, 6, 5), 8_550_000);
});

test("tanpa diskon", () => {
  assert.equal(calculateTotalRent(1_500_000, 1, 0), 1_500_000);
  assert.equal(calculateTotalRent(1_500_000, 12), 18_000_000);
});

test("pecahan .5 dibulatkan ke atas (round half-up)", () => {
  // 1 x 1 x 50% = 0,5 -> 1
  assert.equal(calculateTotalRent(1, 1, 50), 1);
  // 3 x 1 x 50% = 1,5 -> 2
  assert.equal(calculateTotalRent(3, 1, 50), 2);
  // 1 x 1 x 49% = 0,51 -> 1 dan 1 x 1 x 51% = 0,49 -> 0
  assert.equal(calculateTotalRent(1, 1, 49), 1);
  assert.equal(calculateTotalRent(1, 1, 51), 0);
});

test("diskon desimal dan Decimal string dari Prisma", () => {
  // 1.000.000 x 6 x (1 - 12,5%) = 5.250.000
  assert.equal(calculateTotalRent(1_000_000, 6, 12.5), 5_250_000);
  assert.equal(calculateTotalRent(1_000_000, 6, "12.50"), 5_250_000);
  // Nilai yang bermasalah di floating-point: 1.15 x 100 = 114.99999999999999
  assert.equal(calculateTotalRent(100_000, 1, 1.15), 98_850);
});

test("diskon 100% menghasilkan 0", () => {
  assert.equal(calculateTotalRent(1_500_000, 6, 100), 0);
});

test("input tidak valid ditolak", () => {
  assert.throws(() => calculateTotalRent(1_500_000.5, 6, 0), RangeError);
  assert.throws(() => calculateTotalRent(1_500_000, 0, 0), RangeError);
  assert.throws(() => calculateTotalRent(1_500_000, 6, -1), RangeError);
  assert.throws(() => calculateTotalRent(1_500_000, 6, 101), RangeError);
});

test("buildPriceSimulation menghasilkan 1, 6, 12 bulan", () => {
  const result = buildPriceSimulation(1_500_000, [
    { durationMonths: 6, discountPercent: "5.00" },
    { durationMonths: 12, discountPercent: 10 },
  ]);
  assert.deepEqual(result, [
    { durationMonths: 1, monthlyPrice: 1_500_000, discountPercent: 0, total: 1_500_000 },
    { durationMonths: 6, monthlyPrice: 1_500_000, discountPercent: 5, total: 8_550_000 },
    { durationMonths: 12, monthlyPrice: 1_500_000, discountPercent: 10, total: 16_200_000 },
  ]);
});

test("buildPriceSimulation kosong jika harga belum ditetapkan", () => {
  assert.deepEqual(buildPriceSimulation(null, []), []);
});
