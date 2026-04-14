const express = require("express");
const router = express.Router();
const Subscription = require("../models/Subscription");
const TeachingSession = require("../models/TeachingSession");
const TeacherPayment = require("../models/TeacherPayment");
const Receipt = require("../models/Receipt");
const Renewal = require("../models/Renewal");
const { Teacher } = require("../models/Settings");

// 1. حساب المستحقات بناءً على فترة زمنية
router.get("/calculate", async (req, res) => {
  try {
    const { from, to, teacherName, region } = req.query;

    const subFilter = { status: { $ne: "ملغي" } };
    if (region) subFilter.region = region;

    const subscriptions = await Subscription.find(subFilter);
    const allSessions = await TeachingSession.find();
    const allPayments = await TeacherPayment.find();

    let reportMap = {};

    subscriptions.forEach((sub) => {
      sub.teachersDetails.forEach((teacher) => {
        if (teacherName && teacher.teacherName !== teacherName) return;
        const key = `${teacher.teacherName}-${sub.phone}`;
        if (!reportMap[key]) {
          reportMap[key] = {
            teacherName: teacher.teacherName,
            clientPhone: sub.phone,
            grade: sub.grade,
            region: sub.region,
            subscriptionId: sub._id,
            clientRemainingAmount: 0,
            totalBooked: 0,
            renewalsCount: 0,
            completedInPeriod: 0,
            completedAllTime: 0,
            sessionDates: [],
          };
        }
        reportMap[key].clientRemainingAmount = Math.max(
          reportMap[key].clientRemainingAmount,
          Number(sub.remainingAmount || 0)
        );
        reportMap[key].totalBooked += Number(teacher.hours || 0);
        reportMap[key].renewalsCount = Math.max(reportMap[key].renewalsCount, (teacher.renewalsCount || 1) - 1);
      });
    });

    allSessions.forEach((session) => {
      const tName = (session.teacherName || "").trim();
      const tPhone = (session.phone || "").trim();
      const key = `${tName}-${tPhone}`;

      const matchedKey = Object.keys(reportMap).find(k => {
        const [kName, kPhone] = k.split("-");
        return kName.trim() === tName && kPhone.trim() === tPhone;
      }) || key;

      if (!reportMap[matchedKey]) return;

      reportMap[matchedKey].completedAllTime += Number(session.hours || 0);

      const rawDate = session.date;
      const sessionDate = rawDate ? new Date(rawDate) : null;
      if (!sessionDate || isNaN(sessionDate.getTime())) return;

      let inPeriod = true;
      if (from) {
        const fromDate = new Date(from + "T00:00:00.000Z");
        if (sessionDate < fromDate) inPeriod = false;
      }
      if (to) {
        const toDate = new Date(to + "T23:59:59.999Z");
        if (sessionDate > toDate) inPeriod = false;
      }

      if (inPeriod) {
        reportMap[matchedKey].completedInPeriod += Number(session.hours || 0);
        reportMap[matchedKey].sessionDates.push({
          date: sessionDate.toISOString(),
          hours: Number(session.hours || 0),
        });
      }
    });

    const allRenewals = await Renewal.find({});
    const renewalMap = {};
    allRenewals.forEach(r => {
      const k = `${r.teacherName}-${r.phone}`;
      if (!renewalMap[k]) renewalMap[k] = [];
      renewalMap[k].push({ newHours: r.newHours, newAmount: r.newAmount });
    });

    const finalSalaries = Object.values(reportMap)
      .map((row) => {
        const paidBefore = allPayments.filter(p =>
          p.teacherName === row.teacherName &&
          p.clientPhone === row.clientPhone &&
          from && to &&
          new Date(p.periodFrom) <= new Date(to) &&
          new Date(p.periodTo) >= new Date(from)
        );
        const alreadyPaidHours = paidBefore.reduce((s, p) => s + Number(p.dueHours || 0), 0);

        return {
          ...row,
          remainingHours: row.totalBooked - row.completedAllTime,
          alreadyPaidHours,
          netDueHours: Math.max(0, row.completedInPeriod - alreadyPaidHours),
          isPaid: alreadyPaidHours >= row.completedInPeriod && row.completedInPeriod > 0,
          renewalBreakdown: renewalMap[`${row.teacherName}-${row.clientPhone}`] || [],
          sessionDates: row.sessionDates.sort((a, b) => new Date(a.date) - new Date(b.date)),
        };
      })
      .filter((row) => row.completedInPeriod > 0);

    res.json(finalSalaries);
  } catch (error) {
    console.error("calculate error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. جلب سجل المدفوعات
router.get("/history", async (req, res) => {
  try {
    const { teacherName, from, to } = req.query;
    const filter = {};
    if (teacherName) filter.teacherName = teacherName;
    if (from) filter.periodFrom = { $gte: new Date(from) };
    if (to) filter.periodTo = { ...filter.periodTo, $lte: new Date(to) };
    const payments = await TeacherPayment.find(filter).sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. جلب قائمة المناطق
router.get("/regions", async (req, res) => {
  try {
    const subs = await Subscription.find({}, "region");
    const regions = [...new Set(subs.map(s => s.region).filter(Boolean))];
    res.json(regions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. تسجيل سداد راتب
router.post("/pay", async (req, res) => {
  try {
    const { teacherName, clientPhone, periodFrom, periodTo, dueHours, amount, notes, paymentMethod, debtAmount, financialAccount, paymentDate } = req.body;

    const account = financialAccount || paymentMethod || "";

    const existing = await TeacherPayment.findOne({
      teacherName,
      clientPhone,
      periodFrom: { $lte: new Date(periodTo) },
      periodTo: { $gte: new Date(periodFrom) },
    });

    if (existing) {
      return res.status(400).json({
        message: `⚠️ تم دفع مستحقات هذا المدرس لهذه الفترة من قبل (${new Date(existing.periodFrom).toLocaleDateString("en-US")} → ${new Date(existing.periodTo).toLocaleDateString("en-US")})`,
        existingPayment: existing,
      });
    }

    const payment = new TeacherPayment({
      ...req.body,
      financialAccount: account,
      accountName: account,
      paymentDate: paymentDate || new Date()
    });
    await payment.save();

    const debtAmt = Number(debtAmount) || 0;
    if (debtAmt > 0 && clientPhone) {
      const sub = await Subscription.findOne({
        phone: clientPhone,
        status: { $ne: "ملغي" },
        remainingAmount: { $gt: 0 },
      }).sort({ createdAt: -1 });

      if (sub) {
        const receipt = new Receipt({
          subscription: sub._id,
          phone: clientPhone,
          paymentMethod: account || "كاش",
          amount: debtAmt,
          date: new Date(),
          statement: `سداد مديونية عند تصفية مستحقات أ. ${teacherName}`,
        });
        await receipt.save();

        let remaining = debtAmt;
        for (let t of sub.teachersDetails) {
          if (remaining <= 0) break;
          const teacherRemaining = (t.amount || 0) - (t.paidAmount || 0);
          if (teacherRemaining > 0) {
            const toPay = Math.min(remaining, teacherRemaining);
            t.paidAmount = (t.paidAmount || 0) + toPay;
            remaining -= toPay;
          }
        }
        await sub.save();
      }
    }

    res.status(201).json({ message: "تم تسجيل الدفعة بنجاح", payment });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. تعديل سداد راتب
router.put("/:id", async (req, res) => {
  try {
    const { amount, financialAccount, paymentDate, notes } = req.body;
    const account = financialAccount || "";
    const payment = await TeacherPayment.findByIdAndUpdate(
      req.params.id,
      {
        amount: Number(amount),
        financialAccount: account,
        accountName: account,
        date: paymentDate || new Date(),
        paymentDate: paymentDate || new Date(),
        notes: notes
      },
      { new: true }
    );
    if (!payment) return res.status(404).json({ message: "السجل غير موجود" });
    res.json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. حذف سداد راتب
router.delete("/:id", async (req, res) => {
  try {
    const payment = await TeacherPayment.findByIdAndDelete(req.params.id);
    if (!payment) return res.status(404).json({ message: "السجل غير موجود" });
    res.json({ message: "تم حذف سجل الراتب بنجاح" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
