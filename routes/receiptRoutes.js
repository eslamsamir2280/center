const express = require("express");
const router = express.Router();
const Receipt = require("../models/Receipt");
const Subscription = require("../models/Subscription");

// جلب كل سندات القبض
router.get("/", async (req, res) => {
  try {
    const receipts = await Receipt.find().populate("subscription").sort({ createdAt: -1 });
    res.json(receipts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// البحث عن اشتراك بالهاتف (لربط سند قبض يدوي)
router.get("/find-subscription/:phone", async (req, res) => {
  try {
    const subs = await Subscription.find({ phone: req.params.phone, status: { $ne: "ملغي" } }).sort({ createdAt: -1 });
    res.json(subs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// إنشاء سند قبض جديد وتحديث المتبقي
router.post("/", async (req, res) => {
  try {
    const receipt = new Receipt(req.body);
    await receipt.save();

    if (req.body.subscription) {
      const sub = await Subscription.findById(req.body.subscription);
      if (sub) {
        let remaining = Number(req.body.amount);
        for (let t of sub.teachersDetails) {
          if (remaining <= 0) break;
          const teacherDebt = (t.amount || 0) - (t.paidAmount || 0);
          if (teacherDebt > 0) {
            const toPay = Math.min(remaining, teacherDebt);
            t.paidAmount = (t.paidAmount || 0) + toPay;
            remaining -= toPay;
          }
        }
        await sub.save();
      }
    }
    res.status(201).json({ message: "تم إصدار السند وتحديث الحساب بنجاح", receipt });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// **[جـديـد]** تعديل سند قبض وتحديث التأثير على الاشتراك
router.put("/:id", async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ message: "السند غير موجود" });

    const oldAmount = Number(receipt.amount);
    const newAmount = Number(req.body.amount);
    const diff = newAmount - oldAmount;

    receipt.amount = newAmount;
    receipt.paymentMethod = req.body.paymentMethod || receipt.paymentMethod;
    receipt.statement = req.body.statement || receipt.statement;
    if (req.body.date) receipt.date = new Date(req.body.date);
    
    await receipt.save();

    // تعديل الأثر المالي على الاشتراك لو المبلغ اتغير
    if (receipt.subscription && diff !== 0) {
      const sub = await Subscription.findById(receipt.subscription);
      if (sub) {
        let remainingDiff = diff;
        for (let t of sub.teachersDetails) {
          if (remainingDiff === 0) break;
          
          if (remainingDiff > 0) { // لو دفع زيادة
            const debt = (t.amount || 0) - (t.paidAmount || 0);
            if (debt > 0) {
              const toAdd = Math.min(remainingDiff, debt);
              t.paidAmount = (t.paidAmount || 0) + toAdd;
              remainingDiff -= toAdd;
            }
          } else { // لو المبلغ قلّ عن الأول
            const canSubtract = Math.min(Math.abs(remainingDiff), t.paidAmount || 0);
            t.paidAmount = (t.paidAmount || 0) - canSubtract;
            remainingDiff += canSubtract; // remainingDiff is negative, so adding a positive moves it towards 0
          }
        }
        await sub.save();
      }
    }
    res.json({ message: "تم تعديل السند بنجاح", receipt });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// حذف سند قبض وعكس تأثيره على الاشتراك
router.delete("/:id", async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ message: "السند غير موجود" });

    if (receipt.subscription) {
      const sub = await Subscription.findById(receipt.subscription);
      if (sub) {
        let toReverse = Number(receipt.amount);
        for (let t of sub.teachersDetails) {
          if (toReverse <= 0) break;
          const canReverse = Math.min(toReverse, t.paidAmount || 0);
          t.paidAmount = (t.paidAmount || 0) - canReverse;
          toReverse -= canReverse;
        }
        await sub.save();
      }
    }

    await Receipt.findByIdAndDelete(req.params.id);
    res.json({ message: "تم حذف السند وعكس تأثيره على الاشتراك" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;