import { useState, useEffect } from "react";
import Select from "react-select";
import * as XLSX from "xlsx";

const rsStyles = (accent = "#6366f1") => ({
  control: (base, state) => ({
    ...base, direction: "rtl", borderRadius: 12,
    border: `1.5px solid ${state.isFocused ? accent : "#e2e8f0"}`,
    boxShadow: state.isFocused ? `0 0 0 3px ${accent}22` : "none",
    background: state.isDisabled ? "#f1f5f9" : "#f8fafc",
    minHeight: 44, fontSize: 14, fontFamily: "inherit",
    cursor: state.isDisabled ? "not-allowed" : "pointer",
    "&:hover": { borderColor: state.isFocused ? accent : "#cbd5e1" },
  }),
  menu: (base) => ({
    ...base, borderRadius: 14, border: "1.5px solid #e2e8f0",
    boxShadow: "0 20px 50px -10px rgba(15,23,42,0.18)",
    overflow: "hidden", zIndex: 99999, direction: "rtl", fontFamily: "inherit",
  }),
  menuPortal: (base) => ({ ...base, zIndex: 99999 }),
  option: (base, state) => ({
    ...base, direction: "rtl", fontSize: 13,
    fontWeight: state.isSelected ? 700 : 500,
    background: state.isSelected ? "#eef2ff" : state.isFocused ? "#f8fafc" : "transparent",
    color: state.isSelected ? "#4338ca" : "#334155",
    cursor: "pointer", padding: "10px 14px",
  }),
  singleValue: (base) => ({ ...base, color: "#1e293b", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#94a3b8", fontWeight: 400 }),
  input: (base) => ({ ...base, direction: "rtl", fontFamily: "inherit" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base, color: "#94a3b8", transition: "transform .2s",
    transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none", padding: "0 8px",
  }),
  clearIndicator: (base) => ({ ...base, color: "#94a3b8", cursor: "pointer", padding: "0 4px" }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 13, color: "#94a3b8", direction: "rtl" }),
});

function RS({ options, value, onChange, placeholder = "اختر...", isDisabled = false, isClearable = false, accent = "#6366f1" }) {
  const selected = options.find(o => o.value === value) || null;
  return (
    <Select
      options={options} value={selected}
      onChange={opt => onChange(opt ? opt.value : "")}
      placeholder={placeholder} isDisabled={isDisabled}
      isClearable={isClearable} isSearchable isRtl
      menuPortalTarget={typeof document !== "undefined" ? document.body : null}
      menuPosition="fixed" styles={rsStyles(accent)}
      noOptionsMessage={() => "لا توجد نتائج"}
    />
  );
}


// ملاحظة تفصيل الساعات: أصلي + تجديدات
function HoursNote({ total, breakdown = [] }) {
  if (!breakdown || breakdown.length === 0) return null;
  const renewedHours = breakdown.reduce((s, r) => s + (r.newHours || 0), 0);
  const originalHours = Math.max(0, total - renewedHours);
  return (
    <div className="text-[10px] text-slate-500 font-bold mt-0.5 leading-tight">
      <span className="text-slate-600">{originalHours} أصلي</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600"> + {r.newHours} تجديد{breakdown.length > 1 ? ` ${i+1}` : ""}</span>
      ))}
    </div>
  );
}

// ملاحظة تفصيل المبالغ
function AmountNote({ total, breakdown = [] }) {
  if (!breakdown || breakdown.length === 0) return null;
  const renewedAmount = breakdown.reduce((s, r) => s + (r.newAmount || 0), 0);
  const originalAmount = Math.max(0, total - renewedAmount);
  return (
    <div className="text-[10px] text-slate-500 font-bold mt-0.5 leading-tight">
      <span className="text-slate-600">{originalAmount} أصلي</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600"> + {r.newAmount} تجديد{breakdown.length > 1 ? ` ${i+1}` : ""}</span>
      ))}
    </div>
  );
}

function SortTh({ children, col, sortKey, sortDir, onSort }) {
  const active = sortKey === col;
  return (
    <th className="p-4 whitespace-nowrap cursor-pointer select-none" onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">{children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.35, color: active ? "#10b981" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

export default function TeacherSalaries() {
  const [salaries, setSalaries] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("calculate");
  const [teachersList, setTeachersList] = useState([]);
  const [regionsList, setRegionsList] = useState([]);
  const [sortKey, setSortKey] = useState("teacherName");
  const [sortDir, setSortDir] = useState("asc");

  const [dateFilter, setDateFilter] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0],
    to: new Date().toISOString().split("T")[0],
  });
  const [filterTeacher, setFilterTeacher] = useState("");
  const [filterRegion, setFilterRegion] = useState("");
  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: "", notes: "", paymentDate: new Date().toISOString().split("T")[0], financialAccount: "" });
  const [hourlyRate, setHourlyRate] = useState(5.5);
  const [rowOverrides, setRowOverrides] = useState({});
  const [payAllModal, setPayAllModal] = useState(null);
  const [payAllForm, setPayAllForm] = useState({ amount: "", notes: "" });
  const [filterPaidStatus, setFilterPaidStatus] = useState(""); // "" | "paid" | "unpaid"
  const [financialAccounts, setFinancialAccounts] = useState([]);

  const fetchSalaries = () => {
    setLoading(true);
    let url = `/api/teacher-salaries/calculate?from=${dateFilter.from}&to=${dateFilter.to}`;
    if (filterTeacher) url += `&teacherName=${encodeURIComponent(filterTeacher)}`;
    if (filterRegion) url += `&region=${encodeURIComponent(filterRegion)}`;
    fetch(url).then(r => r.json()).then(data => { setSalaries(Array.isArray(data) ? data : []); setLoading(false); }).catch(() => setLoading(false));
  };

  const fetchHistory = () => {
    let url = `/api/teacher-salaries/history?`;
    if (filterTeacher) url += `teacherName=${encodeURIComponent(filterTeacher)}&`;
    fetch(url).then(r => r.json()).then(data => setHistory(Array.isArray(data) ? data : [])).catch(() => {});
  };

  useEffect(() => {
    fetch("/api/settings/teachers").then(r => r.json()).then(data => setTeachersList(Array.isArray(data) ? data : [])).catch(() => {});
    fetch("/api/teacher-salaries/regions").then(r => r.json()).then(data => setRegionsList(Array.isArray(data) ? data : [])).catch(() => {});
    fetch("/api/settings/financial-accounts").then(r => r.json()).then(data => setFinancialAccounts(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  useEffect(() => { fetchSalaries(); fetchHistory(); }, [dateFilter, filterTeacher, filterRegion]);

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        teacherName: payModal.teacherName,
        clientPhone: payModal.clientPhone,
        periodFrom: dateFilter.from,
        periodTo: dateFilter.to,
        dueHours: payModal.netDueHours,
        amount: Number(payForm.amount),
        notes: payForm.notes,
        paymentDate: payForm.paymentDate,
        financialAccount: payForm.financialAccount,
      };
      const res = await fetch("/api/teacher-salaries/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (res.ok) { alert("✅ تم تسجيل سداد الراتب!"); setPayModal(null); setPayForm({ amount: "", notes: "" }); fetchSalaries(); fetchHistory(); }
      else alert(data.message || "حدث خطأ");
    } catch { alert("خطأ في الاتصال"); }
  };

  const handlePayAll = async (e) => {
    e.preventDefault();
    try {
      let hasError = false;
      for (const row of payAllModal.rows) {
        if (row.netDueHours <= 0) continue;
        const payload = {
          teacherName: row.teacherName,
          clientPhone: row.clientPhone,
          periodFrom: dateFilter.from,
          periodTo: dateFilter.to,
          dueHours: row.netDueHours,
          amount: Math.round((row.netDueHours / payAllModal.totalHours) * Number(payAllForm.amount)),
          notes: payAllForm.notes,
        };
        const res = await fetch("/api/teacher-salaries/pay", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const d = await res.json();
          if (!d.message?.includes("تم دفع")) { hasError = true; }
        }
      }
      alert(hasError ? "⚠️ تم الدفع مع بعض الأخطاء - راجع السجل" : `✅ تم تسجيل سداد جميع مستحقات أ. ${payAllModal.teacherName}`);
      setPayAllModal(null);
      setPayAllForm({ amount: "", notes: "" });
      fetchSalaries(); fetchHistory();
    } catch { alert("خطأ في الاتصال"); }
  };

  const handleDeleteHistory = async (id) => {
    if (!window.confirm("حذف سجل الراتب هذا؟")) return;
    try {
      const res = await fetch(`/api/teacher-salaries/${id}`, { method: "DELETE" });
      if (res.ok) { alert("تم الحذف"); fetchHistory(); fetchSalaries(); }
    } catch { alert("خطأ"); }
  };

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
  };

  const filteredSalaries = filterPaidStatus === "paid" ? salaries.filter(r=>r.isPaid)
    : filterPaidStatus === "unpaid" ? salaries.filter(r=>!r.isPaid && r.netDueHours > 0)
    : salaries;

  const sorted = [...filteredSalaries].sort((a, b) => {
    // المستحق أعلى، المدفوع أسفل
    if (a.isPaid !== b.isPaid) return a.isPaid ? 1 : -1;
    const dir = sortDir === "asc" ? 1 : -1;
    const av = a[sortKey]; const bv = b[sortKey];
    if (typeof av === "number") return (av - bv) * dir;
    return String(av || "").localeCompare(String(bv || ""), "ar") * dir;
  });

  const rowKey = (row) => `${row.teacherName}__${row.clientPhone}`;
  const getRowRate = (row) => rowOverrides[rowKey(row)]?.rate ?? hourlyRate;
  const getRowAmount = (row) => {
    const ov = rowOverrides[rowKey(row)];
    if (ov?.amount !== undefined) return ov.amount;
    return row.netDueHours > 0 ? (row.netDueHours * getRowRate(row)).toFixed(2) : "";
  };
  const setRowRate = (row, val) => {
    const k = rowKey(row);
    const rate = Number(val) || 0;
    setRowOverrides(prev => ({ ...prev, [k]: { ...prev[k], rate, amount: (row.netDueHours * rate).toFixed(2) } }));
  };
  const setRowAmount = (row, val) => {
    const k = rowKey(row);
    setRowOverrides(prev => ({ ...prev, [k]: { ...prev[k], amount: val } }));
  };

  const teacherTotals = {};
  salaries.forEach(r => {
    if (!teacherTotals[r.teacherName]) teacherTotals[r.teacherName] = { completedInPeriod: 0, netDueHours: 0, rows: [] };
    teacherTotals[r.teacherName].completedInPeriod += Number(r.completedInPeriod || 0);
    teacherTotals[r.teacherName].netDueHours += Number(r.netDueHours || 0);
    teacherTotals[r.teacherName].rows.push(r);
  });
  const totalNetDue = salaries.reduce((s, r) => s + Number(r.netDueHours || 0), 0);
  const totalCompleted = salaries.reduce((s, r) => s + Number(r.completedInPeriod || 0), 0);

  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all outline-none";


  const exportSalariesToExcel = () => {
    const data = sorted.map(r => ({
      "المدرس": r.teacherName, "المنطقة": r.region||"", "الصف": r.grade||"",
      "هاتف الطالب": r.clientPhone, "محجوز": r.totalBooked||0,
      "تم كلي": r.completedAllTime||0, "مستحق الفترة": r.netDueHours||0,
      "المبلغ (د.ك)": getRowAmount(r)||0, "حالة الدفع": r.isPaid ? "مدفوع" : "مستحق"
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "رواتب المدرسين");
    XLSX.writeFile(wb, "رواتب_المدرسين.xlsx");
  };
  return (
    <div className="max-w-7xl mx-auto space-y-6" dir="rtl">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500"></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">💸 رواتب وتصفية المدرسين</h2>
            <p className="text-slate-500 text-sm mt-1">تصفية الساعات المنجزة والمحاسبة مع منع التكرار</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button onClick={exportSalariesToExcel} className="bg-green-50 text-green-700 font-bold py-3 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
            <div className="bg-emerald-50 border border-emerald-100 px-5 py-3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-emerald-600">إجمالي تم</p>
              <p className="text-xl font-black text-emerald-700">{totalCompleted} ساعة</p>
            </div>
            <div className="bg-blue-50 border border-blue-100 px-5 py-3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-blue-600">صافي المستحق</p>
              <p className="text-xl font-black text-blue-700">{totalNetDue} ساعة</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-4">
        <span className="text-amber-700 font-black text-sm whitespace-nowrap">💰 سعر الساعة:</span>
        <input type="number" min="0" step="any" value={hourlyRate}
          onChange={e => setHourlyRate(Number(e.target.value) || 0)}
          className="w-32 bg-white border border-amber-300 text-amber-800 font-black text-center text-lg rounded-xl p-2 outline-none focus:ring-2 focus:ring-amber-400" />
        <span className="text-amber-600 font-bold text-sm">د.ك / ساعة</span>
        <span className="text-xs text-amber-500 mr-auto">يُستخدم لحساب الإجمالي تلقائياً عند الدفع</span>
      </div>

      <div className="bg-white p-5 rounded-2xl border shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5">من تاريخ</label>
            <input type="date" value={dateFilter.from} onChange={e => setDateFilter({ ...dateFilter, from: e.target.value })} className={inputStyle} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5">إلى تاريخ</label>
            <input type="date" value={dateFilter.to} onChange={e => setDateFilter({ ...dateFilter, to: e.target.value })} className={inputStyle} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5">اسم المعلم/ة</label>
            <RS
              options={[{ value: "", label: "كل المدرسين" }, ...teachersList.map(t => ({ value: t.name, label: t.name }))]}
              value={filterTeacher}
              onChange={setFilterTeacher}
              placeholder="كل المدرسين"
              isClearable
              accent="#10b981"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1.5">المنطقة</label>
            <RS
              options={[{ value: "", label: "كل المناطق" }, ...regionsList.map(r => ({ value: r, label: r }))]}
              value={filterRegion}
              onChange={setFilterRegion}
              placeholder="كل المناطق"
              isClearable
              accent="#10b981"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-2 bg-white p-2 rounded-2xl shadow-sm border">
        <button onClick={() => setActiveTab("calculate")}
          className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "calculate" ? "bg-emerald-600 text-white shadow" : "text-slate-500 hover:bg-slate-50"}`}>
          📊 المستحقات ({salaries.length})
        </button>
        <button onClick={() => setActiveTab("history")}
          className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "history" ? "bg-blue-600 text-white shadow" : "text-slate-500 hover:bg-slate-50"}`}>
          📋 سجل المدفوعات ({history.length})
        </button>
      </div>

      {activeTab === "calculate" && (
        loading ? (
          <div className="flex justify-center py-10"><div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div></div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-center text-sm">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
                  <tr>
                    <SortTh col="teacherName" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المعلم/ة</SortTh>
                    <SortTh col="region" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المنطقة</SortTh>
                    <SortTh col="grade" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الصف</SortTh>
                    <SortTh col="clientPhone" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الطالب</SortTh>
                    <th className="p-4 text-blue-600 whitespace-nowrap">واتساب</th>
                    <SortTh col="totalBooked" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>محجوز</SortTh>
                    <SortTh col="completedAllTime" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تم كلي</SortTh>
                    <th className="p-4 whitespace-nowrap text-slate-500">تواريخ الحصص</th>
                    <SortTh col="remainingHours" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>باقي</SortTh>
                    <SortTh col="alreadyPaidHours" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>مدفوع سابقاً</SortTh>
                    <SortTh col="netDueHours" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>مستحق الفترة</SortTh>
                    <th className="p-4 whitespace-nowrap text-amber-600">سعر الساعة</th>
                    <th className="p-4 whitespace-nowrap text-emerald-700">المبلغ</th>
                    <SortTh col="clientRemainingAmount" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>مديونية الطالب</SortTh>
                    <th className="p-4">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {sorted.map((row, i) => (
                    <tr key={i} className={`hover:bg-slate-50 transition-colors ${row.isPaid ? "opacity-40" : ""}`}>
                      <td className="p-3 font-bold text-slate-800 whitespace-nowrap">{row.teacherName}</td>
                      <td className="p-3 text-xs text-slate-500">{row.region || "—"}</td>
                      <td className="p-3 text-xs text-slate-600">{row.grade || "—"}</td>
                      <td className="p-3 font-bold text-slate-700 text-xs" dir="ltr">{row.clientPhone}</td>
                      <td className="p-3">
                        <a href={`https://wa.me/965${row.clientPhone?.replace(/\D/g,"")}`} target="_blank" rel="noopener noreferrer"
                          className="bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded-lg text-xs font-bold">💬</a>
                      </td>
                      <td className="p-3 font-black text-blue-600 bg-blue-50/20">
                        {row.totalBooked || "—"}
                        <HoursNote total={row.totalBooked} breakdown={row.renewalBreakdown} />
                      </td>
                      <td className="p-3 font-black text-slate-600">{row.completedAllTime || "—"}</td>
                      <td className="p-3 text-xs text-slate-400">
                        {(row.sessionDates||[]).filter(sd=>sd&&sd.date).map((sd,si)=>(
                          <div key={si} className="whitespace-nowrap text-slate-600 font-bold">
                            {new Date(sd.date).toLocaleDateString("en-GB")}
                            <span className="text-emerald-600 font-bold mr-1">({sd.hours}س)</span>
                          </div>
                        ))}
                        {(!row.sessionDates||row.sessionDates.length===0)&&<span className="text-slate-300 text-xs">—</span>}
                      </td>
                      <td className={`p-3 font-black ${row.remainingHours > 0 ? "text-red-500" : "text-slate-300"}`}>
                        {row.remainingHours > 0 ? row.remainingHours : "✓"}
                      </td>
                      <td className="p-3 font-black text-slate-400">{row.alreadyPaidHours > 0 ? <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs">{row.alreadyPaidHours} ✓</span> : "—"}</td>
                      <td className={`p-3 font-black text-xl ${row.netDueHours > 0 ? "text-blue-700 bg-blue-50/30" : "text-slate-300"}`}>
                        {row.netDueHours > 0 ? row.netDueHours : "—"}
                      </td>
                      <td className="p-3 font-bold text-amber-700 bg-amber-50/30 whitespace-nowrap">
                        <input type="number" min="0" step="any" value={getRowRate(row)}
                          onChange={e => setRowRate(row, e.target.value)}
                          className="w-16 text-center bg-amber-50 border border-amber-300 text-amber-800 font-bold rounded-lg px-1 py-1 text-xs outline-none focus:ring-2 focus:ring-amber-400" />
                        <span className="text-[10px] text-amber-500 mr-1">د.ك</span>
                      </td>
                      <td className="p-3 font-black text-emerald-700 bg-emerald-50/40 whitespace-nowrap">
                        {row.netDueHours > 0 ? (
                          <>
                            <input type="number" min="0" step="0.01" value={getRowAmount(row)}
                              onChange={e => setRowAmount(row, e.target.value)}
                              className="w-20 text-center bg-emerald-50 border border-emerald-300 text-emerald-800 font-black rounded-lg px-1 py-1 text-xs outline-none focus:ring-2 focus:ring-emerald-400" />
                            <span className="text-[10px] text-emerald-500 mr-1">د.ك</span>
                          </>
                        ) : "—"}
                      </td>
                      <td className="p-3">
                        {row.clientRemainingAmount > 0
                          ? <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-black border border-red-200">{row.clientRemainingAmount} د.ك</span>
                          : <span className="text-slate-300 text-xs">✓</span>}
                      </td>
                      <td className="p-3">
                        {row.isPaid ? (
                          <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-full text-xs font-bold">مدفوع ✓</span>
                        ) : row.netDueHours > 0 ? (
                          <button onClick={() => { setPayModal(row); setPayForm({ amount: getRowAmount(row), notes: "", paymentDate: new Date().toISOString().split("T")[0], financialAccount: financialAccounts[0]?.name || "" }); }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-md whitespace-nowrap">
                            💸 سداد
                          </button>
                        ) : (
                          <span className="text-slate-300 text-xs">لا يوجد</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {sorted.length === 0 && (
                    <tr><td colSpan="11" className="p-12 text-slate-400 text-center">لا توجد ساعات منجزة في هذه الفترة.</td></tr>
                  )}
                </tbody>
                {Object.keys(teacherTotals).length > 0 && (
                  <tfoot className="bg-emerald-50 border-t-2 border-emerald-200">
                    {Object.entries(teacherTotals).map(([name, totals]) => (
                      <tr key={name} className="bg-emerald-50 border-t-2 border-emerald-300 text-emerald-900">
                        <td className="p-3 font-black text-right text-sm" colSpan="5">
                          <span className="text-emerald-700">إجمالي أ. {name}</span>
                        </td>
                        <td className="p-3 font-black text-blue-600">{totals.rows.reduce((s,r)=>s+Number(r.totalBooked||0),0)} ساعة</td>
                        <td className="p-3 font-black text-slate-600">{totals.rows.reduce((s,r)=>s+Number(r.completedAllTime||0),0)} ساعة</td>
                        <td></td><td></td><td></td>
                        <td className="p-3 font-black text-blue-700 text-xl">{totals.netDueHours} ساعة</td>
                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{hourlyRate} د.ك</td>
                        <td className="p-3 font-black text-emerald-700 whitespace-nowrap">{(totals.netDueHours * hourlyRate).toFixed(2)} د.ك</td>
                        <td></td>
                        <td className="p-3">
                          {totals.netDueHours > 0 && !totals.rows.every(r => r.isPaid) && (
                            <button
                              onClick={() => {
                                setPayAllModal({ teacherName: name, rows: totals.rows, totalHours: totals.netDueHours, totalAmount: (totals.netDueHours * hourlyRate).toFixed(2) });
                                setPayAllForm({ amount: (totals.netDueHours * hourlyRate).toFixed(2), notes: "" });
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-black shadow-md whitespace-nowrap">
                              💸 سداد الكل ({totals.netDueHours} ساعة)
                            </button>
                          )}
                          {totals.rows.every(r => r.isPaid) && (
                            <span className="bg-green-100 text-green-700 px-3 py-1.5 rounded-full text-xs font-bold">مدفوع ✓</span>
                          )}
                        </td>
                        <td></td>
                      </tr>
                    ))}
                    <tr className="bg-emerald-100 text-emerald-900 border-t border-emerald-200">
                      <td className="p-4 font-black text-right" colSpan="3">الإجمالي الكلي</td>
                      <td className="p-4 font-black text-lg">{totalCompleted}</td>
                      <td></td>
                      <td className="p-4 font-black text-blue-800 text-xl">{totalNetDue}</td>
                      <td className="p-4 font-bold text-amber-700">{hourlyRate} د.ك</td>
                      <td className="p-4 font-black text-emerald-800">{(totalNetDue * hourlyRate).toFixed(2)} د.ك</td>
                      <td colSpan="3"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )
      )}

      {activeTab === "history" && (
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
                <tr>
                  <th className="p-4">تاريخ الدفع</th>
                  <th className="p-4">المعلم/ة</th>
                  <th className="p-4">الهاتف</th>
                  <th className="p-4">الصف</th>
                  <th className="p-4">الفترة</th>
                  <th className="p-4 text-blue-700">الساعات</th>
                  <th className="p-4 text-emerald-700">المبلغ</th>
                  <th className="p-4">الحساب</th>
                  <th className="p-4 text-right">ملاحظات</th>
                  <th className="p-4">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {history.filter(h => !filterTeacher || h.teacherName === filterTeacher).map(h => (
                  <tr key={h._id} className="hover:bg-slate-50">
                    <td className="p-4 text-slate-500 whitespace-nowrap">{new Date(h.paymentDate || h.date || h.createdAt).toLocaleDateString("en-US")}</td>
                    <td className="p-4 font-bold text-slate-800 whitespace-nowrap">
                      {h.teacherName}
                      <a href={`https://wa.me/965${(h.clientPhone||"").replace(/[^0-9]/g,"")}`} target="_blank" rel="noopener noreferrer"
                        className="mr-2 bg-green-500 hover:bg-green-600 text-white px-2 py-0.5 rounded text-[10px] font-bold">💬</a>
                    </td>
                    <td className="p-4 font-bold text-slate-700 text-xs" dir="ltr">{h.clientPhone}</td>
                    <td className="p-4 text-xs text-slate-500">{h.grade || "—"}</td>
                    <td className="p-4 text-xs text-slate-500 whitespace-nowrap">
                      {h.periodFrom ? new Date(h.periodFrom).toLocaleDateString("en-US") : "—"}
                      {" → "}
                      {h.periodTo ? new Date(h.periodTo).toLocaleDateString("en-US") : "—"}
                    </td>
                    <td className="p-4 font-black text-blue-600 bg-blue-50/30">{h.dueHours} ساعة</td>
                    <td className="p-4 font-black text-emerald-600">{h.amount} د.ك</td>
                    <td className="p-4 text-xs text-slate-500">{h.financialAccount || "—"}</td>
                    <td className="p-4 text-right text-slate-500 text-xs italic">{h.notes || "—"}</td>
                    <td className="p-4">
                      <button onClick={() => handleDeleteHistory(h._id)}
                        className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all">
                        حذف 🗑
                      </button>
                    </td>
                  </tr>
                ))}
                {history.length === 0 && <tr><td colSpan="10" className="p-12 text-slate-400 text-center">لا يوجد سجل مدفوعات.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {payAllModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border-t-8 border-emerald-500">
            <div className="p-6">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-xl font-black text-slate-800">💸 سداد جميع مستحقات أ. {payAllModal.teacherName}</h3>
                <button onClick={() => setPayAllModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 font-bold">✕</button>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-4 max-h-48 overflow-y-auto space-y-1">
                {payAllModal.rows.filter(r => r.netDueHours > 0).map((r, i) => (
                  <div key={i} className="flex justify-between items-center py-1 border-b-2 border-slate-300 last:border-0">
                    <span className="font-bold text-slate-700 text-sm" dir="ltr">{r.clientPhone}</span>
                    <div className="flex items-center gap-3">
                      {r.clientRemainingAmount > 0 && (
                        <span className="bg-red-100 text-red-600 text-[10px] font-bold px-2 py-0.5 rounded-full">مديونية: {r.clientRemainingAmount} د.ك</span>
                      )}
                      <span className="font-black text-blue-600 text-sm">{r.netDueHours} ساعة</span>
                      <span className="text-emerald-700 font-black text-sm">{(r.netDueHours * hourlyRate).toFixed(0)} د.ك</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5 flex justify-between items-center">
                <div>
                  <p className="text-xs font-bold text-emerald-600">إجمالي الساعات</p>
                  <p className="text-2xl font-black text-emerald-700">{payAllModal.totalHours} ساعة</p>
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-amber-600">سعر الساعة</p>
                  <p className="text-xl font-black text-amber-700">{hourlyRate} د.ك</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-blue-600">الإجمالي المحسوب</p>
                  <p className="text-2xl font-black text-blue-700">{payAllModal.totalAmount} د.ك</p>
                </div>
              </div>
              <form onSubmit={handlePayAll} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">المبلغ الإجمالي (د.ك) <span className="text-amber-500">— قابل للتعديل</span></label>
                  <input type="number" required min="0.01" step="0.01" value={payAllForm.amount}
                    onChange={e => setPayAllForm({ ...payAllForm, amount: e.target.value })}
                    className={inputStyle + " !text-emerald-700 !font-black text-center text-xl"} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">تاريخ الدفع</label>
                    <input type="date" value={payAllForm.paymentDate || new Date().toISOString().split("T")[0]}
                      onChange={e => setPayAllForm({ ...payAllForm, paymentDate: e.target.value })}
                      className={inputStyle} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">الحساب المالي</label>
                    <select value={payAllForm.financialAccount || ""}
                      onChange={e => setPayAllForm({ ...payAllForm, financialAccount: e.target.value })}
                      className={inputStyle}>
                      <option value="">اختر الحساب...</option>
                      {financialAccounts.map(a => <option key={a._id||a.name} value={a.name}>{a.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">ملاحظات</label>
                  <textarea value={payAllForm.notes} onChange={e => setPayAllForm({ ...payAllForm, notes: e.target.value })}
                    rows="2" className={inputStyle + " resize-none"}></textarea>
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-lg text-lg">
                  ✓ تأكيد سداد جميع المستحقات
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {payModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-8 border-emerald-500">
            <div className="p-6">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-xl font-black text-slate-800">💸 سداد مستحقات المعلم/ة</h3>
                <button onClick={() => setPayModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 font-bold">✕</button>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5 space-y-2">
                <div className="flex justify-between"><span className="text-xs font-bold text-emerald-700">المعلم/ة</span><span className="font-black text-emerald-900">{payModal.teacherName}</span></div>
                <div className="flex justify-between"><span className="text-xs font-bold text-emerald-700">الطالب:</span><span className="font-bold" dir="ltr">{payModal.clientPhone}</span></div>
                <div className="flex justify-between"><span className="text-xs font-bold text-emerald-700">الفترة:</span><span className="font-bold text-xs">{dateFilter.from} → {dateFilter.to}</span></div>
                <div className="flex justify-between border-t border-emerald-200 pt-2">
                  <span className="text-xs font-bold text-blue-700">الساعات المستحقة:</span>
                  <span className="text-xl font-black text-blue-700">{payModal.netDueHours} ساعة</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-amber-700">سعر الساعة:</span>
                  <span className="font-bold text-amber-700">{getRowRate(payModal)} د.ك</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-emerald-700">الإجمالي المحسوب:</span>
                  <span className="font-black text-emerald-800">{(payModal.netDueHours * getRowRate(payModal)).toFixed(2)} د.ك</span>
                </div>
                {payModal.clientRemainingAmount > 0 && (
                  <div className="flex justify-between bg-red-50 rounded-lg px-2 py-1">
                    <span className="text-xs font-bold text-red-600">مديونية الطالب:</span>
                    <span className="font-black text-red-600">{payModal.clientRemainingAmount} د.ك</span>
                  </div>
                )}
              </div>
              {payModal.alreadyPaidHours > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-4 text-center">
                  <p className="text-xs font-bold text-yellow-700">⚠️ تم دفع {payModal.alreadyPaidHours} ساعة لنفس هذه الفترة مسبقاً</p>
                </div>
              )}
              <form onSubmit={handlePaySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">المبلغ المراد سداده (د.ك) <span className="text-amber-500">— قابل للتعديل</span></label>
                  <input type="number" required min="0.01" step="0.01" value={payForm.amount}
                    onChange={e => setPayForm({ ...payForm, amount: e.target.value })}
                    className={inputStyle + " !text-emerald-700 !font-black text-center text-xl"} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">ملاحظات</label>
                  <textarea value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })}
                    rows="2" className={inputStyle + " resize-none"}></textarea>
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3.5 rounded-xl shadow-lg text-lg">
                  تأكيد السداد ✓
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
