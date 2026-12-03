import { AppError } from "../utils/appError.js";
import { findHtmlFields } from "../utils/sanitize.util.js";
/**
 * validate({ body, query, params }) memvalidasi setiap bagian dengan skema Zod.
 * Hasil parse disimpan di req.validated karena req.query read-only di Express 5.
 * req.body diganti dengan hasil parse. ZodError diteruskan ke error handler.
 * Setelah lolos Zod, teks yang berisi tag HTML ditolak dengan VALIDATION_ERROR (XSS).
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    try {
      const validated = {};
      if (params) validated.params = params.parse(req.params);
      if (query) validated.query = query.parse(req.query);
      if (body) validated.body = body.parse(req.body ?? {});
      const htmlFields = findHtmlFields({
        ...(validated.query && { query: validated.query }),
        ...(validated.body && { body: validated.body }),
      });
      if (htmlFields.length > 0) {
        throw new AppError(
          400,
          "VALIDATION_ERROR",
          "Data yang dikirim tidak valid.",
          htmlFields.map((d) => ({
            ...d,
            path: d.path.replace(/^(body|query)\.?/, ""),
          })),
        );
      }
      if (body) req.body = validated.body;
      req.validated = validated;
      next();
    } catch (err) {
      next(err);
    }
  };
}
