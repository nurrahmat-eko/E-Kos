import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TEST_STORAGE_ROOT } from "../helpers/env.js";
import {
  assertAllowedFile,
  detectFileType,
  FILE_TYPES,
  removeFileSafe,
  resolvePrivatePath,
  savePrivateFile,
  savePublicRoomPhoto,
  toFileUrl,
} from "../../src/utils/file.util.js";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const PDF = Buffer.from("%PDF-1.7\n", "latin1");
const TEXT = Buffer.from("MZ ini bukan gambar", "utf8");

after(() => fs.rmSync(TEST_STORAGE_ROOT, { recursive: true, force: true }));

test("detectFileType mengenali JPEG, PNG, dan PDF dari magic bytes", () => {
  assert.equal(detectFileType(JPEG).mime, "image/jpeg");
  assert.equal(detectFileType(PNG).mime, "image/png");
  assert.equal(detectFileType(PDF).mime, "application/pdf");
});

test("detectFileType menolak isi yang tidak dikenal atau terlalu pendek", () => {
  assert.equal(detectFileType(TEXT), null);
  assert.equal(detectFileType(Buffer.alloc(0)), null);
  assert.equal(detectFileType(Buffer.from([0xff, 0xd8])), null);
  assert.equal(detectFileType(null), null);
});

test("assertAllowedFile menerima berkas yang MIME, ekstensi, dan isinya konsisten", () => {
  const result = assertAllowedFile(
    { buffer: JPEG, mimetype: "image/jpeg", originalname: "foto.JPEG" },
    [FILE_TYPES.JPEG, FILE_TYPES.PNG],
  );
  assert.deepEqual(result, { mime: "image/jpeg", ext: "jpg" });
});

test("assertAllowedFile menolak MIME palsu (isi teks, MIME gambar)", () => {
  assert.throws(
    () =>
      assertAllowedFile({ buffer: TEXT, mimetype: "image/png", originalname: "x.png" }, [
        FILE_TYPES.PNG,
      ]),
    (err) => err.statusCode === 400 && err.code === "INVALID_FILE",
  );
});

test("assertAllowedFile menolak tipe di luar daftar izin dan ekstensi tidak cocok", () => {
  const pdf = { buffer: PDF, mimetype: "application/pdf", originalname: "a.pdf" };
  assert.throws(() => assertAllowedFile(pdf, [FILE_TYPES.JPEG, FILE_TYPES.PNG]), {
    code: "INVALID_FILE",
  });
  const wrongExt = { buffer: PNG, mimetype: "image/png", originalname: "a.pdf" };
  assert.throws(() => assertAllowedFile(wrongExt, [FILE_TYPES.PNG]), { code: "INVALID_FILE" });
  assert.throws(() => assertAllowedFile(undefined, [FILE_TYPES.PNG]), { code: "INVALID_FILE" });
});

test("savePrivateFile menyimpan dengan nama uuid dan removeFileSafe menghapusnya", async () => {
  const rel = await savePrivateFile("payments", PNG, "png");
  assert.match(rel, /^payments\/[0-9a-f-]{36}\.png$/);
  const [category, filename] = rel.split("/");
  const abs = resolvePrivatePath(category, filename);
  assert.ok(fs.existsSync(abs));
  assert.ok(abs.startsWith(path.join(TEST_STORAGE_ROOT, "private")));

  await removeFileSafe(rel);
  assert.equal(fs.existsSync(abs), false);
  await removeFileSafe(rel); // kedua kali tidak melempar
});

test("savePublicRoomPhoto menyimpan di public/rooms", async () => {
  const rel = await savePublicRoomPhoto(JPEG, "jpg");
  assert.match(rel, /^rooms\/[0-9a-f-]{36}\.jpg$/);
  const abs = path.join(TEST_STORAGE_ROOT, "public", rel);
  assert.ok(fs.existsSync(abs));
  await removeFileSafe(rel);
  assert.equal(fs.existsSync(abs), false);
});

test("savePrivateFile menolak kategori tidak dikenal", async () => {
  await assert.rejects(() => savePrivateFile("../etc", PNG, "png"));
});

test("resolvePrivatePath menolak path traversal dan nama tidak sah", () => {
  const uuid = "123e4567-e89b-12d3-a456-426614174000";
  for (const [category, filename] of [
    ["payments", "../identities/" + uuid + ".png"],
    ["payments", "..\\" + uuid + ".png"],
    ["payments", "/etc/passwd"],
    ["payments", "%2e%2e%2f" + uuid + ".png"],
    ["payments", "secret.txt"],
    ["../payments", uuid + ".png"],
    ["rooms", uuid + ".png"],
    ["payments", ""],
  ]) {
    assert.throws(
      () => resolvePrivatePath(category, filename),
      (err) => err.statusCode === 404 && err.code === "NOT_FOUND",
      `${category}/${filename}`,
    );
  }
  assert.ok(resolvePrivatePath("payments", uuid + ".png").endsWith(uuid + ".png"));
});

test("toFileUrl membedakan berkas privat dan foto kamar", () => {
  assert.equal(toFileUrl("identities/abc.pdf"), "/api/v1/files/identities/abc.pdf");
  assert.equal(toFileUrl("rooms/abc.jpg"), "/storage/rooms/abc.jpg");
  assert.equal(toFileUrl(null), null);
});
