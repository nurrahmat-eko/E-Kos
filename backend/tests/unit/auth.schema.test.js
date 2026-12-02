import test from "node:test";
import assert from "node:assert/strict";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from "../../src/modules/auth/auth.schema.js";

test("register: email di-trim dan diubah ke huruf kecil", () => {
  const result = registerSchema.parse({
    name: "  Budi  ",
    email: "  Budi@EKOS.Local ",
    password: "rahasia123",
  });
  assert.deepEqual(result, { name: "Budi", email: "budi@ekos.local", password: "rahasia123" });
});

test("register: batas SRS-1.1 (nama 2-100, password minimal 8)", () => {
  const base = { name: "Budi", email: "b@ekos.local", password: "rahasia123" };
  assert.equal(registerSchema.safeParse({ ...base, name: "B" }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, name: "B".repeat(101) }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, name: "B".repeat(100) }).success, true);
  assert.equal(registerSchema.safeParse({ ...base, password: "1234567" }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, password: "12345678" }).success, true);
  assert.equal(registerSchema.safeParse({ ...base, email: "bukan-email" }).success, false);
});

test("login: email dan password wajib", () => {
  assert.equal(loginSchema.safeParse({ email: "a@b.test" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "a@b.test", password: "" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "A@B.test", password: "x" }).data.email, "a@b.test");
});

test("change-password: minimal 8 karakter dan konfirmasi harus cocok", () => {
  assert.equal(
    changePasswordSchema.safeParse({ newPassword: "1234567", confirmPassword: "1234567" }).success,
    false,
  );
  const mismatch = changePasswordSchema.safeParse({
    newPassword: "PasswordBaru1",
    confirmPassword: "PasswordLain1",
  });
  assert.equal(mismatch.success, false);
  assert.deepEqual(mismatch.error.issues[0].path, ["confirmPassword"]);
  assert.equal(
    changePasswordSchema.safeParse({ newPassword: "PasswordBaru1", confirmPassword: "PasswordBaru1" })
      .success,
    true,
  );
});
