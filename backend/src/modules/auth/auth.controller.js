import { env } from "../../config/env.js";
import { sendSuccess } from "../../utils/response.util.js";
import * as authService from "./auth.service.js";

export const COOKIE_NAME = "ekos_token";

const cookieOptions = {
  httpOnly: true,
  sameSite: env.COOKIE_SAMESITE,
  secure: env.COOKIE_SECURE,
  path: "/",
};

export async function register(req, res) {
  const data = await authService.register(req.body);
  sendSuccess(res, { status: 201, message: "Registrasi berhasil.", data });
}

export async function login(req, res) {
  const { token, expiresAt, ...data } = await authService.login(req.body);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, expires: expiresAt });
  sendSuccess(res, { message: "Login berhasil.", data });
}

export async function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  sendSuccess(res, { message: "Logout berhasil." });
}

export async function me(req, res) {
  const data = await authService.getMe(req.user);
  sendSuccess(res, { data });
}

export async function changePassword(req, res) {
  await authService.changePassword(req.user.id, req.body.newPassword);
  sendSuccess(res, { message: "Password berhasil diubah." });
}
