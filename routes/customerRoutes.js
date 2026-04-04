const express = require("express");
const router = express.Router();
const Subscription = require("../models/Subscription");
const Receipt = require("../models/Receipt");
const Refund = require("../models/Refund");
const TeachingSession = require("../models/TeachingSession");

// 1. جلب قائمة العملاء (تجميع من الاشتراكات)
router.get("/list", async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } });
    const customerMap = {};
    subscriptions.forEach(sub => {
      const phone = sub.phone;
      if (!customerMap[phone]) {
        customerMap[phone] = { _id: phone, region: sub.region, totalPaid: 0, totalRemaining: 0, totalAmount: 0, totalBookedHours: 0 };
      }
      customerMap[phone].totalPaid += Number(sub.paidAmount || 0);
      customerMap[phone].totalRemaining += Number(sub.remainingAmount || 0);
      customerMap[phone].totalAmount += Number(sub.totalAmount || 0);
      (sub.teachersDetails || []).forEach(t => {
        customerMap[phone].totalBookedHours += Number(t.hours || 0);
      });
    });
    res.json(Object.values(customerMap));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. كشف حساب عميل برقم الهاتف (يجمع الاشتراكات والسندات والمرتجعات)
router.get("/:phone/statement", async (req, res) => {
  try {
    const phone = req.params.phone;
const subscriptions = await Subscription.find({ phone });    const receipts = await Receipt.find({ phone });
    const refunds = await Refund.find({ phone });
    const sessions = await TeachingSession.find({ phone }); // <--- جلب الحصص

    res.json({ subscriptions, receipts, refunds, sessions }); // <--- إرسال الحصص مع الرد
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. مسارات ساعات التدريس
router.get("/sessions", async (req, res) => {
  try {
    const sessions = await TeachingSession.find().sort({ date: -1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/sessions", async (req, res) => {
  try {
    const { phone, teacherName, hours } = req.body;

    // 1. حساب الساعات الكلية المحجوزة لهذا الطالب مع هذا المدرس
    const subs = await Subscription.find({ phone, status: { $ne: "ملغي" } });
    let totalBooked = 0;
    subs.forEach((sub) => {
      sub.teachersDetails.forEach((t) => {
        if (t.teacherName === teacherName) totalBooked += Number(t.hours || 0);
      });
    });

    if (totalBooked === 0) {
      return res
        .status(400)
        .json({ message: "عفواً، هذا الطالب غير مشترك معك، أو اشتراكه ملغي." });
    }

    // 2. حساب الساعات التي تم أخذها بالفعل سابقاً
    const pastSessions = await TeachingSession.find({ phone, teacherName });
    const totalCompleted = pastSessions.reduce(
      (sum, s) => sum + Number(s.hours),
      0,
    );

    // 3. التحقق من الرصيد
    const remainingHours = totalBooked - totalCompleted;
    if (Number(hours) > remainingHours) {
      return res.status(400).json({
        message: `لا يمكن تسجيل الحصة! رصيد الطالب المتبقي هو (${remainingHours}) ساعة فقط، وأنت تحاول تسجيل (${hours}) ساعة.`,
      });
    }

    // 4. إذا كان الرصيد يسمح، قم بالحفظ
    const session = new TeachingSession(req.body);
    await session.save();
    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// حذف حصة
router.delete("/sessions/:id", async (req, res) => {
  try {
    await TeachingSession.findByIdAndDelete(req.params.id);
    res.json({ message: "تم حذف الحصة" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// تعديل حصة
router.put("/sessions/:id", async (req, res) => {
  try {
    const { phone, teacherName, hours } = req.body;

    // حساب الساعات المحجوزة
    const subs = await Subscription.find({ phone, status: { $ne: "ملغي" } });
    let totalBooked = 0;
    subs.forEach((sub) => {
      sub.teachersDetails.forEach((t) => {
        if (t.teacherName === teacherName) totalBooked += Number(t.hours || 0);
      });
    });

    // حساب المنجزة (باستثناء الحصة الحالية)
    const pastSessions = await TeachingSession.find({ phone, teacherName, _id: { $ne: req.params.id } });
    const totalCompleted = pastSessions.reduce((sum, s) => sum + Number(s.hours), 0);
    const remainingHours = totalBooked - totalCompleted;

    if (Number(hours) > remainingHours) {
      return res.status(400).json({
        message: `لا يمكن التعديل! الرصيد المتبقي هو (${remainingHours}) ساعة فقط.`,
      });
    }

    const updated = await TeachingSession.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. جلب المديونيات (رواتب الشهور المتبقية على الطلاب)
router.get("/dues", async (req, res) => {
  try {
    // جلب الاشتراكات غير الملغية والتي بها مبلغ متبقي
    const dues = await Subscription.find({
      remainingAmount: { $gt: 0 },
      status: { $ne: "ملغي" },
    }).sort({ remainingDueDate: 1 });
    res.json(dues);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
