const express = require("express");
const router = express.Router();
const Group = require("../models/Group");
const Subscription = require("../models/Subscription");
const TeachingSession = require("../models/TeachingSession");

// 1. جلب كل المجموعات
router.get("/", async (req, res) => {
  try {
    const groups = await Group.find().sort({ createdAt: -1 });
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. إنشاء مجموعة جديدة
router.post("/", async (req, res) => {
  try {
    const newGroup = new Group(req.body);
    await newGroup.save();
    res.json(newGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. تحديث طلاب المجموعة (إضافة/حذف)
router.put("/:id/students", async (req, res) => {
  try {
    const group = await Group.findByIdAndUpdate(
      req.params.id,
      { students: req.body.students },
      { new: true },
    );
    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. حذف مجموعة
router.delete("/:id", async (req, res) => {
  try {
    await Group.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. مسار تحضير المجموعة (تسجيل الحصص المجمع) - الأهم 🚀
router.post("/attendance", async (req, res) => {
  try {
    const { groupId, date, hours, attendingPhones } = req.body;
    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "المجموعة غير موجودة" });

    let successes = [];
    let failures = [];

    // الدوران على كل طالب حضر لتسجيل حصته
    for (let phone of attendingPhones) {
      // حساب الرصيد المتاح لهذا الطالب مع هذا المدرس
      const subs = await Subscription.find({ phone, status: { $ne: "ملغي" } });
      let totalBooked = 0;
      subs.forEach((sub) => {
        sub.teachersDetails.forEach((t) => {
          if (t.teacherName === group.teacherName)
            totalBooked += Number(t.hours || 0);
        });
      });

      if (totalBooked === 0) {
        failures.push({ phone, reason: "ليس لديه اشتراك" });
        continue; // تخطي هذا الطالب
      }

      const pastSessions = await TeachingSession.find({
        phone,
        teacherName: group.teacherName,
      });
      const totalCompleted = pastSessions.reduce(
        (sum, s) => sum + Number(s.hours),
        0,
      );
      const remaining = totalBooked - totalCompleted;

      if (Number(hours) > remaining) {
        failures.push({
          phone,
          reason: `رصيده لا يكفي (باقي ${remaining} ساعة)`,
        });
        continue; // تخطي هذا الطالب
      }

      // إذا كان الرصيد يسمح، قم بإنشاء حصة له
      const session = new TeachingSession({
        phone,
        teacherName: group.teacherName,
        date,
        hours,
        notes: `حضور مجموعة: ${group.name}`,
      });
      await session.save();
      successes.push({ phone });
    }

    res.json({ successes, failures });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
