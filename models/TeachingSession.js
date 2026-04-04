const mongoose = require("mongoose");

const teachingSessionSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true },
    teacherName: { type: String, required: true },
    date: { type: Date, required: true },
    hours: { type: Number, required: true },
    notes: { type: String },
    createdBy: { type: String, default: "" }, // اسم المستخدم أو المعلم اللي سجل الحصة
  },
  { timestamps: true },
);

module.exports = mongoose.model("TeachingSession", teachingSessionSchema);
