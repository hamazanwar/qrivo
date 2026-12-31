import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import { sendResetOtp } from "../utils/mailer.js";

const router = Router();
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
});
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");
const signToken = (user) =>
  jwt.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (
      !name?.trim() ||
      !emailPattern.test(email || "") ||
      !password ||
      password.length < 8
    )
      return res
        .status(400)
        .json({
          message:
            "Enter a name, valid email and password of at least 8 characters.",
        });
    if (await User.exists({ email: email.toLowerCase().trim() }))
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 12),
    });
    res
      .status(201)
      .json({
        token: signToken(user),
        user: { id: user._id, name: user.name, email: user.email },
      });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    const user = await User.findOne({ email }).select("+password");
    if (
      !user ||
      !(await bcrypt.compare(req.body.password || "", user.password))
    )
      return res.status(401).json({ message: "Invalid email or password." });
    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (e) {
    next(e);
  }
});

router.post("/forgot-password", resetLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    if (!emailPattern.test(email))
      return res.status(400).json({ message: "Enter a valid email address." });
    const user = await User.findOne({ email });
    // Same response for known and unknown accounts to reduce account enumeration.
    if (!user)
      return res.json({
        message: "If an account exists, a reset code has been sent.",
      });
    if (
      user.resetOtpSentAt &&
      Date.now() - user.resetOtpSentAt.getTime() < 60_000
    )
      return res
        .status(429)
        .json({
          message: "Please wait one minute before requesting another code.",
        });
    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    user.resetOtpAttempts = 0;
    user.resetOtpSentAt = new Date();
    await user.save();
    try {
      await sendResetOtp(user.email, otp);
    } catch (mailError) {
      user.resetOtpHash = undefined;
      user.resetOtpExpiresAt = undefined;
      await user.save();
      return res
        .status(503)
        .json({
          message: "Email delivery failed. Check SMTP settings and try again.",
        });
    }
    res.json({ message: "If an account exists, a reset code has been sent." });
  } catch (e) {
    next(e);
  }
});

router.post("/verify-reset-otp", resetLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    const otp = String(req.body.otp || "");
    const user = await User.findOne({ email }).select("+resetOtpHash");
    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt < new Date()
    )
      return res
        .status(400)
        .json({ message: "Code is invalid or expired. Request a new one." });
    if (user.resetOtpAttempts >= 5)
      return res
        .status(429)
        .json({ message: "Too many attempts. Request a new code." });
    user.resetOtpAttempts += 1;
    if (hashOtp(otp) !== user.resetOtpHash) {
      await user.save();
      return res.status(400).json({ message: "Incorrect verification code." });
    }
    await user.save();
    const resetToken = jwt.sign(
      { userId: user._id, purpose: "password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "10m" },
    );
    res.json({ resetToken, message: "Email verified." });
  } catch (e) {
    next(e);
  }
});

router.post("/reset-password", resetLimiter, async (req, res, next) => {
  try {
    const { resetToken, password } = req.body;
    if (!password || password.length < 8)
      return res
        .status(400)
        .json({ message: "Password must contain at least 8 characters." });
    let payload;
    try {
      payload = jwt.verify(resetToken || "", process.env.JWT_SECRET);
    } catch {
      return res
        .status(400)
        .json({ message: "Reset session expired. Start again." });
    }
    if (payload.purpose !== "password-reset")
      return res.status(400).json({ message: "Invalid reset session." });
    const user = await User.findById(payload.userId).select("+resetOtpHash");
    if (
      !user?.resetOtpHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt < new Date()
    )
      return res
        .status(400)
        .json({ message: "Reset code expired. Request a new one." });
    user.password = await bcrypt.hash(password, 12);
    user.resetOtpHash = undefined;
    user.resetOtpExpiresAt = undefined;
    user.resetOtpAttempts = 0;
    await user.save();
    res.json({ message: "Password updated. Please log in." });
  } catch (e) {
    next(e);
  }
});

export default router;
