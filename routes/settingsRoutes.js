const express = require("express");
const router = express.Router();
const {
  Governorate,
  Region,
  Stage,
  AcademicYear,
  Subject,
  Teacher,
  FinancialAccount,
} = require("../models/Settings");
const Receipt = require("../models/Receipt");
const Refund = require("../models/Refund");

// ==========================================
// 1. مسارات المحافظات (Governorates)
// ==========================================
router.get("/governorates", async (req, res) => {
  const data = await Governorate.find();
  res.json(data);
});
router.post("/governorates", async (req, res) => {
  const newData = await Governorate.create(req.body);
  res.json(newData);
});
router.delete("/governorates/:id", async (req, res) => {
  await Governorate.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

// ==========================================
// 2. مسارات المناطق (Regions) - مع جلب اسم المحافظة
// ==========================================
router.get("/regions", async (req, res) => {
  // populate('governorate') تجلب بيانات المحافظة المرتبطة بدلاً من الـ ID فقط
  const data = await Region.find().populate("governorate", "name");
  res.json(data);
});
router.post("/regions", async (req, res) => {
  const newData = await Region.create(req.body);
  res.json(newData);
});
router.delete("/regions/:id", async (req, res) => {
  await Region.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

// ==========================================
// 3. مسارات المراحل الدراسية (Stages)
// ==========================================
router.get("/stages", async (req, res) => {
  const data = await Stage.find();
  res.json(data);
});
router.post("/stages", async (req, res) => {
  const newData = await Stage.create(req.body);
  res.json(newData);
});
router.delete("/stages/:id", async (req, res) => {
  await Stage.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

// ==========================================
// 4. مسارات السنوات الدراسية (Academic Years)
// ==========================================
router.get("/academic-years", async (req, res) => {
  const data = await AcademicYear.find().populate("stage", "name");
  res.json(data);
});
router.post("/academic-years", async (req, res) => {
  const newData = await AcademicYear.create(req.body);
  res.json(newData);
});
router.delete("/academic-years/:id", async (req, res) => {
  await AcademicYear.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

// ==========================================
// 5. مسارات المواد التعليمية (Subjects)
// ==========================================
router.get("/subjects", async (req, res) => {
  const data = await Subject.find()
    .populate("stage", "name")
    .populate("academicYear", "name");
  res.json(data);
});
router.post("/subjects", async (req, res) => {
  const newData = await Subject.create(req.body);
  res.json(newData);
});
router.delete("/subjects/:id", async (req, res) => {
  await Subject.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

router.get("/teachers", async (req, res) => {
  const data = await Teacher.find().populate("governorate", "name");
  res.json(data);
});
router.post("/teachers", async (req, res) => {
  try {
    const body = { ...req.body };
    if (!body.governorate || body.governorate === "") delete body.governorate;
    const newData = await Teacher.create(body);
    res.json(newData);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
router.delete("/teachers/:id", async (req, res) => {
  await Teacher.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});
router.put("/teachers/:id", async (req, res) => {
  try {
    const body = { ...req.body };
    // لو governorate فاضي، احذفه من الـ update عشان ميطلعش CastError
    if (!body.governorate || body.governorate === "") {
      delete body.governorate;
      body.$unset = { governorate: 1 };
    }
    const updated = await Teacher.findByIdAndUpdate(req.params.id, body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// 7. مسارات الحسابات المالية (Financial Accounts)
// ==========================================
router.get("/financial-accounts", async (req, res) => {
  try {
    const accounts = await FinancialAccount.find().sort({ createdAt: 1 });
    // حساب الرصيد لكل حساب
    const receipts = await Receipt.find({}, "paymentMethod amount");
    const refunds = await Refund.find({}, "paymentMethod amount");

    const result = accounts.map((acc) => {
      const totalIn = receipts
        .filter((r) => r.paymentMethod === acc.name)
        .reduce((s, r) => s + Number(r.amount), 0);
      const totalOut = refunds
        .filter((r) => r.paymentMethod === acc.name)
        .reduce((s, r) => s + Number(r.amount), 0);
      return {
        _id: acc._id,
        name: acc.name,
        totalIn,
        totalOut,
        balance: totalIn - totalOut,
        createdAt: acc.createdAt,
      };
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.post("/financial-accounts", async (req, res) => {
  try {
    const newAcc = await FinancialAccount.create(req.body);
    res.json(newAcc);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});
router.delete("/financial-accounts/:id", async (req, res) => {
  await FinancialAccount.findByIdAndDelete(req.params.id);
  res.json({ message: "تم الحذف" });
});

module.exports = router;
