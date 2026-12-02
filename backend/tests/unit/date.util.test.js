import test from "node:test";
import assert from "node:assert/strict";
import "../helpers/env.js";
import {
  addCalendarMonths,
  calculateEndDate,
  diffDays,
  formatWIB,
  fromDbDate,
  nowWIB,
  todayWIB,
  toDbDate,
  wibDayBounds,
} from "../../src/utils/date.util.js";

test("addCalendarMonths: 31 Jan + 1 bulan = 28 Feb 2027", () => {
  assert.equal(addCalendarMonths("2027-01-31", 1), "2027-02-28");
});

test("addCalendarMonths: 31 Jan + 2 bulan = 31 Mar 2027", () => {
  assert.equal(addCalendarMonths("2027-01-31", 2), "2027-03-31");
});

test("addCalendarMonths: 29 Feb 2028 + 12 bulan = 28 Feb 2029", () => {
  assert.equal(addCalendarMonths("2028-02-29", 12), "2029-02-28");
});

test("addCalendarMonths: 31 Des + 1 bulan = 31 Jan tahun berikutnya", () => {
  assert.equal(addCalendarMonths("2026-12-31", 1), "2027-01-31");
});

test("addCalendarMonths: 31 Jan 2028 + 1 bulan = 29 Feb 2028 (kabisat)", () => {
  assert.equal(addCalendarMonths("2028-01-31", 1), "2028-02-29");
});

test("addCalendarMonths: 0 bulan tidak mengubah tanggal", () => {
  assert.equal(addCalendarMonths("2027-05-15", 0), "2027-05-15");
});

test("calculateEndDate memakai anchorDate asli, bukan hasil pemotongan sebelumnya", () => {
  // 31 Jan + 1 = 28 Feb, lalu perpanjang 1 bulan lagi (akumulasi 2) = 31 Mar.
  assert.equal(calculateEndDate("2027-01-31", 1), "2027-02-28");
  assert.equal(calculateEndDate("2027-01-31", 2), "2027-03-31");
});

test("calculateEndDate menerima Date dari kolom @db.Date", () => {
  assert.equal(calculateEndDate(toDbDate("2027-01-31"), 1), "2027-02-28");
});

test("addCalendarMonths menolak format dan tanggal tidak valid", () => {
  assert.throws(() => addCalendarMonths("2027-02-30", 1), RangeError);
  assert.throws(() => addCalendarMonths("31-01-2027", 1), RangeError);
});

test("toDbDate dan fromDbDate bolak-balik", () => {
  const date = toDbDate("2027-03-31");
  assert.equal(date.toISOString(), "2027-03-31T00:00:00.000Z");
  assert.equal(fromDbDate(date), "2027-03-31");
});

test("diffDays menghitung selisih hari kalender", () => {
  assert.equal(diffDays("2027-02-28", "2027-03-31"), 31);
  assert.equal(diffDays("2027-03-31", "2027-02-28"), -31);
  assert.equal(diffDays("2027-03-01", "2027-03-01"), 0);
});

test("formatWIB mengonversi UTC ke WIB (UTC+7)", () => {
  assert.equal(formatWIB(new Date("2027-01-31T17:30:00Z")), "2027-02-01 00:30:00");
});

test("todayWIB berformat yyyy-MM-dd dan nowWIB mengembalikan Date", () => {
  assert.match(todayWIB(), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(nowWIB() instanceof Date);
});

test("wibDayBounds: satu hari WIB dimulai 17:00 UTC hari sebelumnya", () => {
  const { start, end } = wibDayBounds("2027-02-01");
  assert.equal(start.toISOString(), "2027-01-31T17:00:00.000Z");
  assert.equal(end.toISOString(), "2027-02-01T16:59:59.999Z");
});
