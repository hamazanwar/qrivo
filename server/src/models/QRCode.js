import mongoose from "mongoose";

const qrCodeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    qrType: { type: String, required: true },
    content: { type: String, required: true },
    customization: {
      foreground: { type: String, default: "#171717" },
      background: { type: String, default: "#ffffff" },
      size: { type: Number, default: 512 },
      errorCorrectionLevel: { type: String, default: "H" },
    },
  },
  { timestamps: true },
);

export default mongoose.model("QRCode", qrCodeSchema);
