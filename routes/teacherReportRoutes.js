const express = require("express");
const router = express.Router();
const Subscription = require("../models/Subscription");
const TeachingSession = require("../models/TeachingSession");
const { Teacher } = require("../models/Settings");
const Renewal = require("../models/Renewal"); // <--- استدعاء نموذج المدرسين

// مسار تقرير المدرسين الشامل (جديد)
router.get("/summary", async (req, res) => {
  try {
    const teachers = await Teacher.find();
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } });

    const report = teachers.map((teacher) => {
      // 1. إيجاد كل الاشتراكات التي تحتوي على هذا المدرس
      const teacherSubs = subscriptions.filter((sub) =>
        sub.teachersDetails.some((t) => t.teacherName === teacher.name),
      );

      // 2. حساب عدد الطلاب الفريدين (بدون تكرار لو الطالب جدد)
      const uniqueStudents = new Set(teacherSubs.map((sub) => sub.phone)).size;

      // 3. حساب إجمالي الساعات
      let totalHours = 0;
      teacherSubs.forEach((sub) => {
        sub.teachersDetails.forEach((t) => {
          if (t.teacherName === teacher.name) {
            totalHours += Number(t.hours || 0);
          }
        });
      });

      return {
        _id: teacher._id,
        name: teacher.name,
        phone: teacher.phone,
        createdAt: teacher.createdAt || new Date(), // تاريخ التسجيل
        studentsCount: uniqueStudents,
        totalHours: totalHours,
      };
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// مسار جلب جدول ومستحقات المدرسين
router.get("/schedules", async (req, res) => {
  try {
    // 1. جلب كل الاشتراكات (النشطة فقط) لمعرفة الساعات المحجوزة
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } });

    // 2. جلب كل حصص التدريس لمعرفة الساعات التي (تمت)
    const sessions = await TeachingSession.find();

    let reportMap = {}; // لتجميع البيانات بناءً على (اسم المدرس + رقم الطالب)

    // بناء map للتواريخ قبل الحلقة
    const subRenewalDatesMap = {};
    subscriptions.forEach(sub => {
      sub.teachersDetails.forEach(teacher => {
        const key = `${teacher.teacherName}-${sub.phone}`;
        if (!subRenewalDatesMap[key] || (sub.renewalDates && sub.renewalDates.length > 0)) {
          subRenewalDatesMap[key] = sub.renewalDates || [];
        }
      });
    });

    // الخطوة الأولى: تسجيل الساعات المحجوزة من الاشتراكات
    subscriptions.forEach((sub) => {
      sub.teachersDetails.forEach((teacher) => {
        const key = `${teacher.teacherName}-${sub.phone}`;
        if (!reportMap[key]) {
          reportMap[key] = {
            teacherName: teacher.teacherName,
            clientPhone: sub.phone,
            region: sub.region,
            grade: sub.grade,
            bookedHours: 0,
            completedHours: 0,
            originalHours: 0,
            renewedHours: 0,
            renewalsCount: 0,
            lastDate: sub.subscriptionDate,
            subscriptionDate: sub.subscriptionDate,
            renewalDates: sub.renewalDates || [],
            sessionDates: [],
          };
        }
        reportMap[key].bookedHours += Number(teacher.hours || 0);
        // الساعات الأصلية = المحجوز ÷ عدد التجديدات+1 (لو renewalsCount=1 يعني مافيش تجديد)
        const renewals = (teacher.renewalsCount || 1) - 1;
        reportMap[key].renewalsCount = renewals;
        if (renewals > 0) {
          // نحفظ الساعات كما هي، الفرونت يعرض renewalsCount
          reportMap[key].renewedHours += renewals > 0 ? Number(teacher.hours || 0) : 0;
        }
      });
    });

    // الخطوة الثانية: تسجيل الساعات المنفذة (تم) من الحصص
    sessions.forEach((session) => {
      const key = `${session.teacherName}-${session.phone}`;
      if (reportMap[key]) {
        reportMap[key].completedHours += Number(session.hours || 0);
        if (!reportMap[key].sessionDates) reportMap[key].sessionDates = [];
        reportMap[key].sessionDates.push({ date: session.date, hours: session.hours });
        if (new Date(session.date) > new Date(reportMap[key].lastDate)) {
          reportMap[key].lastDate = session.date;
        }
      } else {
        // حالة نادرة: لو تم إعطاء حصة بدون اشتراك مسبق
        reportMap[key] = {
          teacherName: session.teacherName,
          clientPhone: session.phone,
          region: "غير محدد",
          grade: "غير محدد",
          bookedHours: 0,
          completedHours: Number(session.hours || 0),
          lastDate: session.date,
        };
      }
    });

    // الخطوة الثالثة: حساب الباقي والمستحق وتحويلهم لمصفوفة
    const allRenewals = await Renewal.find({});
    const renewalMap = {};
    allRenewals.forEach(r => {
      const k = `${r.teacherName}-${r.phone}`;
      if (!renewalMap[k]) renewalMap[k] = [];
      renewalMap[k].push({ newHours: r.newHours, newAmount: r.newAmount });
    });

    // بناء renewalDates من Renewal collection مجمعة بـ teacherName-phone
    const renewalDatesMap = {};
    allRenewals.forEach(r => {
      const k = `${r.teacherName}-${r.phone}`;
      if (!renewalDatesMap[k]) renewalDatesMap[k] = [];
      renewalDatesMap[k].push(r.date);
    });

    const finalReport = Object.values(reportMap).map((row) => {
      return {
        ...row,
        remainingHours: row.bookedHours - row.completedHours,
        renewalBreakdown: renewalMap[`${row.teacherName}-${row.clientPhone}`] || [],
        renewalDates: renewalDatesMap[`${row.teacherName}-${row.clientPhone}`] || [],
        sessionDates: (row.sessionDates || []).sort((a, b) => new Date(a.date) - new Date(b.date)),
        dueHours: row.completedHours,
      };
    });

    // ترتيب من الأحدث للأقدم
    finalReport.sort((a, b) => new Date(b.lastDate) - new Date(a.lastDate));

    res.json(finalReport);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// =====================================================
// GET /diagnose-links - تشخيص الاشتراكات غير المرتبطة
// يطلع الاشتراكات التي فيها حصص بدون تطابق في teacherName
// =====================================================
router.get("/diagnose-links", async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } }).lean();
    const sessions = await TeachingSession.find().lean();

    const issues = [];

    // بناء map للحصص: phone -> [teacherNames]
    const sessionTeachersByPhone = {};
    sessions.forEach(s => {
      const phone = (s.phone || "").trim();
      const tName = (s.teacherName || "").trim();
      if (!sessionTeachersByPhone[phone]) sessionTeachersByPhone[phone] = new Set();
      sessionTeachersByPhone[phone].add(tName);
    });

    subscriptions.forEach(sub => {
      const phone = (sub.phone || "").trim();
      const sessionTeachers = sessionTeachersByPhone[phone] || new Set();

      sub.teachersDetails.forEach(td => {
        const subTeacher = (td.teacherName || "").trim();
        
        // بحث عن تطابق دقيق
        const exactMatch = sessionTeachers.has(subTeacher);
        
        // بحث عن تطابق جزئي (مسافات مختلفة / حروف مختلفة)
        const partialMatches = [...sessionTeachers].filter(st => 
          st.replace(/\s+/g, "") === subTeacher.replace(/\s+/g, "") ||
          st.includes(subTeacher) || subTeacher.includes(st)
        );
        
        // عدد الحصص الفعلية
        const sessionsForThis = sessions.filter(s => 
          (s.phone||"").trim() === phone && 
          (s.teacherName||"").trim() === subTeacher
        ).reduce((sum, s) => sum + Number(s.hours || 0), 0);

        // نظهر فقط اللي عندها مشكلة: 
        // hours > 0 في الاشتراك لكن صفر حصص
        if (td.hours > 0 && sessionsForThis === 0 && sessions.some(s => (s.phone||"").trim() === phone)) {
          issues.push({
            phone: sub.phone,
            region: sub.region,
            grade: sub.grade,
            subscriptionTeacher: subTeacher,
            subject: td.subject,
            bookedHours: td.hours,
            completedHours: sessionsForThis,
            sessionTeachersForPhone: [...sessionTeachers],
            partialMatches,
            suggestion: partialMatches.length > 0 ? partialMatches[0] : null,
            subscriptionId: sub._id,
            subscriptionDate: sub.subscriptionDate,
          });
        }
      });
    });

    res.json({ 
      totalIssues: issues.length,
      issues: issues.sort((a,b) => a.phone.localeCompare(b.phone))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// GET /unlinked-subscriptions
// اشتراكات مسجل فيها معلم لكن مفيش حصص خالص للطالب ده
// مش مرتبطة بالمعلم (completedHours=0 بدون أي session للطالب)
// =====================================================
router.get("/unlinked-subscriptions", async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ status: { $ne: "ملغي" } }).lean();
    const sessions = await TeachingSession.find().lean();

    // phones that have ANY session
    const phonesWithSessions = new Set(sessions.map(s => (s.phone || "").trim()));

    const result = [];
    subscriptions.forEach(sub => {
      const phone = (sub.phone || "").trim();
      // طالب عنده ساعات في الاشتراك بس مفيش أي حصة خالص
      const hasNoSessions = !phonesWithSessions.has(phone);
      if (hasNoSessions) {
        sub.teachersDetails.forEach(td => {
          if (td.hours > 0) {
            result.push({
              phone: sub.phone,
              region: sub.region,
              grade: sub.grade,
              teacherName: td.teacherName,
              subject: td.subject,
              bookedHours: td.hours,
              subscriptionDate: sub.subscriptionDate,
              subscriptionId: sub._id,
            });
          }
        });
      }
    });

    res.json({
      total: result.length,
      items: result.sort((a, b) => a.phone.localeCompare(b.phone))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
