import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { FILE_TYPES, resolvePrivatePath } from "../../utils/file.util.js";

const MIME_BY_EXTENSION = {
  jpg: FILE_TYPES.JPEG.mime,
  png: FILE_TYPES.PNG.mime,
  pdf: FILE_TYPES.PDF.mime,
};

// Kategori -> pencarian pemilik berkas di database (SDD 3.3). Path disimpan relatif
// terhadap kategori, contoh `identities/<uuid>.pdf`.
const OWNER_LOOKUPS = {
  identities: (filePath) =>
    prisma.identityDocument.findFirst({
      where: { filePath },
      select: { userId: true },
    }),
  payments: (filePath) =>
    prisma.paymentTransaction.findFirst({
      where: { proofFilePath: filePath },
      select: { userId: true },
    }),
  complaints: (filePath) =>
    prisma.complaint.findFirst({
      where: { attachmentPath: filePath },
      select: { userId: true },
    }),
};

const notFound = () =>
  new AppError(404, "NOT_FOUND", "Berkas tidak ditemukan.");

/**
 * Memeriksa kepemilikan lalu mengembalikan info berkas untuk di-stream.
 * Hanya pemilik atau ADMIN yang boleh mengakses (proteksi IDOR, NFR-01).
 */
export async function getAuthorizedFile(user, category, filename) {
  const owner = await OWNER_LOOKUPS[category](`${category}/${filename}`);
  if (!owner) throw notFound();

  if (user.role !== "ADMIN" && owner.userId !== user.id) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki akses ke berkas ini.",
    );
  }

  const absolutePath = resolvePrivatePath(category, filename);
  let stat;
  try {
    stat = await fs.stat(absolutePath);
  } catch {
    throw notFound();
  }

  const ext = path.extname(filename).slice(1);
  return { absolutePath, size: stat.size, mime: MIME_BY_EXTENSION[ext] };
}
