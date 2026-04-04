const express = require("express");
const router = express.Router();
const Renewal = require("../models/Renewal");
const Subscription = require("../models/Subscription");
const Receipt = require("../models/Receipt");

// جلب كل التجديدات
router.get("/", async (req, res) => {
  try {
    const { phone, teacherName, from, to } = req.query;
    const filter = {};
    if (phone) filter.phone = { $regex: phone, $options: "i" };
    if (teacherName) filter.teacherName = teacherName;
    if (from) filter.date = { $gte: new Date(from) };
    if (to) filter.date = { ...filter.date, $lte: new Date(to + "T23:59:59.999Z") };
    const renewals = await Renewal.find(filter)
      .populate("subscription", "phone region grade status")
      .sort({ date: -1 });
    res.json(renewals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// تعديل تجديد
router.put("/:id", async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id);
    if (!renewal) return res.status(404).json({ message: "التجديد غير موجود" });

    const sub = await Subscription.findById(renewal.subscription);
    if (!sub) return res.status(404).json({ message: "الاشتراك غير موجود" });

    const teacher = sub.teachersDetails.find(
      t => t.teacherName === renewal.teacherName && t.subject === renewal.subject
    );
    if (!teacher) return res.status(404).json({ message: "المعلم/ة غير موجود" });

    const newHours = Number(req.body.newHours) || 0;
    const newAmount = Number(req.body.newAmount) || 0;
    const paidNow = Number(req.body.paidNow) || 0;

    const diffHours  = newHours - Number(renewal.newHours || 0);
    const diffAmount = newAmount - Number(renewal.newAmount || 0);
    const diffPaid   = paidNow - Number(renewal.paidNow || 0);

    // تحديث teachersDetails
    teacher.hours       = Math.max(0, (teacher.hours || 0) + diffHours);
    teacher.amount      = Math.max(0, (teacher.amount || 0) + diffAmount);
    teacher.paidAmount  = Math.max(0, (teacher.paidAmount || 0) + diffPaid);

    if (req.body.remainingDueDate) {
      sub.remainingDueDate = new Date(req.body.remainingDueDate);
    }

    // [إصلاح هام جداً] إجبار الداتابيز على حفظ التعديلات داخل المصفوفة
    sub.markModified('teachersDetails');
    await sub.save(); 

    // تحديث سجل التجديد نفسه
    renewal.newHours        = newHours;
    renewal.newAmount       = newAmount;
    renewal.paidNow         = paidNow;
    renewal.remaining       = Math.max(0, newAmount - paidNow);
    renewal.paymentMethod   = req.body.paymentMethod || renewal.paymentMethod;
    renewal.date            = req.body.date ? new Date(req.body.date) : renewal.date;
    renewal.statement       = req.body.statement || renewal.statement;
    
    if (req.body.remainingDueDate) {
      renewal.remainingDueDate = new Date(req.body.remainingDueDate);
    }

    // تحديث الإجماليات اللي بتظهر في الجدول بعد التعديل
    const updatedTeacher = sub.teachersDetails.find(
      t => t.teacherName === renewal.teacherName && t.subject === renewal.subject
    );
    renewal.totalHoursAfter  = updatedTeacher ? updatedTeacher.hours : teacher.hours;
    renewal.totalAmountAfter = updatedTeacher ? updatedTeacher.amount : teacher.amount;
    renewal.paidAmountAfter  = updatedTeacher ? updatedTeacher.paidAmount : teacher.paidAmount;
    renewal.remainingAfter   = updatedTeacher ? updatedTeacher.remainingAmount : teacher.remainingAmount;

    await renewal.save();

    // تحديث سند القبض المرتبط بطريقة آمنة بدون Regex لتجنب تعليق السيرفر
    if (diffPaid !== 0) {
      const receipts = await Receipt.find({ subscription: sub._id }).sort({ createdAt: -1 });
      const existingReceipt = receipts.find(r => r.statement && r.statement.includes(renewal.subject));

      if (existingReceipt) {
        existingReceipt.amount = Math.max(0, Number(existingReceipt.amount) + diffPaid);
        await existingReceipt.save();
      }
    }

    res.json({ message: "تم تعديل التجديد بنجاح", renewal });
  } catch (error) {
    console.error("Renewal Edit Error:", error);
    res.status(500).json({ message: "حدث خطأ في السيرفر", error: error.message });
  }
});

// حذف تجديد وعكس تأثيره
router.delete("/:id", async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id);
    if (!renewal) return res.status(404).json({ message: "التجديد غير موجود" });

    const sub = await Subscription.findById(renewal.subscription);
    if (sub) {
      const teacher = sub.teachersDetails.find(
        t => t.teacherName === renewal.teacherName && t.subject === renewal.subject
      );
      if (teacher) {
        teacher.hours      = Math.max(0, teacher.hours      - renewal.newHours);
        teacher.amount     = Math.max(0, teacher.amount     - renewal.newAmount);
        teacher.paidAmount = Math.max(0, teacher.paidAmount - renewal.paidNow);
        if (teacher.renewalsCount > 1) teacher.renewalsCount -= 1;
      }

      if (sub.renewalDates && sub.renewalDates.length > 0) {
        const renewalTime = new Date(renewal.date).getTime();
        sub.renewalDates = sub.renewalDates.filter(
          d => Math.abs(new Date(d).getTime() - renewalTime) > 60000
        );
      }

      sub.markModified('teachersDetails');
      await sub.save();

      if (renewal.paidNow > 0) {
        const receipts = await Receipt.find({ subscription: sub._id });
        const targetReceipt = receipts.find(r => r.amount === renewal.paidNow && r.statement && r.statement.includes(renewal.subject));
        if(targetReceipt) await Receipt.findByIdAndDelete(targetReceipt._id);
      }
    }

    await Renewal.findByIdAndDelete(req.params.id);
    res.json({ message: "تم حذف التجديد وعكس تأثيره بنجاح" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;