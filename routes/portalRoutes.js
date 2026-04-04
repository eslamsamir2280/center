const express = require("express");
const router = express.Router();
const { Teacher } = require("../models/Settings");
const Subscription = require("../models/Subscription");
const TeachingSession = require("../models/TeachingSession");
const Renewal = require("../models/Renewal");

// 1. تسجيل الدخول
router.post("/login", async (req, res) => {
  const { phone, password } = req.body;
  if (phone === "admin" && password === "admin") {
    return res.json({ role: "admin", name: "المدير العام" });
  }
  try {
    const teacher = await Teacher.findOne({ phone });
    if (teacher && password === teacher.password) {
      if (!teacher.isActive) return res.status(403).json({ message: "هذا الحساب موقوف من قبل الإدارة" });
      return res.json({ role: "teacher", name: teacher.name, phone: teacher.phone });
    }
    res.status(401).json({ message: "رقم الهاتف أو كلمة المرور غير صحيحة" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. جلب طلاب مدرس معين
router.get("/students/:teacherName", async (req, res) => {
  try {
    const { teacherName } = req.params;
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } });

    // بناء renewalDates من Renewal collection مجمعة بالـ phone
    const renewals = await Renewal.find({ teacherName });
    const renewalDatesMap = {};  // phone -> [dates]
    const renewalBreakdownMap = {}; // phone -> [{newHours, newAmount}]
    renewals.forEach(r => {
      if (!renewalDatesMap[r.phone]) renewalDatesMap[r.phone] = [];
      renewalDatesMap[r.phone].push(r.date);
      if (!renewalBreakdownMap[r.phone]) renewalBreakdownMap[r.phone] = [];
      renewalBreakdownMap[r.phone].push({ newHours: r.newHours, newAmount: r.newAmount });
    });

    let myStudents = [];
    subscriptions.forEach((sub) => {
      const teacherData = sub.teachersDetails.find(t => t.teacherName === teacherName);
      if (teacherData) {
        myStudents.push({
          phone: sub.phone,
          region: sub.region,
          grade: sub.grade,
          subject: teacherData.subject,
          bookedHours: teacherData.hours,
          renewalsCount: (teacherData.renewalsCount || 1) - 1,
          subscriptionDate: sub.subscriptionDate,
          renewalDates: renewalDatesMap[sub.phone] || [],
          renewalBreakdown: renewalBreakdownMap[sub.phone] || [],
        });
      }
    });

    res.json(myStudents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. جلب سجل حصص المدرس
router.get("/sessions/:teacherName", async (req, res) => {
  try {
    const sessions = await TeachingSession.find({ teacherName: req.params.teacherName }).sort({ date: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
