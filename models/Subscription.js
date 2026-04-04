const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true },
    region: { type: String, required: true },
    grade: { type: String, required: true },

    teachersDetails: [
      {
        teacherName: { type: String, required: true },
        subject: { type: String, required: true },
        hours: { type: Number, required: true },
        amount: { type: Number, required: true }, // مبلغ المعلم الكلي
        paidAmount: { type: Number, default: 0 }, // المدفوع للمعلم
        remainingAmount: { type: Number, default: 0 }, // المتبقي للمعلم (سيتم حسابه تلقائياً)
        renewalsCount: { type: Number, default: 1 },
      },
    ],

    totalAmount: { type: Number, required: true }, // الإجمالي الكلي للاشتراك
    paidAmount: { type: Number, default: 0 }, // الإجمالي المدفوع
    remainingAmount: { type: Number, default: 0 }, // الإجمالي المتبقي (سيتم حسابه تلقائياً)
    remainingDueDate: { type: Date },
    paymentMethod: { type: String },
    paymentDate: { type: Date },

    status: { type: String, default: "نشط" },

    // التعديل هنا: شلنا الـ default وخليناه required عشان يجبر المستخدم يدخله
    subscriptionDate: { type: Date, required: true },
    notes: { type: String },
  renewalDates: [{ type: Date }],
    createdBy: { type: String, default: "" }, // اسم المستخدم الذي سجل الاشتراك
  },
  { timestamps: true },
);

// Mongoose Pre-save Hook: لضمان دقة الحسابات المالية قبل الحفظ
subscriptionSchema.pre("save", function () {
  let calculatedTotalAmount = 0;
  let calculatedPaidAmount = 0;

  if (this.teachersDetails && this.teachersDetails.length > 0) {
    this.teachersDetails.forEach((teacher) => {
      teacher.remainingAmount = (teacher.amount || 0) - (teacher.paidAmount || 0);
      calculatedTotalAmount += teacher.amount || 0;
      calculatedPaidAmount += teacher.paidAmount || 0;
    });
  }

  this.totalAmount = calculatedTotalAmount;
  this.paidAmount = calculatedPaidAmount;
  this.remainingAmount = this.totalAmount - this.paidAmount;
});

module.exports = mongoose.model("Subscription", subscriptionSchema);
