import { Router } from "express";
import {
  googleCallbackController,
  deleteProfileController,
  login,
  logout,
  me,
  refresh,
  register,
  uploadProfileController
} from "../controller/auth.controller.js";
import { loginValidator, registerValidator } from "../validators/auth.validator.js";
import validate from "../middleware/validate.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import passport from "../config/passport.js"
import { config } from "../config/env.js";
import upload from "../config/multer.js";

const authRouter = Router();

/**
 * Registers a user account.
 * @name POST /register
 * @returns {void}
 */
authRouter.post("/register", registerValidator, validate, asyncHandler(register));

/**
 * Creates a user session.
 * @name POST /login
 * @returns {void}
 */
authRouter.post("/login", loginValidator, validate, asyncHandler(login));

/**
 * Rotates a refresh token stored in an httpOnly cookie.
 * @name POST /refresh
 * @returns {void}
 */
authRouter.post("/refresh", asyncHandler(refresh));

/**
 * Revokes the current refresh token and clears its cookie.
 * @name POST /logout
 * @returns {void}
 */
authRouter.post("/logout", asyncHandler(logout));

/**
 * Returns the current user's public profile.
 * @name GET /me
 * @returns {void}
 */
authRouter.get("/me", authMiddleware, asyncHandler(me));

authRouter.get("/google", passport.authenticate("google", {
  prompt: "select_account",
  session: false,
  scope: ["profile", "email"]
}))

authRouter.get("/google/callback", passport.authenticate("google", {
  failureRedirect: `${config.clientUrl}/login?error=google_auth_failed`,
  session: false
}),
  asyncHandler(googleCallbackController))


authRouter.post("/uploadImage", authMiddleware, upload.single("image"), asyncHandler(uploadProfileController))
authRouter.delete("/uploadImage", authMiddleware, asyncHandler(deleteProfileController))

export default authRouter;