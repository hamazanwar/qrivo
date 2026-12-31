import { Router } from "express";
import QRCode from "../models/QRCode.js";
import { auth } from "../middleware/auth.js";

const router = Router();
router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    res.json(
      await QRCode.find({ userId: req.user.userId }).sort({ createdAt: -1 }),
    );
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, qrType, content, customization } = req.body;
    if (!title?.trim() || !qrType || !content?.trim())
      return res
        .status(400)
        .json({ message: "Title, QR type and content are required." });
    const qr = await QRCode.create({
      userId: req.user.userId,
      title: title.trim(),
      qrType,
      content,
      customization,
    });
    res.status(201).json(qr);
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await QRCode.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!deleted)
      return res.status(404).json({ message: "QR code not found." });
    res.json({ message: "QR code deleted." });
  } catch (e) {
    next(e);
  }
});

export default router;
