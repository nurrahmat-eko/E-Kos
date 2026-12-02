import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { z } from "zod";
import "../helpers/env.js";

process.env.API_RATE_LIMIT_MAX = "2";

const { validate } = await import("../../src/middlewares/validate.middleware.js");
const { apiLimiter } = await import("../../src/middlewares/rateLimit.middleware.js");
const { notFoundHandler, errorHandler } = await import(
  "../../src/middlewares/error.middleware.js"
);
const { uploadSingleImage, uploadRoomPhotos } = await import("../../src/config/multer.js");

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

function buildApp(setup) {
  const app = express();
  app.use(express.json());
  setup(app);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

test("validate: menyimpan hasil parse di req.validated dan mengganti req.body", async () => {
  const app = buildApp((a) =>
    a.post(
      "/x/:id",
      validate({
        params: z.object({ id: z.coerce.number().int() }),
        query: z.object({ page: z.coerce.number().default(1) }),
        body: z.object({ durationMonths: z.coerce.number().int() }),
      }),
      (req, res) => res.json({ validated: req.validated, body: req.body }),
    ),
  );
  const res = await request(app).post("/x/7?page=2").send({ durationMonths: "6" });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.validated, {
    params: { id: 7 },
    query: { page: 2 },
    body: { durationMonths: 6 },
  });
  assert.deepEqual(res.body.body, { durationMonths: 6 });
});

test("validate: kegagalan menjadi 400 VALIDATION_ERROR format SDD 5.1", async () => {
  const app = buildApp((a) =>
    a.post("/x", validate({ body: z.object({ email: z.email() }) }), (req, res) => res.json({})),
  );
  const res = await request(app).post("/x").send({ email: "bukan-email" });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.equal(res.body.error.details[0].path, "email");
});

test("apiLimiter: melewati batas menghasilkan 429 RATE_LIMITED", async () => {
  const app = buildApp((a) => a.get("/limited", apiLimiter, (req, res) => res.json({ ok: true })));
  assert.equal((await request(app).get("/limited")).status, 200);
  assert.equal((await request(app).get("/limited")).status, 200);
  const res = await request(app).get("/limited");
  assert.equal(res.status, 429);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, "RATE_LIMITED");
  assert.deepEqual(res.body.error.details, []);
});

test("multer: MIME di luar daftar ditolak 400 INVALID_FILE", async () => {
  const app = buildApp((a) =>
    a.post("/up", uploadSingleImage("file"), (req, res) => res.json({ ok: true })),
  );
  const res = await request(app).post("/up").attach("file", Buffer.from("%PDF-1.7"), {
    filename: "a.pdf",
    contentType: "application/pdf",
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_FILE");
});

test("multer: berkas > 5 MB ditolak 400 FILE_TOO_LARGE", async () => {
  const app = buildApp((a) =>
    a.post("/up", uploadSingleImage("file"), (req, res) => res.json({ ok: true })),
  );
  const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  const res = await request(app)
    .post("/up")
    .attach("file", big, { filename: "a.png", contentType: "image/png" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "FILE_TOO_LARGE");
});

test("multer: foto kamar maksimal 5 berkas", async () => {
  const app = buildApp((a) =>
    a.post("/rooms", uploadRoomPhotos(), (req, res) => res.json({ count: req.files.length })),
  );
  const send = (n) => {
    const r = request(app).post("/rooms");
    for (let i = 0; i < n; i++) {
      r.attach("photos", PNG, { filename: `p${i}.png`, contentType: "image/png" });
    }
    return r;
  };
  const ok = await send(5);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.count, 5);
  const tooMany = await send(6);
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.body.error.code, "INVALID_FILE");
});
