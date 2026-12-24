/**
 * Memecah teks peraturan kos berversi dari backend menjadi daftar bagian/catatan
 * hanya jika teks aslinya memang memiliki judul/paragraf yang jelas.
 * Tidak pernah mengarang kategori baru. Mengembalikan [] jika sebaiknya tampil utuh.
 */
export function parseHouseRuleSections(content) {
  const raw = String(content || '').trim();
  if (!raw) return [];

  const blocks = raw
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length >= 2) {
    const parsed = [];
    let allStructured = true;

    for (const block of blocks) {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length >= 2) {
        const cleanTitle = lines[0]
          .replace(/^#+\s*/, '')
          .replace(/^\d+[.)]\s*/, '')
          .replace(/:$/, '')
          .trim();
        if (cleanTitle.length >= 2 && cleanTitle.length <= 60) {
          parsed.push({ title: cleanTitle, body: lines.slice(1).join('\n') });
          continue;
        }
      }

      if (lines.length === 1) {
        const m = lines[0].match(/^(?:\d+[.)]\s*)?([^:]{2,40}):\s+(.+)$/);
        if (m) {
          parsed.push({ title: m[1].trim(), body: m[2].trim() });
          continue;
        }
      }

      allStructured = false;
      break;
    }

    if (allStructured && parsed.length >= 2) {
      return parsed;
    }
  }

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length >= 2) {
    const parsedLines = [];
    let allLabeled = true;

    for (const line of lines) {
      const m = line.match(/^(?:\d+[.)]\s*)?([^:]{2,40}):\s+(.+)$/);
      if (m) {
        parsedLines.push({ title: m[1].trim(), body: m[2].trim() });
      } else {
        allLabeled = false;
        break;
      }
    }

    if (allLabeled && parsedLines.length >= 2) {
      return parsedLines;
    }
  }

  return [];
}
