import { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import Select from "react-select";

const rsStyles = (accent = "#6366f1") => ({
  control: (base, state) => ({ ...base, direction: "rtl", borderRadius: 12, border: `1.5px solid ${state.isFocused ? accent : "#e2e8f0"}`, boxShadow: state.isFocused ? `0 0 0 3px ${accent}22` : "none", background: state.isDisabled ? "#f1f5f9" : "#f8fafc", minHeight: 44, fontSize: 14, fontFamily: "inherit", cursor: state.isDisabled ? "not-allowed" : "pointer", "&:hover": { borderColor: state.isFocused ? accent : "#cbd5e1" } }),
  menu: (base) => ({ ...base, borderRadius: 14, border: "1.5px solid #e2e8f0", boxShadow: "0 20px 50px -10px rgba(15,23,42,0.18)", overflow: "hidden", zIndex: 99999, direction: "rtl", fontFamily: "inherit" }),
  menuPortal: (base) => ({ ...base, zIndex: 99999 }),
  option: (base, state) => ({ ...base, direction: "rtl", fontSize: 13, fontWeight: state.isSelected ? 700 : 500, background: state.isSelected ? "#eef2ff" : state.isFocused ? "#f8fafc" : "transparent", color: state.isSelected ? "#4338ca" : "#334155", cursor: "pointer", padding: "10px 14px" }),
  singleValue: (base) => ({ ...base, color: "#1e293b", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#94a3b8", fontWeight: 400 }),
  input: (base) => ({ ...base, direction: "rtl", fontFamily: "inherit" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({ ...base, color: "#94a3b8", transition: "transform .2s", transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none", padding: "0 8px" }),
  clearIndicator: (base) => ({ ...base, color: "#94a3b8", cursor: "pointer", padding: "0 4px" }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 13, color: "#94a3b8", direction: "rtl" })
});

function RS({ options, value, onChange, placeholder = "اختر...", isDisabled = false, isClearable = false, accent = "#6366f1" }) {
  const selected = options.find((o) => o.value === value) || null;
  return <Select options={options} value={selected} onChange={(opt) => onChange(opt ? opt.value : "")} placeholder={placeholder} isDisabled={isDisabled} isClearable={isClearable} isSearchable isRtl menuPortalTarget={typeof document !== "undefined" ? document.body : null} menuPosition="fixed" styles={rsStyles(accent)} noOptionsMessage={() => "لا توجد نتائج"} />;
}

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">{children}<span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#ef4444" : "#64748b" }}>{active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}</span></span>
    </th>
  );
}

function whatsappLink(phone) {
  const clean = (phone || "").replace(/\D/g, "");
  return `https://wa.me/${clean.startsWith("965") ? clean : `965${clean}`}`;
}

function InfoItem({ label, value, color = "slate" }) {
  const colors = { slate: "bg-white text-slate-700", blue: "bg-blue-50 text-blue-700", indigo: "bg-indigo-50 text-indigo-700", green: "bg-green-50 text-green-700", red: "bg-red-50 text-red-600" };
  return (
    <div className={`rounded-xl p-2.5 border border-blue-100 ${colors[color]}`}>
      <p className="text-[9px] font-bold uppercase text-slate-400 mb-0.5">{label}</p><p className="font-black text-sm">{value}</p>
    </div>
  );
}

function StudentInfoCard({ phone, allSubscriptions, allSessions, teacherFilter }) {
  if (!phone) return null;
  const subs = allSubscriptions.filter(s => s.phone === phone && s.status !== "ملغي");
  if (subs.length === 0) return <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-amber-700 font-bold text-sm">⚠️ لا يوجد اشتراك نشط لهذا الرقم</div>;
  
  const studentSessions = allSessions.filter(s => s.phone === phone);
  const consumedPerTeacher = {};
  studentSessions.forEach(s => { consumedPerTeacher[s.teacherName] = (consumedPerTeacher[s.teacherName] || 0) + Number(s.hours); });
  
  const teacherRows = [];
  subs.forEach(sub => {
    (sub.teachersDetails || []).forEach(td => {
      if (teacherFilter && td.teacherName !== teacherFilter) return;
      const consumed = consumedPerTeacher[td.teacherName] || 0;
      const booked = Number(td.hours || 0);
      teacherRows.push({ teacherName: td.teacherName, subject: td.subject, grade: sub.grade, region: sub.region, subscriptionDate: sub.subscriptionDate, booked, consumed, remaining: booked - consumed });
    });
  });

  if (teacherRows.length === 0) return <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-amber-700 font-bold text-sm">⚠️ لا يوجد اشتراك مع هذا المعلم</div>;
  
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-2xl overflow-hidden">
      <div className="bg-blue-600 px-4 py-2 flex items-center justify-between"><p className="text-white font-black text-sm">📋 بيانات الطالب</p><p className="text-blue-200 font-mono text-sm" dir="ltr">{phone}</p></div>
      <div className="divide-y divide-blue-100">
        {teacherRows.map((row, i) => (
          <div key={i} className="p-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              <InfoItem label="المعلم/ة" value={`أ. ${row.teacherName}`} />
              <InfoItem label="المادة" value={row.subject || "—"} />
              <InfoItem label="الصف" value={row.grade || "—"} />
              <InfoItem label="المنطقة" value={row.region || "—"} />
              <InfoItem label="تاريخ الاشتراك" value={row.subscriptionDate ? new Date(row.subscriptionDate).toLocaleDateString("en-US") : "—"} />
              <InfoItem label="ساعات محجوزة" value={`${row.booked} ساعة`} color="blue" />
              <InfoItem label="ساعات تمت" value={`${row.consumed} ساعة`} color="indigo" />
              <InfoItem label="الباقي" value={`${row.remaining} ساعة`} color={row.remaining <= 0 ? "red" : "green"} />
            </div>
            <div className="mt-1">
              <div className="flex justify-between text-[10px] text-blue-600 mb-1"><span>التقدم</span><span>{row.booked > 0 ? Math.round((row.consumed / row.booked) * 100) : 0}%</span></div>
              <div className="w-full bg-blue-100 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${row.booked > 0 ? Math.min(100, (row.consumed / row.booked) * 100) : 0}%` }}></div></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CustomersDashboard({ activeTab }) {
  const [sysUser, setSysUser] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [importModal, setImportModal] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const importFileRef = useRef(null);
  const [dues, setDues] = useState([]);
  const [allSubscriptions, setAllSubscriptions] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [statement, setStatement] = useState(null);
  const [searchPhone, setSearchPhone] = useState("");
  const [sessionSearchName, setSessionSearchName] = useState("");
  const [dateFilter, setDateFilter] = useState({ from: "", to: "" });
  const [sessionDateFilter, setSessionDateFilter] = useState({ from: "", to: "" });
  const [financialAccounts, setFinancialAccounts] = useState([]);
  const [duesSortKey, setDuesSortKey] = useState("dueDate");
  const [duesSortDir, setDuesSortDir] = useState("asc");
  const [sessionSortKey, setSessionSortKey] = useState("date");
  const [sessionSortDir, setSessionSortDir] = useState("desc");
  const [editSession, setEditSession] = useState(null);
  const [custSortKey, setCustSortKey] = useState("phone");
  const [custSortDir, setCustSortDir] = useState("asc");
  const [finSortKey, setFinSortKey] = useState("date");
  const [finSortDir, setFinSortDir] = useState("desc");
  const [acadSortKey, setAcadSortKey] = useState("date");
  const [acadSortDir, setAcadSortDir] = useState("desc");
  const [statRenewals, setStatRenewals] = useState([]);
  const [selectedSessionIds, setSelectedSessionIds] = useState([]);
  const [selectedDueIds, setSelectedDueIds] = useState([]);
  const [sessionForm, setSessionForm] = useState({ phone: "", teacherName: "", date: new Date().toISOString().split("T")[0], hours: "", notes: "" });
  const [receiptModal, setReceiptModal] = useState(null);
  const [receiptForm, setReceiptForm] = useState({ amountNow: "", scheduleAmount: "", scheduleDueDate: "", paymentMethod: "", date: new Date().toISOString().split("T")[0], statement: "سداد دفعة من المديونية" });

  useEffect(() => {
    const saved = localStorage.getItem("systemUser");
    if (saved) setSysUser(JSON.parse(saved));
  }, []);

  const fetchAllData = () => {
    fetch("/api/customers/list").then(r => r.json()).then(setCustomers).catch(() => {});
    fetch("/api/customers/sessions").then(r => r.json()).then(setSessions).catch(() => {});
    fetch("/api/customers/dues").then(r => r.json()).then(setDues).catch(() => {});
    fetch("/api/settings/teachers").then(r => r.json()).then(setTeachersList).catch(() => {});
    fetch("/api/settings/financial-accounts").then(r => r.json()).then(setFinancialAccounts).catch(() => {});
    fetch("/api/subscriptions").then(r => r.json()).then(setAllSubscriptions).catch(() => {});
  };
  useEffect(() => { fetchAllData(); }, []);

  const fetchStatement = async (phone) => {
    try {
      const data = await fetch(`/api/customers/${phone}/statement`).then(r => r.json());
      let finHistory = [];
      (data.receipts || []).forEach(r => finHistory.push({ date: r.date, type: "وارد مالي", amount: r.amount, statement: `سند قبض: ${r.statement}` }));
      (data.refunds || []).forEach(r => finHistory.push({ date: r.date, type: "منصرف مالي", amount: r.amount, statement: `سند صرف: ${r.statement}` }));
      (data.subscriptions || []).forEach(s => finHistory.push({ date: s.subscriptionDate, type: "اشتراك", amount: s.totalAmount, statement: `اشتراك - ${s.status}` }));
      finHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
      let bookedPerTeacher = {};
      (data.subscriptions || []).forEach(sub => {
        if (sub.status !== "ملغي") (sub.teachersDetails || []).forEach(t => { bookedPerTeacher[t.teacherName] = (bookedPerTeacher[t.teacherName] || 0) + Number(t.hours); });
      });
      let acaHistory = [], consumedPerTeacher = {};
      const sortedSessions = [...(data.sessions || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
      sortedSessions.forEach(s => {
        consumedPerTeacher[s.teacherName] = (consumedPerTeacher[s.teacherName] || 0) + Number(s.hours);
        acaHistory.push({ 
          id: s._id, date: s.date, teacher: s.teacherName, hours: s.hours, 
          remaining: (bookedPerTeacher[s.teacherName] || 0) - consumedPerTeacher[s.teacherName], 
          notes: s.notes || "لا يوجد",
          createdBy: s.createdBy || s.updatedBy || s.user || s.userName || "—"
        });
      });
      acaHistory.reverse();
      setStatement({ phone, financialHistory: finHistory, academicHistory: acaHistory, rawSubscriptions: data.subscriptions || [] });
      fetch(`/api/renewals?phone=${encodeURIComponent(phone)}`).then(r => r.json()).then(d => setStatRenewals(Array.isArray(d) ? d : [])).catch(() => setStatRenewals([]));
    } catch (err) { console.error(err); }
  };

  const handleSessionSubmit = async (e) => {
    e.preventDefault();
    if (!sessionForm.teacherName || !sessionForm.phone) return alert("يرجى اختيار المعلم ورقم الطالب");
    try {
      const res = await fetch("/api/customers/sessions", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ ...sessionForm, createdBy: sysUser?.name || "" }) 
      });
      const data = await res.json();
      if (res.ok) { alert("تم تسجيل الحصة بنجاح"); setSessionForm({ ...sessionForm, phone: "", teacherName: "", hours: "", notes: "" }); fetchAllData(); }
      else alert(data.message || "حدث خطأ");
    } catch { alert("خطأ اتصال"); }
  };

  const handleReceiptSubmit = async (e) => {
    e.preventDefault();
    const amountNow = Number(receiptForm.amountNow) || 0;
    if (amountNow <= 0) return alert("أدخل المبلغ");
    try {
      const res = await fetch("/api/receipts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: receiptModal._id, phone: receiptModal.phone, amount: amountNow, paymentMethod: receiptForm.paymentMethod, date: receiptForm.date, statement: receiptForm.statement }) });
      if (!res.ok) { const d = await res.json(); alert(d.message || "خطأ في السداد"); return; }
      const scheduleAmt = (receiptModal.remainingAmount || 0) - amountNow;
      if (scheduleAmt > 0 && receiptForm.scheduleDueDate) {
        await fetch(`/api/subscriptions/${receiptModal._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ remainingDueDate: receiptForm.scheduleDueDate }) });
      } else {
        await fetch(`/api/subscriptions/${receiptModal._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ remainingDueDate: null, remainingAmount: Math.max(0, scheduleAmt) }) });
      }
      alert(`✅ تم السداد! ${amountNow} د.ك${scheduleAmt > 0 ? ` | مجدول: ${scheduleAmt.toFixed(2)} د.ك` : " — خالص"}`);
      setReceiptModal(null); fetchAllData();
    } catch (err) { alert("خطأ في الاتصال"); }
  };

  const handleDeleteSession = async (id) => {
    if (!window.confirm("حذف هذه الحصة؟")) return;
    try {
      const res = await fetch(`/api/customers/sessions/${id}`, { method: "DELETE" });
      if (res.ok) fetchAllData(); else alert("خطأ في الحذف");
    } catch { alert("خطأ"); }
  };

  const handleBulkDeleteSessions = async () => {
    if (!window.confirm(`⚠️ سيتم حذف ${selectedSessionIds.length} حصة. متأكد؟`)) return;
    try {
      for (const id of selectedSessionIds) await fetch(`/api/customers/sessions/${id}`, { method: "DELETE" });
      setSelectedSessionIds([]); fetchAllData(); alert("✅ تم الحذف بنجاح");
    } catch { alert("خطأ"); }
  };

  const handleEditSessionSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/customers/sessions/${editSession._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editSession) });
      const data = await res.json();
      if (res.ok) { setEditSession(null); fetchAllData(); } else alert(data.message || "خطأ");
    } catch { alert("خطأ"); }
  };

  const handleSessionSort = (col) => { if (sessionSortKey === col) setSessionSortDir(d => d === "asc" ? "desc" : "asc"); else { setSessionSortKey(col); setSessionSortDir("asc"); } };
  const handleDuesSort = (col) => { if (duesSortKey === col) setDuesSortDir(d => d === "asc" ? "desc" : "asc"); else { setDuesSortKey(col); setDuesSortDir("asc"); } };
  const handleCustSort = (col) => { if (custSortKey === col) setCustSortDir(d => d === "asc" ? "desc" : "asc"); else { setCustSortKey(col); setCustSortDir("asc"); } };

  const exportSessionsToExcel = (data) => {
    const rows = data.map(s => ({ "التاريخ": new Date(s.date).toLocaleDateString("en-US"), "رقم الهاتف": s.phone, "المدرس": s.teacherName, "الساعات": s.hours, "المستخدم": s.createdBy || s.updatedBy || s.user || s.userName || "", "ملاحظات": s.notes || "" }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "سجل الحصص"); XLSX.writeFile(wb, "سجل_الحصص.xlsx");
  };

  const exportDuesToExcel = (data) => {
    const rows = data.map(d => ({ "تاريخ الاستحقاق": new Date(d.remainingDueDate).toLocaleDateString("en-US"), "رقم الهاتف": d.phone, "الصف": d.grade, "المبلغ (د.ك)": d.remainingAmount }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "رواتب الشهور"); XLSX.writeFile(wb, "رواتب_الشهور.xlsx");
  };

  const exportCustomersToExcel = (data) => {
    const rows = data.map(c => ({ "رقم الهاتف": c._id, "المنطقة": c.region, "الساعات المحجوزة": c.totalBookedHours || 0, "إجمالي الاشتراك": c.totalAmount || 0, "المدفوع": c.totalPaid || 0, "المديونية": c.totalRemaining || 0 }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "قائمة العملاء"); XLSX.writeFile(wb, "قائمة_العملاء.xlsx");
  };

  const downloadSessionsTemplate = () => {
    const data = [{ "الهاتف": "99880001", "المعلم/ة": "أحمد محمد", "تاريخ الحصة": "2025-09-10", "الساعات": 2 }];
    const ws = XLSX.utils.json_to_sheet(data);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true }); ws["!cols"] = [{wch:13},{wch:16},{wch:14},{wch:8}];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "نموذج الحصص"); XLSX.writeFile(wb, "نموذج_استيراد_الحصص.xlsx");
  };

  const parseDate = (val) => {
    if (!val && val !== 0) return "";
    if (typeof val === "number") { const d = new Date(Math.round((val - 25569) * 86400 * 1000)); return isNaN(d) ? "" : d.toISOString().split("T")[0]; }
    if (val instanceof Date) return isNaN(val) ? "" : val.toISOString().split("T")[0];
    const s = String(val).trim(); if (!s) return "";
    const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/); if (dmy) return `${dmy[3]}-${dmy[2].padStart(2,"0")}-${dmy[1].padStart(2,"0")}`;
    const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/); if (ymd) return `${ymd[1]}-${ymd[2].padStart(2,"0")}-${ymd[3].padStart(2,"0")}`;
    const d = new Date(s); return isNaN(d) ? "" : d.toISOString().split("T")[0];
  };

  const handleImportSessionsFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target.result, { type: "binary", cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json(ws, { defval: "" });
        const errors = [], rows = [];
        raw.forEach((row, i) => {
          const rowNum = i + 2;
          const phone = String(row["الهاتف"] || "").trim();
          const teacher = String(row["المعلم/ة"] || "").trim();
          const hours = Number(row["الساعات"]) || 0;
          const date = parseDate(row["تاريخ الحصة"]);
          if (!phone) { errors.push(`سطر ${rowNum}: الهاتف مطلوب`); return; }
          if (!teacher) { errors.push(`سطر ${rowNum}: المعلم مطلوب`); return; }
          if (hours <= 0) { errors.push(`سطر ${rowNum}: الساعات يجب > 0`); return; }
          if (!date) { errors.push(`سطر ${rowNum}: تاريخ الحصة غير صالح`); return; }
          rows.push({ phone, teacherName: teacher, hours, date });
        });
        setImportErrors(errors); setImportRows(rows); setImportResult(null);
      } catch (err) { setImportErrors(["خطأ في قراءة الملف: " + err.message]); setImportRows([]); }
    };
    reader.readAsBinaryString(file); e.target.value = "";
  };

  const handleImportSessionsSubmit = async () => {
    if (importRows.length === 0) return;
    setImportLoading(true);
    let inserted = 0, failed = 0, failedDetails = [];
    for (const row of importRows) {
      try {
        const res = await fetch("/api/customers/sessions", { 
          method: "POST", 
          headers: { "Content-Type": "application/json" }, 
          body: JSON.stringify({ ...row, createdBy: sysUser?.name || "" }) 
        });
        const data = await res.json();
        if (res.ok) inserted++; else { failed++; failedDetails.push(`${row.phone} - ${row.teacherName}: ${data.message}`); }
      } catch { failed++; }
    }
    setImportResult({ inserted, failed, failedDetails }); setImportLoading(false);
    if (inserted > 0) { fetch("/api/customers/sessions").then(r => r.json()).then(setSessions).catch(() => {}); setImportRows([]); }
  };

  const inputStyle = "w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none";

  // ===== كشف الحساب =====
  if (activeTab === "customers" && statement) {
    const handleFinSort = (col) => { if (finSortKey === col) setFinSortDir(d => d === "asc" ? "desc" : "asc"); else { setFinSortKey(col); setFinSortDir("asc"); } };
    const handleAcadSort = (col) => { if (acadSortKey === col) setAcadSortDir(d => d === "asc" ? "desc" : "asc"); else { setAcadSortKey(col); setAcadSortDir("asc"); } };

    const sortedFin = [...statement.financialHistory].sort((a, b) => {
      const dir = finSortDir === "asc" ? 1 : -1;
      if (finSortKey === "date") return (new Date(a.date) - new Date(b.date)) * dir;
      if (finSortKey === "amount") return (Number(a.amount||0) - Number(b.amount||0)) * dir;
      if (finSortKey === "type") return ((a.type||"").localeCompare(b.type||"", "ar")) * dir;
      return 0;
    });

    const sortedAcad = [...statement.academicHistory].sort((a, b) => {
      const dir = acadSortDir === "asc" ? 1 : -1;
      if (acadSortKey === "date") return (new Date(a.date) - new Date(b.date)) * dir;
      if (acadSortKey === "teacher") return ((a.teacher||"").localeCompare(b.teacher||"", "ar")) * dir;
      if (acadSortKey === "hours") return (Number(a.hours||0) - Number(b.hours||0)) * dir;
      if (acadSortKey === "remaining") return (Number(a.remaining||0) - Number(b.remaining||0)) * dir;
      return 0;
    });

    const totalIncome = statement.financialHistory.filter(h => h.type === "وارد مالي").reduce((s, h) => s + Number(h.amount||0), 0);
    const totalOutcome = statement.financialHistory.filter(h => h.type === "منصرف مالي").reduce((s, h) => s + Number(h.amount||0), 0);
    const totalSubscriptions = statement.financialHistory.filter(h => h.type === "اشتراك").reduce((s, h) => s + Number(h.amount||0), 0);

    const activeSubs = (statement.rawSubscriptions || []).filter(s => s.status !== "ملغي");
    const summaryRows = [];
    activeSubs.forEach(sub => {
      (sub.teachersDetails || []).forEach(t => {
         const teacherRenewals = statRenewals.filter(r => r.teacherName === t.teacherName && r.subject === t.subject);
         const originalHours = Number(t.hours || 0);
         const renewedHours = teacherRenewals.reduce((sum, r) => sum + Number(r.newHours || 0), 0);
         const totalBooked = originalHours + renewedHours;
         const consumed = statement.academicHistory.filter(s => s.teacher === t.teacherName).reduce((sum, s) => sum + Number(s.hours || 0), 0);
         const remaining = totalBooked - consumed;
         summaryRows.push({ teacher: t.teacherName, subject: t.subject, originalHours, renewedHours, totalBooked, consumed, remaining });
      });
    });

    return (
      <div className="max-w-6xl mx-auto space-y-6 p-2 sm:p-0">
        <div className="bg-slate-900 p-4 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div><h2 className="text-xl font-black text-white">كشف حساب شامل</h2><p className="text-slate-400 text-xs mt-1">مالي وأكاديمي</p></div>
          <div className="flex gap-3 flex-wrap justify-center">
            <span className="bg-slate-800 text-blue-400 px-4 py-2 rounded-xl font-black font-mono border border-slate-700" dir="ltr">{statement.phone}</span>
            <a href={whatsappLink(statement.phone)} target="_blank" rel="noopener noreferrer" className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-bold text-sm">💬 واتساب</a>
            <button onClick={() => setStatement(null)} className="bg-white text-slate-800 px-5 py-2 rounded-xl font-bold">العودة →</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="p-4 bg-purple-50/50 border-b flex items-center gap-3"><h3 className="font-black text-purple-800">📊 ملخص الاشتراكات</h3></div>
          <div className="overflow-x-auto"><table className="w-full text-sm text-center min-w-[600px]">
            <thead className="bg-slate-50 text-slate-600 border-b-2 border-slate-300">
              <tr><th className="p-4">المعلم/ة</th><th className="p-4">المادة</th><th className="p-4 text-blue-700">محجوز</th><th className="p-4 text-green-700">تم</th><th className="p-4 text-amber-600">متبقي</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {summaryRows.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="p-4 font-black text-slate-800">أ. {row.teacher}</td>
                  <td className="p-4"><span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold">{row.subject}</span></td>
                  <td className="p-4"><div className="font-black text-blue-600 text-base">{row.totalBooked} ساعة</div><div className="text-[10px] text-slate-400 font-bold mt-0.5">(أصلي: {row.originalHours} | مجدد: {row.renewedHours})</div></td>
                  <td className="p-4 font-black text-green-600 text-base">{row.consumed} ساعة</td>
                  <td className={`p-4 font-black text-base ${row.remaining <= 0 ? "text-red-500" : "text-amber-600"}`}>{row.remaining} ساعة</td>
                </tr>
              ))}
              {summaryRows.length === 0 && <tr><td colSpan="5" className="p-8 text-slate-400 text-center">لا توجد اشتراكات حالية.</td></tr>}
            </tbody>
          </table></div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="p-4 bg-emerald-50/50 border-b flex flex-wrap justify-between items-center gap-3">
            <h3 className="font-black text-emerald-800">💰 السجل المالي</h3>
            <div className="flex gap-3 flex-wrap text-xs">
              <div className="bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-xl font-black">↑ وارد: {totalIncome.toLocaleString("en-US")} د.ك</div>
              <div className="bg-red-100 text-red-700 px-3 py-1.5 rounded-xl font-black">↓ منصرف: {totalOutcome.toLocaleString("en-US")} د.ك</div>
              <div className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-xl font-black">📋 اشتراكات: {totalSubscriptions.toLocaleString("en-US")} د.ك</div>
            </div>
          </div>
          <div className="overflow-x-auto"><table className="w-full text-sm text-center min-w-[600px]">
            <thead className="bg-slate-50 text-slate-600 border-b-2 border-slate-300">
              <tr>
                <SortTh col="date" sortKey={finSortKey} sortDir={finSortDir} onSort={handleFinSort}>التاريخ</SortTh>
                <SortTh col="type" sortKey={finSortKey} sortDir={finSortDir} onSort={handleFinSort}>النوع</SortTh>
                <th className="p-4 text-right">البيان</th>
                <SortTh col="amount" sortKey={finSortKey} sortDir={finSortDir} onSort={handleFinSort} className="text-green-700">وارد</SortTh>
                <th className="p-4 text-red-600">منصرف</th>
                <th className="p-4 text-blue-700">اشتراك</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">{sortedFin.map((h, i) => (
              <tr key={i} className="hover:bg-slate-50">
                <td className="p-4 text-slate-500 font-bold whitespace-nowrap">{new Date(h.date).toLocaleDateString("en-US")}</td>
                <td className="p-4"><span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-[10px] font-bold">{h.type}</span></td>
                <td className="p-4 text-right text-slate-700">{h.statement}</td>
                <td className="p-4 text-green-600 font-black">{h.type === "وارد مالي" ? h.amount : "—"}</td>
                <td className="p-4 text-red-500 font-black">{h.type === "منصرف مالي" ? h.amount : "—"}</td>
                <td className="p-4 text-blue-600 font-black">{h.type === "اشتراك" ? h.amount : "—"}</td>
              </tr>
            ))}{sortedFin.length === 0 && <tr><td colSpan="6" className="p-8 text-slate-400 text-center">لا توجد حركات.</td></tr>}</tbody>
          </table></div>
        </div>

        {statRenewals.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
            <div className="p-4 bg-teal-50/50 border-b"><h3 className="font-black text-teal-800">🔄 سجل التجديدات ({statRenewals.length})</h3></div>
            <div className="overflow-x-auto"><table className="w-full text-sm text-center min-w-[600px]">
              <thead className="bg-slate-50 text-slate-600 border-b">
                <tr><th className="p-3">تاريخ التجديد</th><th className="p-3">المعلم/ة</th><th className="p-3">المادة</th><th className="p-3 text-amber-600">ساعات مضافة</th><th className="p-3 text-blue-600">المبلغ</th><th className="p-3 text-green-600">المدفوع</th><th className="p-3 text-red-500">المتبقي</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">{statRenewals.map((r, i) => (
                  <tr key={i} className="hover:bg-teal-50/30">
                    <td className="p-3 font-bold text-teal-700">{new Date(r.date).toLocaleDateString("en-US")}</td>
                    <td className="p-3 font-bold text-slate-700">{r.teacherName}</td>
                    <td className="p-3"><span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded text-xs font-bold">{r.subject}</span></td>
                    <td className="p-3 font-black text-amber-600">+{r.newHours} ساعة</td>
                    <td className="p-3 font-black text-blue-600">{r.newAmount?.toLocaleString("en-US")} د.ك</td>
                    <td className="p-3 font-black text-green-600">{r.paidNow?.toLocaleString("en-US")} د.ك</td>
                    <td className="p-3">{r.remaining > 0 ? <span className="text-red-600 font-black">{r.remaining} د.ك</span> : <span className="text-slate-300 text-xs">خالص ✓</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="p-4 bg-indigo-50/50 border-b"><h3 className="font-black text-indigo-800">🎓 سجل الحصص</h3></div>
          <div className="overflow-x-auto"><table className="w-full text-sm text-center min-w-[700px]">
            <thead className="bg-slate-50 text-slate-600 border-b-2 border-slate-300">
              <tr>
                <SortTh col="date" sortKey={acadSortKey} sortDir={acadSortDir} onSort={handleAcadSort}>التاريخ</SortTh>
                <SortTh col="teacher" sortKey={acadSortKey} sortDir={acadSortDir} onSort={handleAcadSort}>المعلم/ة</SortTh>
                <SortTh col="hours" sortKey={acadSortKey} sortDir={acadSortDir} onSort={handleAcadSort} className="text-indigo-700">المدة</SortTh>
                <SortTh col="remaining" sortKey={acadSortKey} sortDir={acadSortDir} onSort={handleAcadSort} className="text-amber-600">الرصيد المتبقي</SortTh>
                <th className="p-4 text-slate-500">المستخدم</th>
                <th className="p-4 text-right">ملاحظات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">{sortedAcad.map(s => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="p-4 text-slate-500 font-bold whitespace-nowrap">{new Date(s.date).toLocaleDateString("en-US")}</td>
                <td className="p-4 font-black">أ. {s.teacher}</td>
                <td className="p-4 text-indigo-600 font-black bg-indigo-50/30">{s.hours} ساعة</td>
                <td className={`p-4 font-black ${s.remaining <= 0 ? "text-red-500" : "text-amber-600"}`}>{s.remaining}</td>
                <td className="p-4 text-xs">{s.createdBy && s.createdBy !== "—" ? <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold border border-slate-200">{s.createdBy}</span> : <span className="text-slate-300">—</span>}</td>
                <td className="p-4 text-right text-slate-500 italic">{s.notes}</td>
              </tr>
            ))}{sortedAcad.length === 0 && <tr><td colSpan="6" className="p-8 text-slate-400 text-center">لم يحضر حصص.</td></tr>}</tbody>
          </table></div>
        </div>
      </div>
    );
  }

  // ===== قائمة العملاء =====
  if (activeTab === "customers") {
    const filteredCustomers = customers.filter(c => c._id.includes(searchPhone));
    const sortedCustomers = [...filteredCustomers].sort((a, b) => {
      const dir = custSortDir === "asc" ? 1 : -1;
      switch (custSortKey) {
        case "phone": return ((a._id||"").localeCompare(b._id||"")) * dir;
        case "region": return ((a.region||"").localeCompare(b.region||"", "ar")) * dir;
        case "paid": return (Number(a.totalPaid||0) - Number(b.totalPaid||0)) * dir;
        case "remaining": return (Number(a.totalRemaining||0) - Number(b.totalRemaining||0)) * dir;
        default: return 0;
      }
    });
    const totalPaid = filteredCustomers.reduce((s, c) => s + Number(c.totalPaid||0), 0);
    const totalRemaining = filteredCustomers.reduce((s, c) => s + Number(c.totalRemaining||0), 0);
    return (
      <div className="max-w-6xl mx-auto space-y-6 p-2 sm:p-0">
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-black text-slate-800">👥 قائمة العملاء</h2>
            <button onClick={() => exportCustomersToExcel(sortedCustomers)} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
          </div>
          <input type="text" placeholder="بحث بالهاتف..." value={searchPhone} onChange={e => setSearchPhone(e.target.value)} className={inputStyle + " w-full sm:w-72"} dir="ltr" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center"><p className="text-xs font-bold text-slate-500 mb-1">إجمالي المدفوع</p><p className="text-xl font-black text-green-700">{totalPaid.toLocaleString("en-US")} د.ك</p></div>
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center"><p className="text-xs font-bold text-slate-500 mb-1">إجمالي المديونيات</p><p className="text-xl font-black text-red-700">{totalRemaining.toLocaleString("en-US")} د.ك</p></div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-center text-sm min-w-[700px]">
            <thead className="bg-slate-50 text-slate-600 border-b-2 border-slate-300"><tr>
              <SortTh col="phone" sortKey={custSortKey} sortDir={custSortDir} onSort={handleCustSort}>رقم الهاتف</SortTh>
              <SortTh col="region" sortKey={custSortKey} sortDir={custSortDir} onSort={handleCustSort}>المنطقة</SortTh>
              <SortTh col="paid" sortKey={custSortKey} sortDir={custSortDir} onSort={handleCustSort} className="text-green-700">إجمالي المدفوع</SortTh>
              <SortTh col="remaining" sortKey={custSortKey} sortDir={custSortDir} onSort={handleCustSort} className="text-red-600">إجمالي المديونية</SortTh>
              <th className="p-4">إجراءات</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-300">
              {sortedCustomers.map(c => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-800" dir="ltr">{c._id}</td>
                  <td className="p-4"><span className="bg-slate-100 text-slate-500 text-xs font-bold px-3 py-1 rounded">{c.region}</span></td>
                  <td className="p-4 font-black text-green-600 bg-green-50/30">{(c.totalPaid||0).toLocaleString("en-US")} د.ك</td>
                  <td className={`p-4 font-black ${Number(c.totalRemaining) > 0 ? "text-red-500 bg-red-50/20" : "text-amber-500"}`}>{Number(c.totalRemaining) > 0 ? `${(c.totalRemaining).toLocaleString("en-US")} د.ك` : "0"}</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => fetchStatement(c._id)} className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold border border-blue-100">كشف الحساب</button>
                      <a href={whatsappLink(c._id)} target="_blank" rel="noopener noreferrer" className="bg-green-50 text-green-600 hover:bg-green-600 hover:text-white px-3 py-2 rounded-xl text-xs font-bold border border-green-100">💬</a>
                    </div>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && <tr><td colSpan="5" className="p-10 text-slate-400 text-center"><div className="text-3xl mb-2">📭</div>لا يوجد عملاء.</td></tr>}
            </tbody>
          </table></div>
        </div>
      </div>
    );
  }

  // ===== الحصص =====
  if (activeTab === "sessions") {
    let filteredSessions = sessions.filter(s => {
      const matchPhone = s.phone.includes(searchPhone);
      const matchName = sessionSearchName ? s.teacherName?.includes(sessionSearchName) : true;
      const sDate = new Date(s.date);
      const matchFrom = sessionDateFilter.from ? sDate >= new Date(sessionDateFilter.from) : true;
      const matchTo = sessionDateFilter.to ? sDate <= new Date(sessionDateFilter.to + "T23:59:59") : true;
      return matchPhone && matchName && matchFrom && matchTo;
    });

    const totalHours = filteredSessions.reduce((sum, s) => sum + Number(s.hours), 0);
    const activeSubs = allSubscriptions.filter(s => s.status !== "ملغي");
    const teacherOptions = teachersList.map(t => ({ value: t.name, label: t.name }));
    let availablePhones = [...new Set(activeSubs.map(s => s.phone))];
    if (sessionForm.teacherName) {
      availablePhones = [...new Set(activeSubs.filter(s => s.teachersDetails?.some(t => t.teacherName === sessionForm.teacherName)).map(s => s.phone))];
    }
    const phoneOptions = availablePhones.map(p => ({ value: p, label: p }));

    const sortedSessions = [...filteredSessions].sort((a, b) => {
      const dir = sessionSortDir === "asc" ? 1 : -1;
      if (sessionSortKey === "date") return (new Date(a.date) - new Date(b.date)) * dir;
      if (sessionSortKey === "hours") return (Number(a.hours) - Number(b.hours)) * dir;
      return String(a[sessionSortKey]||"").localeCompare(String(b[sessionSortKey]||""), "ar") * dir;
    });

    const toggleSelectAllSessions = () => {
      if (selectedSessionIds.length === filteredSessions.length) setSelectedSessionIds([]);
      else setSelectedSessionIds(filteredSessions.map(s => s._id));
    };

    const toggleSelectSession = (id) => {
      if (selectedSessionIds.includes(id)) setSelectedSessionIds(selectedSessionIds.filter(i => i !== id));
      else setSelectedSessionIds([...selectedSessionIds, id]);
    };

    const handleBulkDeleteSessions = async () => {
      if (!window.confirm(`⚠️ سيتم حذف ${selectedSessionIds.length} حصة. متأكد؟`)) return;
      try {
        for (const id of selectedSessionIds) { await fetch(`/api/customers/sessions/${id}`, { method: "DELETE" }); }
        setSelectedSessionIds([]); fetchAllData(); alert("✅ تم الحذف بنجاح");
      } catch { alert("حدث خطأ أثناء الحذف"); }
    };

    return (
      <div className="max-w-5xl mx-auto space-y-6 p-2 sm:p-0">
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-indigo-500"></div>
          <h2 className="text-xl font-black text-slate-800 mb-6">📝 تسجيل حصة جديدة</h2>
          <form onSubmit={handleSessionSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">المعلم/ة</label>
                <RS options={teacherOptions} value={sessionForm.teacherName} onChange={val => setSessionForm({ ...sessionForm, teacherName: val, phone: "" })} placeholder="-- اختر المعلم/ة --" accent="#4f46e5" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">رقم الطالب</label>
                <RS options={phoneOptions} value={sessionForm.phone} onChange={val => setSessionForm({ ...sessionForm, phone: val })} placeholder="اختر الطالب..." accent="#4f46e5" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">تاريخ الحصة</label>
                <input type="date" required value={sessionForm.date} onChange={e => setSessionForm({ ...sessionForm, date: e.target.value })} className={inputStyle} />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">ما تم تدريسه (ساعات)</label>
                <input type="number" required min="0.5" step="any" value={sessionForm.hours} onChange={e => setSessionForm({ ...sessionForm, hours: e.target.value })} className={`${inputStyle} !border-indigo-300 !bg-indigo-50 !text-indigo-700 font-black`} />
              </div>
            </div>
            {sessionForm.phone.length >= 8 && <StudentInfoCard phone={sessionForm.phone} allSubscriptions={allSubscriptions} allSessions={sessions} teacherFilter={sessionForm.teacherName || null} />}
            
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 flex items-center gap-2">
              <span className="text-xs text-slate-400 font-bold">سيتم التسجيل باسم:</span>
              <span className="text-xs font-black text-indigo-700">{sysUser?.name || "—"}</span>
            </div>

            <button type="submit" className="w-full bg-indigo-600 text-white font-black py-4 rounded-xl shadow-lg">حفظ الحصة ✓</button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="p-4 border-b bg-slate-50/50">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-800">سجل الحصص ({filteredSessions.length})</h2>
                {selectedSessionIds.length > 0 && (
                  <button onClick={handleBulkDeleteSessions} className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg text-xs font-black hover:bg-red-600 hover:text-white transition-colors">حذف ({selectedSessionIds.length}) 🗑</button>
                )}
                <button onClick={() => exportSessionsToExcel(sortedSessions)} className="bg-green-50 text-green-700 font-bold py-1.5 px-3 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-xs">Excel 📊</button>
              </div>
              <div className="flex gap-2 flex-wrap items-center">
                <button onClick={() => { setImportModal(true); setImportRows([]); setImportErrors([]); setImportResult(null); }} className="bg-indigo-50 text-indigo-700 font-bold py-2 px-3 rounded-xl border border-indigo-200 hover:bg-indigo-600 hover:text-white text-xs whitespace-nowrap">استيراد 📥</button>
                <input type="text" placeholder="بحث باسم المعلم/ة.." value={sessionSearchName} onChange={e => setSessionSearchName(e.target.value)} className={inputStyle + " w-36 sm:w-48 !p-2"} />
                <input type="text" placeholder="بحث بالهاتف..." value={searchPhone} onChange={e => setSearchPhone(e.target.value)} className={inputStyle + " w-36 sm:w-44 !p-2"} dir="ltr" />
              </div>
            </div>
            <div className="flex gap-3 flex-wrap items-center bg-white p-3 rounded-xl border border-slate-200">
               <label className="text-xs font-bold text-slate-500">من تاريخ:</label>
               <input type="date" value={sessionDateFilter.from} onChange={e => setSessionDateFilter({...sessionDateFilter, from: e.target.value})} className={inputStyle + " !w-auto !p-1.5"} />
               <label className="text-xs font-bold text-slate-500">إلى تاريخ:</label>
               <input type="date" value={sessionDateFilter.to} onChange={e => setSessionDateFilter({...sessionDateFilter, to: e.target.value})} className={inputStyle + " !w-auto !p-1.5"} />
               {(sessionDateFilter.from || sessionDateFilter.to) && (
                 <button onClick={() => setSessionDateFilter({from:"", to:""})} className="text-xs bg-slate-100 px-3 py-1.5 rounded font-bold text-slate-600 hover:bg-slate-200">مسح التاريخ</button>
               )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm min-w-[900px]">
              <thead className="bg-slate-50 text-slate-600 border-b-2 border-slate-300">
                <tr>
                  <th className="p-4 w-10"><input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" checked={filteredSessions.length > 0 && selectedSessionIds.length === filteredSessions.length} onChange={toggleSelectAllSessions} /></th>
                  <SortTh col="date" sortKey={sessionSortKey} sortDir={sessionSortDir} onSort={handleSessionSort}>التاريخ</SortTh>
                  <SortTh col="phone" sortKey={sessionSortKey} sortDir={sessionSortDir} onSort={handleSessionSort}>هاتف العميل</SortTh>
                  <SortTh col="teacherName" sortKey={sessionSortKey} sortDir={sessionSortDir} onSort={handleSessionSort}>المعلم/ة</SortTh>
                  <th className="p-4">المنطقة</th><th className="p-4">الصف</th><th className="p-4 text-blue-700">محجوزة</th>
                  <SortTh col="hours" sortKey={sessionSortKey} sortDir={sessionSortDir} onSort={handleSessionSort} className="text-indigo-700">المدة</SortTh>
                  <th className="p-4 text-green-700">الباقي</th><th className="p-4 text-slate-500">المستخدم</th><th className="p-4">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {sortedSessions.map(s => {
                  const subs = allSubscriptions.filter(sub => sub.phone === s.phone && sub.status !== "ملغي");
                  const booked = subs.reduce((sum, sub) => { const t = (sub.teachersDetails || []).find(t => t.teacherName === s.teacherName); return sum + (t ? Number(t.hours || 0) : 0); }, 0);
                  const consumed = sessions.filter(ss => ss.phone === s.phone && ss.teacherName === s.teacherName).reduce((sum, ss) => sum + Number(ss.hours), 0);
                  const region = subs[0]?.region || "—";
                  const grade = subs[0]?.grade || "—";
                  return (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <td className="p-4"><input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" checked={selectedSessionIds.includes(s._id)} onChange={() => toggleSelectSession(s._id)} /></td>
                      <td className="p-4 text-slate-500 whitespace-nowrap">{new Date(s.date).toLocaleDateString("en-US")}</td>
                      <td className="p-4 font-bold text-slate-800" dir="ltr">{s.phone}</td>
                      <td className="p-4 text-slate-700">أ. {s.teacherName}</td>
                      <td className="p-4 text-xs text-slate-500">{region}</td>
                      <td className="p-4 text-xs text-slate-600">{grade}</td>
                      <td className="p-4 font-black text-blue-600 bg-blue-50/30">{booked} <span className="text-[10px] font-normal">ساعة</span></td>
                      <td className="p-4 font-black text-indigo-600 bg-indigo-50/30">{s.hours} ساعة</td>
                      <td className={`p-4 font-black ${booked - consumed <= 0 ? "text-red-500" : "text-green-600"}`}>{booked - consumed} ساعة</td>
                      <td className="p-4 text-xs">{s.createdBy || s.updatedBy || s.user || s.userName ? <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold border border-slate-200">{s.createdBy || s.updatedBy || s.user || s.userName}</span> : <span className="text-slate-300">—</span>}</td>
                      <td className="p-4">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => setEditSession({...s, date: new Date(s.date).toISOString().split("T")[0]})} className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all">تعديل ✏️</button>
                          <button onClick={() => handleDeleteSession(s._id)} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all">حذف 🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredSessions.length === 0 && <tr><td colSpan="11" className="p-10 text-slate-500 text-center">لا توجد حصص.</td></tr>}
              </tbody>
              {filteredSessions.length > 0 && <tfoot className="bg-indigo-50 border-t border-indigo-100"><tr><td colSpan="10" className="p-4 text-left font-bold text-indigo-800">إجمالي ساعات التدريس (بناءً على التصفية):</td><td className="p-4 font-black text-indigo-700 text-xl">{totalHours}</td></tr></tfoot>}
            </table>
          </div>
        </div>

        {editSession && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border-t-8 border-blue-500">
              <div className="p-6">
                <div className="flex justify-between items-center mb-5"><h3 className="text-xl font-black text-slate-800">✏️ تعديل الحصة</h3><button onClick={() => setEditSession(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 font-bold">✕</button></div>
                <form onSubmit={handleEditSessionSubmit} className="space-y-4">
                  <div><label className="text-xs font-bold text-slate-500 mb-1 block">تاريخ الحصة</label><input type="date" required value={editSession.date} onChange={e => setEditSession({...editSession, date: e.target.value})} className={inputStyle} /></div>
                  <div><label className="text-xs font-bold text-slate-500 mb-1 block">الساعات</label><input type="number" required min="0.5" step="any" value={editSession.hours} onChange={e => setEditSession({...editSession, hours: e.target.value})} className={`${inputStyle} !border-indigo-300 !bg-indigo-50 !text-indigo-700 font-black`} /></div>
                  <div><label className="text-xs font-bold text-slate-500 mb-1 block">ملاحظات</label><input type="text" value={editSession.notes || ""} onChange={e => setEditSession({...editSession, notes: e.target.value})} className={inputStyle} /></div>
                  <div className="flex gap-3"><button type="submit" className="flex-1 bg-blue-600 text-white font-black py-3 rounded-xl">حفظ التعديل ✓</button><button type="button" onClick={() => setEditSession(null)} className="flex-1 bg-slate-100 text-slate-700 font-bold py-3 rounded-xl">إلغاء</button></div>
                </form>
              </div>
            </div>
          </div>
        )}

        {importModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" dir="rtl">
            <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="p-5 border-b flex justify-between items-center bg-indigo-50"><h3 className="font-black text-indigo-800">📥 استيراد حصص من Excel</h3><button onClick={() => setImportModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow text-slate-400 font-bold">✕</button></div>
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4"><p className="font-black text-amber-800 mb-1">① تحميل النموذج</p><p className="text-xs text-amber-700 mb-3">الأعمدة المطلوبة: <span className="font-bold">الهاتف | المعلم/ة | تاريخ الحصة | الساعات</span></p><button onClick={downloadSessionsTemplate} className="bg-amber-500 hover:bg-amber-600 text-white font-black px-4 py-2 rounded-xl text-sm">⬇️ تحميل نموذج Excel</button></div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4"><p className="font-black text-indigo-800 mb-2">② رفع الملف</p><input ref={importFileRef} type="file" accept=".xlsx,.xls" onChange={handleImportSessionsFile} className="hidden" /><button onClick={() => importFileRef.current.click()} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-4 py-2 rounded-xl text-sm">📂 اختر ملف Excel</button></div>
                {importErrors.length > 0 && (<div className="bg-red-50 border border-red-200 rounded-2xl p-4"><p className="font-black text-red-700 mb-2">⚠️ أخطاء ({importErrors.length})</p><ul className="space-y-1 max-h-32 overflow-y-auto">{importErrors.map((e, i) => <li key={i} className="text-xs text-red-600">• {e}</li>)}</ul></div>)}
                {importRows.length > 0 && (<div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4"><p className="font-black text-emerald-800 mb-3">③ معاينة — {importRows.length} حصة</p><div className="overflow-x-auto rounded-xl border border-emerald-200 bg-white max-h-40 overflow-y-auto"><table className="w-full text-xs text-center"><thead className="bg-emerald-100 font-black text-emerald-800 sticky top-0"><tr><th className="p-2">الهاتف</th><th className="p-2">المعلم/ة</th><th className="p-2">التاريخ</th><th className="p-2">الساعات</th></tr></thead><tbody className="divide-y divide-emerald-100">{importRows.map((r, i) => (<tr key={i}><td className="p-2 font-bold" dir="ltr">{r.phone}</td><td className="p-2">{r.teacherName}</td><td className="p-2">{r.date}</td><td className="p-2 font-black text-indigo-600">{r.hours}</td></tr>))}</tbody></table></div>{importErrors.length === 0 && (<button onClick={handleImportSessionsSubmit} disabled={importLoading} className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black py-3 rounded-2xl text-sm">{importLoading ? "⏳ جاري الاستيراد..." : `✓ تأكيد استيراد ${importRows.length} حصة`}</button>)}</div>)}
                {importResult && (<div className={`rounded-2xl p-4 border ${importResult.failed > 0 && importResult.inserted === 0 ? "bg-red-50 border-red-200" : "bg-emerald-50 border-emerald-200"}`}><p className="font-black text-emerald-800 mb-1">✅ تم الاستيراد</p><p className="text-sm text-emerald-700">تم إضافة <span className="font-black">{importResult.inserted}</span> حصة</p>{importResult.failed > 0 && (<div className="mt-2"><p className="text-xs text-red-600 font-bold">⚠️ فشل {importResult.failed} حصة:</p><ul className="text-xs text-red-500 mt-1 space-y-0.5 max-h-24 overflow-y-auto">{importResult.failedDetails.map((d, i) => <li key={i}>• {d}</li>)}</ul></div>)}<button onClick={() => setImportModal(false)} className="mt-3 bg-emerald-600 text-white font-black px-5 py-2 rounded-xl text-sm">إغلاق</button></div>)}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===== المستحقات =====
  if (activeTab === "dues") {
    const filteredDues = dues.filter(d => {
      const matchPhone = d.phone.includes(searchPhone);
      const dueDate = new Date(d.remainingDueDate);
      const matchFrom = dateFilter.from ? dueDate >= new Date(dateFilter.from) : true;
      const matchTo = dateFilter.to ? dueDate <= new Date(dateFilter.to) : true;
      return matchPhone && matchFrom && matchTo;
    });
    const sortedDues = [...filteredDues].sort((a, b) => {
      const dir = duesSortDir === "asc" ? 1 : -1;
      switch (duesSortKey) {
        case "dueDate": return (new Date(a.remainingDueDate || 0) - new Date(b.remainingDueDate || 0)) * dir;
        case "phone":   return ((a.phone || "").localeCompare(b.phone || "")) * dir;
        case "grade":   return ((a.grade || "").localeCompare(b.grade || "", "ar")) * dir;
        case "amount":  return (Number(a.remainingAmount || 0) - Number(b.remainingAmount || 0)) * dir;
        default: return 0;
      }
    });
    const totalDues = filteredDues.reduce((sum, d) => sum + Number(d.remainingAmount), 0);

    const toggleSelectAllDues = () => {
      if (selectedDueIds.length === sortedDues.length) setSelectedDueIds([]);
      else setSelectedDueIds(sortedDues.map(d => d._id));
    };

    const toggleSelectDue = (id) => {
      if (selectedDueIds.includes(id)) setSelectedDueIds(selectedDueIds.filter(i => i !== id));
      else setSelectedDueIds([...selectedDueIds, id]);
    };

    const handleBulkDeleteDues = async () => {
      if (!window.confirm(`⚠️ سيتم تصفير مديونية ${selectedDueIds.length} اشتراك. هل أنت متأكد؟`)) return;
      try {
        for (const id of selectedDueIds) {
          await fetch(`/api/subscriptions/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ remainingDueDate: null, remainingAmount: 0 }) });
        }
        setSelectedDueIds([]); fetchAllData(); alert("✅ تم التصفير بنجاح");
      } catch { alert("حدث خطأ"); }
    };

    return (
      <div className="max-w-6xl mx-auto space-y-6 p-2 sm:p-0">
        <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-red-500"></div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-black text-slate-800">⏰ مديونيات العملاء</h2>
            <button onClick={() => exportDuesToExcel(sortedDues)} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-5 rounded-xl border items-end">
            <div><label className="block text-[10px] font-bold text-slate-600 mb-1.5">بحث بالهاتف</label><input type="text" value={searchPhone} onChange={e => setSearchPhone(e.target.value)} className={inputStyle} dir="ltr" /></div>
            <div><label className="block text-[10px] font-bold text-slate-600 mb-1.5">من تاريخ الاستحقاق</label><input type="date" value={dateFilter.from} onChange={e => setDateFilter({ ...dateFilter, from: e.target.value })} className={inputStyle} /></div>
            <div><label className="block text-[10px] font-bold text-slate-600 mb-1.5">إلى تاريخ الاستحقاق</label><input type="date" value={dateFilter.to} onChange={e => setDateFilter({ ...dateFilter, to: e.target.value })} className={inputStyle} /></div>
            <div className="flex gap-2">
               <button onClick={() => { setSearchPhone(""); setDateFilter({ from: "", to: "" }); }} className="bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-xl font-bold h-[42px] flex-1">إلغاء ✖</button>
               {selectedDueIds.length > 0 && (
                 <button onClick={handleBulkDeleteDues} className="bg-red-100 text-red-700 px-4 py-2.5 rounded-xl font-bold hover:bg-red-600 hover:text-white h-[42px] flex-1 transition-all">حذف ({selectedDueIds.length}) 🗑</button>
               )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-center text-sm min-w-[750px]">
            <thead className="bg-red-50 text-red-800 border-b-2 border-red-300">
              <tr>
                <th className="p-4 w-10">
                  <input type="checkbox" className="w-4 h-4 accent-red-600 cursor-pointer" checked={sortedDues.length > 0 && selectedDueIds.length === sortedDues.length} onChange={toggleSelectAllDues} />
                </th>
                <SortTh col="dueDate" sortKey={duesSortKey} sortDir={duesSortDir} onSort={handleDuesSort}>تاريخ الاستحقاق</SortTh>
                <SortTh col="phone"   sortKey={duesSortKey} sortDir={duesSortDir} onSort={handleDuesSort}>رقم الهاتف</SortTh>
                <SortTh col="grade"   sortKey={duesSortKey} sortDir={duesSortDir} onSort={handleDuesSort}>الصف</SortTh>
                <SortTh col="amount"  sortKey={duesSortKey} sortDir={duesSortDir} onSort={handleDuesSort}>المبلغ المطلوب</SortTh>
                <th className="p-4 whitespace-nowrap">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {sortedDues.map(d => {
                const isOverdue = new Date(d.remainingDueDate) < new Date();
                return (
                  <tr key={d._id} className={`hover:bg-slate-50 ${isOverdue ? "bg-red-50/20" : ""}`}>
                    <td className="p-4">
                      <input type="checkbox" className="w-4 h-4 accent-red-600 cursor-pointer" checked={selectedDueIds.includes(d._id)} onChange={() => toggleSelectDue(d._id)} />
                    </td>
                    <td className={`p-4 font-bold whitespace-nowrap ${isOverdue ? "text-red-600" : "text-slate-600"}`}>
                      {new Date(d.remainingDueDate).toLocaleDateString("en-US")}
                      {isOverdue && <span className="mr-2 text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">متأخر</span>}
                    </td>
                    <td className="p-4 font-bold text-slate-800 whitespace-nowrap" dir="ltr">{d.phone}</td>
                    <td className="p-4 text-slate-600">{d.grade}</td>
                    <td className="p-4 font-black text-red-600 text-base bg-red-50/20">{d.remainingAmount} <span className="text-xs font-normal">د.ك</span></td>
                    <td className="p-4 whitespace-nowrap">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => { setReceiptModal(d); setReceiptForm({ amountNow: d.remainingAmount, scheduleAmount: "", scheduleDueDate: "", paymentMethod: "", date: new Date().toISOString().split("T")[0], statement: "سداد دفعة من المديونية" }); }} className="bg-green-50 text-green-700 hover:bg-green-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold border border-green-200">سداد 💰</button>
                        <a href={whatsappLink(d.phone)} target="_blank" rel="noopener noreferrer" className="bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white px-3 py-2 rounded-xl text-xs font-bold border border-emerald-200">💬</a>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredDues.length === 0 && <tr><td colSpan="6" className="p-10 text-slate-500 text-center"><div className="text-3xl mb-2">✨</div>لا توجد مديونيات.</td></tr>}
            </tbody>
            {filteredDues.length > 0 && <tfoot className="bg-slate-50 border-t"><tr><td colSpan="4" className="p-4 text-left font-bold text-slate-600">إجمالي المبالغ المطلوبة:</td><td className="p-4 font-black text-red-600 text-xl">{totalDues} <span className="text-sm font-normal">د.ك</span></td><td></td></tr></tfoot>}
          </table></div>
        </div>

        {receiptModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
            <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="p-5 border-b bg-slate-50 flex justify-between items-center"><h3 className="text-lg font-black">💰 سداد المديونية</h3><button onClick={() => setReceiptModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-sm text-slate-400 font-bold">✕</button></div>
              <div className="p-6">
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center mb-4"><p className="text-xs text-red-500 font-bold">المبلغ الكلي المطلوب</p><p className="text-2xl font-black text-red-700">{receiptModal.remainingAmount} د.ك</p><p className="text-xs text-slate-400 font-mono" dir="ltr">{receiptModal.phone}</p></div>
                <form onSubmit={handleReceiptSubmit} className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                    <p className="text-xs font-black text-green-700">✅ المدفوع الآن</p>
                    <input type="number" required min="0.01" step="any" value={receiptForm.amountNow} onChange={e => setReceiptForm({ ...receiptForm, amountNow: e.target.value })} className="w-full bg-white border border-green-300 text-green-700 font-black text-lg rounded-xl p-3 text-center outline-none" />
                    <select required value={receiptForm.paymentMethod} onChange={e => setReceiptForm({ ...receiptForm, paymentMethod: e.target.value })} className={inputStyle}><option value="">-- اختر الحساب --</option>{financialAccounts.map(acc => <option key={acc._id} value={acc.name}>{acc.name}</option>)}</select>
                    <input type="date" value={receiptForm.date} onChange={e => setReceiptForm({ ...receiptForm, date: e.target.value })} className={inputStyle} />
                    <input type="text" placeholder="البيان..." value={receiptForm.statement} onChange={e => setReceiptForm({ ...receiptForm, statement: e.target.value })} className={inputStyle} />
                  </div>
                  {Number(receiptForm.amountNow) > 0 && Number(receiptForm.amountNow) < receiptModal.remainingAmount && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-black text-blue-700">📅 جدولة المتبقي</p>
                      <div className="flex items-center gap-2"><span className="text-xs text-slate-500 whitespace-nowrap">المبلغ المجدول:</span><input readOnly value={receiptModal.remainingAmount - Number(receiptForm.amountNow)} className="flex-1 bg-slate-100 border border-slate-200 font-black text-center rounded-xl p-2.5 text-sm" /><span className="text-xs font-bold text-slate-500">د.ك</span></div>
                      <div><label className="block text-[10px] font-bold text-blue-600 mb-1">تاريخ السداد الجديد *</label><input type="date" required value={receiptForm.scheduleDueDate} onChange={e => setReceiptForm({ ...receiptForm, scheduleDueDate: e.target.value })} className="w-full bg-blue-50 border border-blue-300 rounded-xl p-2.5 text-sm outline-none" /></div>
                    </div>
                  )}
                  <button type="submit" className="w-full bg-green-600 text-white py-4 rounded-2xl font-black shadow-lg">تأكيد السداد ✓</button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  return null;
}