const mongoose = require("mongoose");

const trashSchema = new mongoose.Schema({
  type: { type: String, required: true }, // "subscription" | "receipt" | "refund" | "session"
  originalId: { type: String, required: true }, // الـ ID الأصلي
  serial: { type: Number }, // الرقم التسلسلي الأصلي
  data: { type: mongoose.Schema.Types.Mixed, required: true }, // البيانات كاملة
  deletedBy: { type: String, default: "" },
  deletedAt: { type: Date, default: Date.now },
  label: { type: String, default: "" }, // وصف مختصر للعرض
  
  // ✅ الحقول الجديدة لاستقبال البيانات المرتبطة عند حذف اشتراك كامل
  relatedReceipts: { type: Array, default: [] },
  relatedRefunds: { type: Array, default: [] },
  relatedSessions: { type: Array, default: [] }

}, { timestamps: true, strict: false });

module.exports = mongoose.model("Trash", trashSchema);