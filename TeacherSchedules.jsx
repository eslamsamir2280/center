import * as XLSX from "xlsx";
import { useState, useEffect } from "react";
import Select from "react-select";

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
      <span className="text-slate-600">{originalHours}</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600"> + {r.newHours} ({i+1})</span>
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
      <span className="text-slate-600">{originalAmount}</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600"> + {r.newAmount} ({i+1})</span>
      ))}
    </div>
  );
}

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#8b5cf6" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

export default function TeacherSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  // فلاتر البحث
  const [searchTeacher, setSearchTeacher] = useState("");
  const [searchPhone, setSearchPhone] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("teacherName");
  const [sortDir, setSortDir] = useState("asc");

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setPage(1);
  };

  useEffect(() => {
    fetch("/api/teacher-reports/schedules")
      .then((res) => res.json())
      .then((data) => {
        setSchedules(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const filteredSchedules = schedules.filter(
    (s) =>
      s.teacherName.toLowerCase().includes(searchTeacher.toLowerCase()) &&
      s.clientPhone.includes(searchPhone),
  );

  const sortedSchedules = [...filteredSchedules].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    const av = a[sortKey]; const bv = b[sortKey];
    if (typeof av === "number") return (av - bv) * dir;
    return String(av||"").localeCompare(String(bv||""), "ar") * dir;
  });

  // تجميع المستحق بالمعلم/ة
  const teacherDueTotals = {};
  filteredSchedules.forEach(row => {
    if (!teacherDueTotals[row.teacherName]) teacherDueTotals[row.teacherName] = 0;
    teacherDueTotals[row.teacherName] += Number(row.dueHours || 0);
  });

  const totalBooked = filteredSchedules.reduce(
    (sum, s) => sum + s.bookedHours,
    0,
  );
  const totalCompleted = filteredSchedules.reduce(
    (sum, s) => sum + s.completedHours,
    0,
  );
  const totalRemaining = filteredSchedules.reduce(
    (sum, s) => sum + s.remainingHours,
    0,
  );
  const totalDue = filteredSchedules.reduce((sum, s) => sum + s.dueHours, 0);

  const inputStyle =
    "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all";

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mb-4"></div>
        <div className="text-lg font-bold text-slate-600 text-center">
          جاري تحميل الجداول والمستحقات...
        </div>
      </div>
    );
  }


  const exportToExcel = () => {
    const rows = (sortedSchedules||[]).map(r => ({
      "المدرس": r.teacherName||"",
      "المنطقة": r.region||"",
      "الصف": r.grade||"",
      "هاتف الطالب": r.clientPhone||"",
      "محجوز": r.bookedHours||0,
      "تم": r.completedHours||0,
      "باقي": r.remainingHours||0,
      "مستحق": r.dueHours||0,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "جداول المدرسين");
    XLSX.writeFile(wb, "جداول_المدرسين.xlsx");
  };
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in p-2 sm:p-0">
      {/* الترويسة العلوية - متجاوبة */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-purple-500"></div>
        <div className="text-center md:text-right">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2"><span>👨‍🏫</span> جداول المدرسين</h2>
            <button onClick={exportToExcel} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            تتبع ساعات العمل المنجزة والمستحقات بدقة.
          </p>
        </div>
        <div className="bg-purple-50 border border-purple-100 px-8 py-3 rounded-2xl text-center shadow-sm w-full md:w-auto">
          <p className="text-[10px] font-bold text-purple-700 mb-1 uppercase">
            إجمالي المستحق حالياً
          </p>
          <p className="text-2xl font-black text-purple-700">
            {totalDue} <span className="text-sm font-normal">ساعة</span>
          </p>
        </div>
      </div>

      {/* شريط البحث - متجاوب */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">
            المعلم/ة
          </label>
          <input
            type="text"
            placeholder="اسم المعلم/ة..."
            value={searchTeacher}
            onChange={(e) => setSearchTeacher(e.target.value)}
            className={inputStyle}
          />
        </div>
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">
            هاتف العميل
          </label>
          <input
            type="text"
            placeholder="رقم الهاتف..."
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            className={inputStyle}
            dir="ltr"
          />
        </div>
        {(searchTeacher || searchPhone) && (
          <button
            onClick={() => { setSearchTeacher(""); setSearchPhone(""); setPage(1); }}
            className="bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 px-6 py-3 rounded-xl font-bold transition-all sm:self-end"
          >
            إلغاء ✖
          </button>
        )}
        <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}
          className={inputStyle + " sm:w-36 sm:self-end"}>
          {[10,25,50,100].map(n => <option key={n} value={n}>{n} / صفحة</option>)}
        </select>
      </div>

      {/* الجدول */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-4">المعلم/ة</th>
                <th className="p-4">العميل</th>
                <th className="p-4">تاريخ الاشتراك</th>
                <th className="p-4">المنطقة/الصف</th>
                <th className="p-4 text-blue-700">محجوز</th>
                <th className="p-4 text-green-700">تم</th>
                <th className="p-4 text-red-600">باقي للعميل</th>
                <th className="p-4 text-purple-700">مستحق للمدرس</th>
                <th className="p-4">تواريخ الحصص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {sortedSchedules.slice((page-1)*perPage, page*perPage).map((row, index) => (
                <tr key={index} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-bold text-slate-800">{row.teacherName}</td>
                  <td className="p-4 font-bold text-slate-700" dir="ltr">{row.clientPhone}</td>
                  <td className="p-3 text-xs whitespace-nowrap">
                    <div className="font-bold text-slate-600">{row.subscriptionDate ? new Date(row.subscriptionDate).toLocaleDateString("en-US") : "—"}</div>
                    {(row.renewalDates || []).map((d, i) => (
                      <div key={i} className="text-teal-600 font-bold mt-0.5">🔄 {new Date(d).toLocaleDateString("en-US")}</div>
                    ))}
                  </td>
                  <td className="p-4 text-slate-500 text-xs"><span className="block font-bold">{row.region}</span><span>{row.grade}</span></td>
                  <td className="p-4 font-black text-blue-600 bg-blue-50/30">
                    {row.bookedHours}
                    <HoursNote total={row.bookedHours} breakdown={row.renewalBreakdown} />
                  </td>
                  <td className="p-4 font-black text-green-600 bg-green-50/30">{row.completedHours}</td>
                  <td className={`p-4 font-black ${row.remainingHours > 0 ? "text-red-600 bg-red-50/30" : "text-slate-400"}`}>
                    {row.remainingHours > 0 ? row.remainingHours : "مكتمل"}
                  </td>
                  <td className="p-4 font-black text-purple-700 bg-purple-50/30 text-base">{row.dueHours}</td>
                  <td className="p-3 text-xs text-slate-500">
                    {(row.sessionDates || []).length > 0
                      ? <div className="space-y-0.5">
                          {row.sessionDates.map((sd, si) => (
                            <div key={si} className="whitespace-nowrap">
                              <span className="font-bold text-slate-600">{new Date(sd.date).toLocaleDateString("en-GB")}</span>
                              <span className="text-emerald-600 font-bold mr-1">({sd.hours}س)</span>
                            </div>
                          ))}
                        </div>
                      : <span className="text-slate-300">—</span>}
                  </td>
                </tr>
              ))}
              {filteredSchedules.length === 0 && (
                <tr><td colSpan="8" className="p-12 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-20">📋</div>لا توجد بيانات مطابقة.</td></tr>
              )}
            </tbody>
            {/* إجماليات المدرسين */}
            {Object.keys(teacherDueTotals).length > 0 && (
              <tfoot className="bg-purple-50 border-t-2 border-purple-200">
                {Object.entries(teacherDueTotals).map(([name, due]) => (
                  <tr key={name} className="text-purple-800">
                    <td className="p-3 font-black text-xs text-right" colSpan="6">إجمالي مستحق أ. {name}</td>
                    <td className="p-3 font-black text-purple-700 text-lg">{due}</td>
                    <td></td>
                  </tr>
                ))}
                <tr className="bg-purple-100 border-t border-purple-200">
                  <td colSpan="6" className="p-4 font-black text-purple-900 text-right">الإجمالي الكلي المستحق</td>
                  <td className="p-4 font-black text-purple-800 text-2xl">{totalDue}</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {Math.ceil(filteredSchedules.length / perPage) > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">عرض <span className="font-bold">{Math.min((page-1)*perPage+1, filteredSchedules.length)}</span> - <span className="font-bold">{Math.min(page*perPage, filteredSchedules.length)}</span> من <span className="font-bold">{filteredSchedules.length}</span></p>
            <div className="flex gap-1">
              <button onClick={() => setPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">«</button>
              <button onClick={() => setPage(p=>p-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">‹</button>
              <button onClick={() => setPage(p=>p+1)} disabled={page===Math.ceil(filteredSchedules.length/perPage)} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">›</button>
              <button onClick={() => setPage(Math.ceil(filteredSchedules.length/perPage))} disabled={page===Math.ceil(filteredSchedules.length/perPage)} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">»</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
