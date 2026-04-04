const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    teacherName: { type: String, required: true },
    subject: { type: String, required: true },
    students: [
      {
        phone: { type: String, required: true },
      },
    ], // قائمة بهواتف الطلاب في هذه المجموعة
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Group", groupSchema);
