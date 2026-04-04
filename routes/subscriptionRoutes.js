const express = require("express");
const router = express.Router();
const Subscription = require("../models/Subscription");
const TeachingSession = require("../models/TeachingSession");
const Receipt = require("../models/Receipt");

// =====================================================
// POST - إنشاء اشتراك جديد (مع التحقق من عدم التكرار)
// =====================================================
router.post("/", async (req, res) => {
  try {
    // 1. التحقق من عدم تكرار رقم الهاتف قبل التسجيل
    const existingSubscription = await Subscription.findOne({ phone: req.body.phone });
    if (existingSubscription) {
      return res.status(400).json({ 
        message: "❌ هذا الرقم مسجل لدينا بالفعل في اشتراك سابق! يرجى مراجعة سجل الاشتراكات أو التجديد من هناك." 
      });
    }

    const newSubscription = new Subscription(req.body);
    const savedSubscription = await newSubscription.save();

    // سند قبض تلقائي للدفعة الأولى
    if (Number(savedSubscription.paidAmount) > 0) {
      await Receipt.create({
        subscription: savedSubscription._id,
        phone: savedSubscription.phone,
        paymentMethod: savedSubscription.paymentMethod,
        amount: Number(savedSubscription.paidAmount),
        date: savedSubscription.subscriptionDate,
        statement: "دفعة مقدمة عند تسجيل الاشتراك",
      });
    }

    res.status(201).json({
      message: "تم تسجيل الاشتراك وإصدار السند بنجاح!",
      data: savedSubscription,
    });
  } catch (error) {
    res.status(400).json({ message: "حدث خطأ أثناء التسجيل", error: error.message });
  }
});

// =====================================================
// GET - جلب كل الاشتراكات
// =====================================================
router.get("/", async (req, res) => {
  try {
    const subscriptions = await Subscription.find().sort({ createdAt: -1 }).lean();
    const allSessions = await TeachingSession.find();

    const updatedSubs = subscriptions.map((sub) => {
      sub.teachersDetails = sub.teachersDetails.map((teacher) => {
        const teacherSessions = allSessions.filter(
          (s) => s.phone === sub.phone && s.teacherName === teacher.teacherName
        );
        const consumed = teacherSessions.reduce((sum, s) => sum + Number(s.hours), 0);
        return { ...teacher, consumedHours: consumed, actualRemainingHours: teacher.hours - consumed };
      });
      return sub;
    });

    const Renewal = require("../models/Renewal");
    const renewalCounts = await Renewal.aggregate([
      { $group: { _id: "$subscription", count: { $sum: 1 }, dates: { $push: "$date" } } }
    ]);
    const renewalMap = {};
    renewalCounts.forEach((r) => { renewalMap[String(r._id)] = { count: r.count, dates: r.dates }; });

    const finalSubs = updatedSubs.map((sub) => {
      const rData = renewalMap[String(sub._id)];
      return { ...sub, renewalDates: rData ? rData.dates : [], renewalsTotal: rData ? rData.count : 0 };
    });

    res.json(finalSubs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// PUT /:id - تعديل الاشتراك وتعديل سند القبض
// =====================================================
router.put("/:id", async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "الاشتراك غير موجود" });

    // 1. حساب المدفوع القديم والجديد لمعرفة الفرق (Delta)
    const oldTotalPaid = sub.teachersDetails.reduce((s, t) => s + (Number(t.paidAmount) || 0), 0);
    const newTotalPaid = req.body.teachersDetails 
      ? req.body.teachersDetails.reduce((s, t) => s + (Number(t.paidAmount) || 0), 0) 
      : oldTotalPaid;
    
    const paidDiff = newTotalPaid - oldTotalPaid;

    // 2. تحديث الحقول الأساسية
    const updatableFields = [
      "phone", "region", "grade", "subscriptionDate",
      "paymentMethod", "remainingDueDate", "remainingAmount",
      "notes", "status",
    ];
    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) sub[field] = req.body[field];
    });

    // 3. تحديث تفاصيل المعلمين وتحويل الساعات والمبالغ لأرقام (لدعم الكسور)
    if (req.body.teachersDetails) {
      sub.teachersDetails = req.body.teachersDetails.map((t) => {
        const h = Number(t.hours) || 0;
        const a = Number(t.amount) || 0;
        const p = Number(t.paidAmount) || 0;
        return {
          ...t,
          hours: h,
          amount: a,
          paidAmount: p,
          remainingAmount: Math.max(0, a - p),
        };
      });
    }

    // 4. معالجة السند الأساسي بذكاء باستخدام الفرق (paidDiff)
    if (paidDiff !== 0) {
      const initialReceipt = await Receipt.findOne({
        subscription: sub._id,
        statement: "دفعة مقدمة عند تسجيل الاشتراك"
      });

      if (initialReceipt) {
        initialReceipt.amount = Number(initialReceipt.amount) + paidDiff;
        initialReceipt.paymentMethod = sub.paymentMethod;
        
        if (initialReceipt.amount <= 0) {
          await Receipt.findByIdAndDelete(initialReceipt._id);
        } else {
          await initialReceipt.save();
        }
      } else if (paidDiff > 0) {
        // إذا لم يكن هناك سند مبدئي وتم زيادة المدفوع، ننشئ واحداً
        await Receipt.create({
          subscription: sub._id,
          phone: sub.phone,
          paymentMethod: sub.paymentMethod || "كاش",
          amount: paidDiff,
          date: sub.subscriptionDate,
          statement: "دفعة مقدمة عند تسجيل الاشتراك",
        });
      }
    }

    // 5. حفظ التعديلات في الاشتراك
    await sub.save();

    // 6. إعادة حساب paidAmount و remainingAmount من السندات الفعلية
    const receipts = await Receipt.find({ subscription: sub._id });
    const Refund = require("../models/Refund");
    const refunds = await Refund.find({ subscription: sub._id });

    const totalReceipts = receipts.reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalRefunds  = refunds.reduce((s, r) => s + Number(r.amount || 0), 0);
    const actualPaid    = Math.max(0, totalReceipts - totalRefunds);
    const actualRemaining = Math.max(0, sub.totalAmount - actualPaid);

    // 7. تحديث القيم النهائية
    await Subscription.updateOne(
      { _id: sub._id },
      { $set: { paidAmount: actualPaid, remainingAmount: actualRemaining } }
    );

    const updated = await Subscription.findById(sub._id);
    res.status(200).json({
      message: "تم تعديل بيانات الاشتراك بنجاح!",
      data: updated,
    });
  } catch (error) {
    res.status(400).json({ message: "حدث خطأ أثناء التعديل", error: error.message });
  }
});

// =====================================================
// PUT /:id/renew - تجديد الاشتراك
// =====================================================
router.put("/:id/renew", async (req, res) => {
  try {
    const {
      teacherIndex, newHours, newAmount, paidNow,
      paymentMethod, date, renewalDate, statement, remainingDueDate,
    } = req.body;

    const paidNowNum = Number(paidNow) || 0;
    const renewDate = renewalDate || date || new Date();

    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "الاشتراك غير موجود" });

    const teacher = sub.teachersDetails[teacherIndex];
    teacher.hours   += Number(newHours);
    teacher.amount  += Number(newAmount);
    teacher.paidAmount += paidNowNum;
    teacher.remainingAmount = teacher.amount - teacher.paidAmount;
    teacher.renewalsCount = (teacher.renewalsCount || 1) + 1;

    if (!sub.renewalDates) sub.renewalDates = [];
    sub.renewalDates.push(new Date(renewDate));

    sub.totalAmount    += Number(newAmount);
    sub.paidAmount     += paidNowNum;
    sub.remainingAmount = sub.totalAmount - sub.paidAmount;

    if (sub.status === "ملغي") sub.status = "نشط";
    if (remainingDueDate) sub.remainingDueDate = new Date(remainingDueDate);

    await sub.save();

    // سند قبض للدفعة
    if (paidNowNum > 0) {
      await Receipt.create({
        subscription: sub._id,
        phone: sub.phone,
        paymentMethod: paymentMethod,
        amount: paidNowNum,
        date: new Date(renewDate),
        statement: statement || `تجديد اشتراك وزيادة ${newHours} ساعات لمادة ${teacher.subject}`,
      });
    }

    // سجل التجديد
    const Renewal = require("../models/Renewal");
    await Renewal.create({
      subscription: sub._id,
      phone: sub.phone,
      region: sub.region,
      grade: sub.grade,
      teacherName: teacher.teacherName,
      subject: teacher.subject,
      newHours: Number(newHours),
      newAmount: Number(newAmount),
      paidNow: paidNowNum,
      remaining: Number(newAmount) - paidNowNum,
      paymentMethod: paymentMethod || "",
      date: new Date(renewDate),
      statement: statement || `تجديد اشتراك وزيادة ${newHours} ساعات لمادة ${teacher.subject}`,
      totalHoursAfter: teacher.hours,
      totalAmountAfter: teacher.amount,
      paidAmountAfter: teacher.paidAmount,
      remainingAfter: teacher.remainingAmount,
      remainingDueDate: remainingDueDate ? new Date(remainingDueDate) : undefined,
    });

    res.status(200).json({ message: "تم تجديد الاشتراك وإضافة الساعات بنجاح", data: sub });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء التجديد", error: error.message });
  }
});

// =====================================================
// POST /bulk-import - استيراد من Excel
// =====================================================
router.post("/bulk-import", async (req, res) => {
  try {
    const { subscriptions } = req.body;
    if (!Array.isArray(subscriptions) || subscriptions.length === 0)
      return res.status(400).json({ message: "لا توجد بيانات للاستيراد" });

    let inserted = 0, skipped = 0, failed = 0;
    for (const sub of subscriptions) {
      if (!sub.subscriptionDate) { failed++; continue; }
      const parsedSubDate = new Date(sub.subscriptionDate);
      if (isNaN(parsedSubDate.getTime())) { failed++; continue; }
      let parsedRemainingDate;
      if (sub.remainingDueDate) {
        const d = new Date(sub.remainingDueDate);
        if (!isNaN(d.getTime())) parsedRemainingDate = d;
      }
      const existing = await Subscription.findOne({ phone: sub.phone, subscriptionDate: parsedSubDate });
      if (existing) { skipped++; continue; }

      const newSub = new Subscription({
        phone: sub.phone, region: sub.region, grade: sub.grade,
        subscriptionDate: parsedSubDate, paymentMethod: sub.paymentMethod || "كاش",
        remainingDueDate: parsedRemainingDate, notes: sub.notes || "",
        teachersDetails: sub.teachersDetails.map(t => ({
          teacherName: t.teacherName, subject: t.subject,
          hours: Number(t.hours) || 0, amount: Number(t.amount) || 0,
          paidAmount: Number(t.paidAmount) || 0,
        })),
        totalAmount: 0, paidAmount: 0, remainingAmount: 0,
      });
      await newSub.save();

      for (const t of sub.teachersDetails) {
        const paid = Number(t.paidAmount) || 0;
        if (paid > 0) {
          await Receipt.create({
            subscription: newSub._id, phone: newSub.phone,
            paymentMethod: sub.paymentMethod || "كاش", amount: paid,
            date: parsedSubDate,
            statement: `دفعة مقدمة عند تسجيل الاشتراك - ${t.subject}`,
          });
        }
      }
      inserted++;
    }
    res.status(201).json({ message: "تم الانتهاء من عملية الاستيراد", inserted, skipped, failed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// DELETE /:id - حذف اشتراك مع مشتملاته
// =====================================================
router.delete("/:id", async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "الاشتراك غير موجود" });

    const phone = sub.phone;

    // استدعاء الموديلات 
    const Refund = require("../models/Refund");
    const Renewal = require("../models/Renewal");
    const TeacherPayment = require("../models/TeacherPayment");
    const Trash = require("../models/Trash");

    // 1. جلب البيانات المرتبطة للاحتفاظ بها
    const relatedReceipts = await Receipt.find({
      subscription: sub._id,
    }).lean();
    const relatedRefunds = await Refund.find({ subscription: sub._id }).lean();
    const relatedSessions = await TeachingSession.find({ phone }).lean();

    // 2. حساب الرقم التسلسلي بطريقة سريعة ومحسنة لقواعد البيانات
    const serial = await Subscription.countDocuments({
      createdAt: { $lte: sub.createdAt },
    });

    // 3. التقاط اسم المستخدم الذي قام بالحذف
    const deletedBy = req.query?.deletedBy || req.body?.deletedBy || "مجهول";

    // 4. حفظ الاشتراك وسنداته في سلة المهملات أولاً
    await Trash.create({
      type: "subscription",
      originalId: String(sub._id),
      serial: serial > 0 ? serial : 1,
      label: `اشتراك ${sub.phone} — ${sub.region} — ${sub.grade}`,
      deletedBy: deletedBy,
      data: sub.toObject(),
      relatedReceipts: relatedReceipts,
      relatedRefunds: relatedRefunds,
      relatedSessions: relatedSessions,
    });

    // 5. الحذف الفعلي المتزامن (أسرع وأكثر أماناً)
    await Promise.all([
      Receipt.deleteMany({ subscription: sub._id }),
      Refund.deleteMany({ subscription: sub._id }),
      Renewal.deleteMany({ subscription: sub._id }),
      TeachingSession.deleteMany({ phone }),
      TeacherPayment.deleteMany({ clientPhone: phone }),
      Subscription.findByIdAndDelete(req.params.id),
    ]);

    res
      .status(200)
      .json({ message: "تم حذف الاشتراك وحفظه في سلة المهملات بنجاح" });
  } catch (error) {
    console.error("❌ تفاصيل خطأ الحذف:", error);
    res.status(500).json({
      message: "حدث خطأ أثناء الحذف.",
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }
});

module.exports = router;