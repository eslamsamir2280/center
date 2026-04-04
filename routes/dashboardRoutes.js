const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const Receipt = require('../models/Receipt');
const Refund = require('../models/Refund');
const TeacherPayment = require('../models/TeacherPayment');
const TeachingSession = require('../models/TeachingSession');
const { Teacher } = require('../models/Settings'); // ← الموديل الصح

router.get('/stats', async (req, res) => {
  try {
    const allSubscriptions = await Subscription.find();
    const activeSubscriptions = allSubscriptions.filter(s => s.status !== 'ملغي');
    const cancelledSubscriptions = allSubscriptions.filter(s => s.status === 'ملغي');
    const receipts = await Receipt.find();
    const refunds = await Refund.find();
    const teacherPayments = await TeacherPayment.find();
    const sessions = await TeachingSession.find();

    // ← استخدام Teacher model مباشرة بدل Settings
    const allTeachers = await Teacher.find();
    const teachersCount = allTeachers.filter(t => t.isActive).length;
    const allTeachersCount = allTeachers.length;

    // Financial
    const totalRevenues = receipts.reduce((sum, r) => sum + (r.amount || 0), 0);
    const totalRefunds = refunds.reduce((sum, r) => sum + (r.amount || 0), 0);
    const totalTeacherSalaries = teacherPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalExpenses = totalRefunds + totalTeacherSalaries;
    const netProfit = totalRevenues - totalExpenses;
    const totalClientDebts = activeSubscriptions.reduce((sum, sub) => sum + (sub.remainingAmount || 0), 0);

    // This month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const newSubsThisMonth = allSubscriptions.filter(s => new Date(s.createdAt) >= startOfMonth).length;
    const revenuesThisMonth = receipts
      .filter(r => new Date(r.date) >= startOfMonth)
      .reduce((sum, r) => sum + (r.amount || 0), 0);

    // Overdue
    const overdueSubscriptions = activeSubscriptions.filter(
      s => s.remainingAmount > 0 && s.remainingDueDate && new Date(s.remainingDueDate) < now
    ).length;

    // Academic
    let totalBookedHours = 0;
    activeSubscriptions.forEach(sub => {
      (sub.teachersDetails || []).forEach(t => {
        totalBookedHours += Number(t.hours || 0);
      });
    });
    const totalCompletedHours = sessions.reduce((sum, s) => sum + Number(s.hours || 0), 0);
    const totalRemainingHours = totalBookedHours - totalCompletedHours;
    const uniqueStudents = new Set(activeSubscriptions.map(sub => sub.phone)).size;

    res.json({
      financial: {
        revenues: totalRevenues,
        teacherSalaries: totalTeacherSalaries,
        refunds: totalRefunds,
        expenses: totalExpenses,
        netProfit: netProfit,
        clientDebts: totalClientDebts,
        revenuesThisMonth,
      },
      academic: {
        bookedHours: totalBookedHours,
        completedHours: totalCompletedHours,
        remainingHours: totalRemainingHours,
        activeStudents: uniqueStudents,
      },
      counts: {
        totalSubscriptions: allSubscriptions.length,
        activeSubscriptions: activeSubscriptions.length,
        cancelledSubscriptions: cancelledSubscriptions.length,
        newSubsThisMonth,
        overdueSubscriptions,
        activeTeachers: teachersCount,
        allTeachers: allTeachersCount,
        totalSessions: sessions.length,
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
