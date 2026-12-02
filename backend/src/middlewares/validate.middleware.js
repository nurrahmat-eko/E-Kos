/**
 * validate({ body, query, params }) memvalidasi setiap bagian dengan skema Zod.
 * Hasil parse disimpan di req.validated karena req.query read-only di Express 5.
 * req.body diganti dengan hasil parse. ZodError diteruskan ke error handler.
 */
export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    try {
      const validated = {};
      if (params) validated.params = params.parse(req.params);
      if (query) validated.query = query.parse(req.query);
      if (body) {
        validated.body = body.parse(req.body ?? {});
        req.body = validated.body;
      }
      req.validated = validated;
      next();
    } catch (err) {
      next(err);
    }
  };
}
