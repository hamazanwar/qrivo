import { Router } from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { auth } from "../middleware/auth.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/pdf",
    ];
    cb(
      allowed.includes(file.mimetype)
        ? null
        : new Error("Only PNG, JPG, WEBP and PDF files are allowed."),
      allowed.includes(file.mimetype),
    );
  },
});
router.post("/", auth, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "Choose a file to upload." });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "qrivo/uploads",
          resource_type:
            req.file.mimetype === "application/pdf" ? "raw" : "image",
          public_id: `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        },
        (err, value) => (err ? reject(err) : resolve(value)),
      );
      stream.end(req.file.buffer);
    });
    res
      .status(201)
      .json({
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
      });
  } catch (e) {
    next(e);
  }
});

export default router;
