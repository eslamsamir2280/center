const express = require("express");
const router = express.Router();
const Refund = require("../models/Refund");
const Subscription = require("../models/Subscription");

router.get("/", async (req, res) => {
  try {
    const refunds = await Refund.find().populate("subscription").sort({ createdAt: -1 });
    res.json(refunds);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// مرتجع الساعات - المعيار الجديد
router.post("/", async (req, res) => {
  try {
    const { subscription: subscriptionId, phone, teacherIndex, hoursToRefund, manualAmount, paymentMethod, date, statement, cancelSubscription } = req.body;

    const sub = await Subscription.findById(subscriptionId);
    if (!sub) return res.status(404).json({ message: "الاشتراك غير موجود" });

    const teacher = sub.teachersDetails[teacherIndex];
    if (!teacher) return res.status(400).json({ message: "المعلم غير موجود" });

    const hours = Number(hoursToRefund) || 0;
    if (hours <= 0) return res.status(400).json({ message: "عدد الساعات يجب أن يكون أكبر من صفر" });

    const consumed = Number(teacher.consumedHours || 0);
    const maxRefundable = teacher.hours - consumed;
    if (hours > maxRefundable) {
      return res.status(400).json({ message: `الساعات المتاحة للاسترداد: ${maxRefundable} فقط` });
    }

    // المبلغ: يدوي إذا أدخله المستخدم، وإلا يُحسب تلقائياً
    const pricePerHour = teacher.hours > 0 ? teacher.amount / teacher.hours : 0;
    const autoAmount = Math.round(pricePerHour * hours);
    const refundAmount = (manualAmount !== undefined && manualAmount !== null && manualAmount !== "") ? Number(manualAmount) : autoAmount;

    const refund = new Refund({
      subscription: subscriptionId,
      phone,
      paymentMethod,
      amount: refundAmount,
      hoursRefunded: hours,
      teacherName: teacher.teacherName,
      subject: teacher.subject,
      date: date || new Date(),
      statement: statement || `مرتجع ${hours} ساعة من مادة ${teacher.subject} - أ. ${teacher.teacherName}`,
    });
    await refund.save();

    // خصم الساعات والمبلغ
    const remainingBeforeRefund = teacher.amount - teacher.paidAmount;
    teacher.hours -= hours;
    teacher.amount -= refundAmount;
    if (refundAmount > remainingBeforeRefund) {
      const fromPaid = refundAmount - remainingBeforeRefund;
      teacher.paidAmount = Math.max(0, teacher.paidAmount - fromPaid);
    }
    teacher.remainingAmount = teacher.amount - teacher.paidAmount;

    if (cancelSubscription) sub.status = "ملغي";

    await sub.save();
    res.status(201).json({ message: `تم استرداد ${hours} ساعة بمبلغ ${refundAmount} ج.م`, refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// حذف مرتجع وعكس تأثيره
router.delete("/:id", async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.id);
    if (!refund) return res.status(404).json({ message: "المرتجع غير موجود" });

    // عكس الأثر: إعادة الساعات والمبلغ للاشتراك
    if (refund.subscription) {
      const sub = await Subscription.findById(refund.subscription);
      if (sub && refund.teacherName) {
        const teacher = sub.teachersDetails.find(t => t.teacherName === refund.teacherName);
        if (teacher) {
          teacher.hours += Number(refund.hoursRefunded || 0);
          teacher.amount += Number(refund.amount || 0);
          teacher.paidAmount += Number(refund.amount || 0);
          teacher.remainingAmount = teacher.amount - teacher.paidAmount;
        }
        sub.totalAmount += Number(refund.amount || 0);
        sub.paidAmount += Number(refund.amount || 0);
        sub.remainingAmount = sub.totalAmount - sub.paidAmount;
        await sub.save();
      }
    }

    await Refund.findByIdAndDelete(req.params.id);
    res.json({ message: "تم حذف المرتجع وعكس تأثيره" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
router.put("/:id", async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.id);
    if (!refund) return res.status(404).json({ message: "المرتجع غير موجود" });
    refund.amount = req.body.amount || refund.amount;
    refund.paymentMethod = req.body.paymentMethod || refund.paymentMethod;
    refund.date = req.body.date ? new Date(req.body.date) : refund.date;
    refund.statement = req.body.statement || refund.statement;
    await refund.save();
    res.json({ message: "تم تعديل المرتجع", refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
