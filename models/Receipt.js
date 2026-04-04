const mongoose = require("mongoose");

const receiptSchema = new mongoose.Schema(
  {
    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    }, // ربط السند بالاشتراك
    phone: { type: String, required: true }, // رقم هاتف العميل
    paymentMethod: { type: String, required: true }, // طريقة الدفع
    amount: { type: Number, required: true }, // المبلغ المدفوع
    date: { type: Date, default: Date.now }, // تاريخ الدفع
    statement: { type: String, required: true }, // البيان
  },
  { timestamps: true },
);

module.exports = mongoose.model("Receipt", receiptSchema);
