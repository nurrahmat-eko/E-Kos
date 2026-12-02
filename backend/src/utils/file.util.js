import fs from "node:fs/promises";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env.js";
import { AppError } from "./appError.js";

export const PRIVATE_CATEGORIES = ["identities", "payments", "complaints"];

export const FILE_TYPES = {
  JPEG: { mime: "image/jpeg", ext: "jpg", extensions: ["jpg", "jpeg"] },
  PNG: { mime: "image/png", ext: "png", extensions: ["png"] },
  PDF: { mime: "application/pdf", ext: "pdf", extensions: ["pdf"] },
};

const SAFE_FILENAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$/;

const storageRoot = () => path.resolve(env.STORAGE_ROOT);
const privateRoot = () => path.join(storageRoot(), "private");
const publicRoomsRoot = () => path.join(storageRoot(), "public", "rooms");

function invalidFile(message) {
  return new AppError(400, "INVALID_FILE", message);
}

/** Mendeteksi tipe berkas dari magic bytes. Mengembalikan { mime, ext } atau null. */
export function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return FILE_TYPES.JPEG;
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return FILE_TYPES.PNG;
  }
  if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
    return FILE_TYPES.PDF;
  }
  return null;
}

/**
 * Memastikan berkas hasil multer memenuhi tipe yang diizinkan.
 * MIME deklarasi, ekstensi nama asli, dan magic bytes harus konsisten.
 * allowedTypes: array nilai FILE_TYPES, contoh [FILE_TYPES.JPEG, FILE_TYPES.PNG].
 * Mengembalikan { mime, ext } hasil deteksi.
 */
export function assertAllowedFile(file, allowedTypes) {
  if (!file || !file.buffer) {
    throw invalidFile("Berkas wajib diunggah.");
  }
  const allowedLabel = allowedTypes.map((t) => t.ext.toUpperCase()).join(", ");
  const detected = detectFileType(file.buffer);
  const declaredExt = path
    .extname(file.originalname ?? "")
    .slice(1)
    .toLowerCase();

  const allowed =
    detected &&
    allowedTypes.some((t) => t.mime === detected.mime) &&
    file.mimetype === detected.mime &&
    detected.extensions.includes(declaredExt);

  if (!allowed) {
    throw invalidFile(
      `Berkas harus bertipe ${allowedLabel} dan isinya sesuai tipe.`,
    );
  }
  return { mime: detected.mime, ext: detected.ext };
}

/** Menyimpan berkas privat. Mengembalikan path relatif "<category>/<uuid>.<ext>". */
export async function savePrivateFile(category, buffer, ext) {
  if (!PRIVATE_CATEGORIES.includes(category)) {
    throw new Error(`Kategori berkas privat tidak dikenal: ${category}`);
  }
  const filename = `${uuidv4()}.${ext}`;
  const dir = path.join(privateRoot(), category);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), buffer);
  return `${category}/${filename}`;
}

/** Menyimpan foto kamar publik. Mengembalikan path relatif "rooms/<uuid>.<ext>". */
export async function savePublicRoomPhoto(buffer, ext) {
  const filename = `${uuidv4()}.${ext}`;
  await fs.mkdir(publicRoomsRoot(), { recursive: true });
  await fs.writeFile(path.join(publicRoomsRoot(), filename), buffer);
  return `rooms/${filename}`;
}

/** Menghapus berkas berdasarkan path relatif dari database. Tidak melempar jika gagal. */
export async function removeFileSafe(relPath) {
  if (!relPath || typeof relPath !== "string") return;
  try {
    const [category, filename, ...rest] = relPath.split("/");
    if (rest.length > 0) return;
    let target;
    if (category === "rooms") {
      target = resolveInside(publicRoomsRoot(), filename);
    } else {
      target = resolvePrivatePath(category, filename);
    }
    await fs.unlink(target);
  } catch {
    // Berkas sudah hilang atau path tidak sah: tidak ada yang perlu dihapus.
  }
}

function resolveInside(base, filename) {
  if (!filename || !SAFE_FILENAME.test(filename)) {
    throw new AppError(404, "NOT_FOUND", "Berkas tidak ditemukan.");
  }
  const resolved = path.resolve(base, filename);
  if (!resolved.startsWith(base + path.sep)) {
    throw new AppError(404, "NOT_FOUND", "Berkas tidak ditemukan.");
  }
  return resolved;
}

/** Path absolut berkas privat. Menolak kategori asing dan path traversal. */
export function resolvePrivatePath(category, filename) {
  if (!PRIVATE_CATEGORIES.includes(category)) {
    throw new AppError(404, "NOT_FOUND", "Berkas tidak ditemukan.");
  }
  return resolveInside(path.join(privateRoot(), category), filename);
}

/** URL siap pakai untuk path relatif di database. */
export function toFileUrl(relPath) {
  if (!relPath) return null;
  if (relPath.startsWith("rooms/")) return `/storage/${relPath}`;
  return `/api/v1/files/${relPath}`;
}
