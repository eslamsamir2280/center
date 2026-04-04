const mongoose = require("mongoose");

const renewalSchema = new mongoose.Schema(
  {
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", required: true },
    phone:        { type: String, required: true },
    region:       { type: String },
    grade:        { type: String },
    teacherName:  { type: String, required: true },
    subject:      { type: String, required: true },
    newHours:     { type: Number, required: true },   // الساعات المضافة
    newAmount:    { type: Number, required: true },   // المبلغ المضاف
    paidNow:      { type: Number, default: 0 },       // المدفوع عند التجديد
    remaining:    { type: Number, default: 0 },       // المتبقي بعد التجديد
    paymentMethod:{ type: String },
    remainingDueDate: { type: Date },
    date:         { type: Date, default: Date.now },  // تاريخ التجديد
    statement:    { type: String },
    // snapshot بعد التجديد
    totalHoursAfter:  { type: Number },
    totalAmountAfter: { type: Number },
    paidAmountAfter:  { type: Number },
    remainingAfter:   { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Renewal", renewalSchema);
