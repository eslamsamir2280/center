const mongoose = require("mongoose");

// 1. المحافظات
const governorateSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
});

// 2. المناطق (مرتبطة بالمحافظة)
const regionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  governorate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Governorate",
    required: true,
  },
});

// 3. المراحل الدراسية
const stageSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
});

// 4. السنوات/الصفوف الدراسية (مرتبطة بالمرحلة)
const academicYearSchema = new mongoose.Schema({
  name: { type: String, required: true },
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "Stage", required: true },
});

// 5. المواد التعليمية (مرتبطة بالمرحلة والسنة الدراسية)
const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "Stage", required: true },
  academicYear: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "AcademicYear",
    required: true,
  },
});

// 6. المدرسين (مرتبطين بالمواد)
const teacherSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    specialty: { type: String, default: "" }, // التخصص - اختياري
    isActive: { type: Boolean, default: true }, // حساب نشط (نعم/لا)
    gender: { type: String, enum: ["ذكر", "أنثى"], required: true }, // النوع
    governorate: { type: mongoose.Schema.Types.ObjectId, ref: "Governorate", default: null }, // المحافظة - اختياري
    phone: { type: String, required: true },
    password: { type: String, required: true }, // كلمة المرور
  },
  { timestamps: true },
);

// 7. الحسابات المالية
const financialAccountSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

module.exports = {
  Governorate: mongoose.model("Governorate", governorateSchema),
  Region: mongoose.model("Region", regionSchema),
  Stage: mongoose.model("Stage", stageSchema),
  AcademicYear: mongoose.model("AcademicYear", academicYearSchema),
  Subject: mongoose.model("Subject", subjectSchema),
  Teacher: mongoose.model("Teacher", teacherSchema),
  FinancialAccount: mongoose.model("FinancialAccount", financialAccountSchema),
};
