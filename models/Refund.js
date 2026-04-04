const mongoose = require("mongoose");

const refundSchema = new mongoose.Schema(
  {
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", required: true },
    phone: { type: String, required: true },
    paymentMethod: { type: String, required: true },
    amount: { type: Number, required: true },          // المبلغ المالي المسترد
    hoursRefunded: { type: Number, default: 0 },       // عدد الساعات المستردة
    teacherName: { type: String },                     // اسم المعلم
    subject: { type: String },                         // المادة
    date: { type: Date, default: Date.now },
    statement: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Refund", refundSchema);
