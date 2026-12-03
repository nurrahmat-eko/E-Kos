import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import * as filesService from "./files.service.js";

export async function getFile(req, res) {
  const { category, filename } = req.validated.params;
  const file = await filesService.getAuthorizedFile(
    req.user,
    category,
    filename,
  );

  res.set({
    "Content-Type": file.mime,
    "Content-Length": String(file.size),
    "Content-Disposition": "inline",
    "Cache-Control": "private, no-store",
  });
  try {
    await pipeline(createReadStream(file.absolutePath), res);
  } catch (err) {
    // Header sudah terkirim: tidak bisa mengirim JSON error. Putuskan koneksi dan catat.
    req.log.error({ err }, "Gagal men-stream berkas");
    res.destroy(err);
  }
}
