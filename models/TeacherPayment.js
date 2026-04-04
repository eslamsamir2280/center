const mongoose = require("mongoose");

const teacherPaymentSchema = new mongoose.Schema(
  {
    teacherName: { type: String, required: true },
    clientPhone: { type: String, required: true },
    periodFrom: { type: Date }, // بداية فترة الحساب
    periodTo: { type: Date }, // نهاية فترة الحساب
    dueHours: { type: Number, required: true }, // الساعات التي تم المحاسبة عليها
    amount: { type: Number, required: true }, // المبلغ المدفوع للمدرس
    date: { type: Date, default: Date.now }, // تاريخ الدفع
    notes: { type: String },
    paymentDate: { type: Date, default: Date.now }, // تاريخ الدفع الفعلي
    financialAccount: { type: String, default: "" }, // الحساب المالي اللي دُفع منه
  },
  { timestamps: true },
);

module.exports = mongoose.model("TeacherPayment", teacherPaymentSchema);
