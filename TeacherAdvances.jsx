import { useState, useEffect } from "react";
import Select from "react-select";
import * as XLSX from "xlsx";

const rsStyles = (accent = "#6366f1") => ({
  control: (base, state) => ({
    ...base, direction: "rtl", borderRadius: 12,
    border: `1.5px solid ${state.isFocused ? accent : "#e2e8f0"}`,
    boxShadow: state.isFocused ? `0 0 0 3px ${accent}22` : "none",
    background: "#f8fafc", minHeight: 44, fontSize: 14, fontFamily: "inherit",
    "&:hover": { borderColor: state.isFocused ? accent : "#cbd5e1" },
  }),
  menu: (base) => ({ ...base, borderRadius: 14, border: "1.5px solid #e2e8f0", boxShadow: "0 20px 50px -10px rgba(15,23,42,0.18)", overflow: "hidden", zIndex: 99999, direction: "rtl" }),
  menuPortal: (base) => ({ ...base, zIndex: 99999 }),
  option: (base, state) => ({ ...base, direction: "rtl", fontSize: 13, fontWeight: state.isSelected ? 700 : 500, background: state.isSelected ? "#eef2ff" : state.isFocused ? "#f8fafc" : "transparent", color: state.isSelected ? "#4338ca" : "#334155", cursor: "pointer", padding: "10px 14px" }),
  singleValue: (base) => ({ ...base, color: "#1e293b", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#94a3b8" }),
  input: (base) => ({ ...base, direction: "rtl" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({ ...base, color: "#94a3b8", transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none", padding: "0 8px" }),
});

function RS({ options, value, onChange, placeholder = "اختر...", isClearable = false, accent = "#6366f1" }) {
  const selected = options.find(o => o.value === value) || null;
  return (
    <Select options={options} value={selected}
      onChange={opt => onChange(opt ? opt.value : "")}
      placeholder={placeholder} isClearable={isClearable} isSearchable isRtl
      menuPortalTarget={typeof document !== "undefined" ? document.body : null}
      menuPosition="fixed" styles={rsStyles(accent)}
      noOptionsMessage={() => "لا توجد نتائج"} />
  );
}

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#f59e0b" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

const emptyForm = { teacherName: "", teacherPhone: "", date: new Date().toISOString().split("T")[0], amount: "", financialAccount: "", notes: "" };
const emptyPayForm = { paidAmount: "", paidDate: new Date().toISOString().split("T")[0], paymentMethod: "", paidNotes: "" };

export default function TeacherAdvances() {
  const [advances, setAdvances] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [financialAccounts, setFinancialAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState(emptyPayForm);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState(""); // "" | "paid" | "unpaid"
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-amber-400 outline-none transition-all";

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/teacher-advances").then(r => r.json()),
      fetch("/api/settings/teachers").then(r => r.json()),
      fetch("/api/settings/financial-accounts").then(r => r.json()),
    ]).then(([adv, tch, acc]) => {
      setAdvances(Array.isArray(adv) ? adv : []);
      setTeachers(Array.isArray(tch) ? tch : []);
      setFinancialAccounts(Array.isArray(acc) ? acc : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const handleTeacherChange = (name) => {
    const t = teachers.find(t => t.name === name);
    setForm(f => ({ ...f, teacherName: name, teacherPhone: t?.phone || "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.teacherName || !form.amount) { alert("المعلم/ة والمبلغ مطلوبان"); return; }
    try {
      const url = editId ? `/api/teacher-advances/${editId}` : "/api/teacher-advances";
      const method = editId ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (res.ok) {
        alert(editId ? "✅ تم التعديل" : "✅ تم تسجيل السلفة");
        setForm(emptyForm); setEditId(null); setShowForm(false);
        fetchAll();
      } else { const d = await res.json(); alert(d.error || "خطأ"); }
    } catch { alert("خطأ في الاتصال"); }
  };

  const handleEdit = (adv) => {
    setForm({
      teacherName: adv.teacherName,
      teacherPhone: adv.teacherPhone || "",
      date: adv.date ? new Date(adv.date).toISOString().split("T")[0] : "",
      amount: adv.amount,
      notes: adv.notes || "",
    });
    setEditId(adv._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("حذف هذه السلفة؟")) return;
    try {
      const res = await fetch(`/api/teacher-advances/${id}`, { method: "DELETE" });
      if (res.ok) fetchAll(); else alert("خطأ في الحذف");
    } catch { alert("خطأ"); }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payForm.paidAmount) { alert("أدخل المبلغ"); return; }
    try {
      const res = await fetch(`/api/teacher-advances/${payModal._id}/pay`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payForm),
      });
      if (res.ok) { alert("✅ تم تسجيل السداد"); setPayModal(null); setPayForm(emptyPayForm); fetchAll(); }
      else { const d = await res.json(); alert(d.error || "خطأ"); }
    } catch { alert("خطأ"); }
  };

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
  };

  const exportToExcel = () => {
    const rows = sorted.map(a => ({
      "المعلم/ة": a.teacherName,
      "الهاتف": a.teacherPhone || "",
      "تاريخ السلفة": new Date(a.date).toLocaleDateString("en-US"),
      "المبلغ (د.ك)": a.amount,
      "الحساب المالي": a.financialAccount || "",
      "ملاحظات": a.notes || "",
      "الحالة": a.isPaid ? "مسدد" : "مستحق",
      "تاريخ السداد": a.paidDate ? new Date(a.paidDate).toLocaleDateString("en-US") : "",
      "طريقة السداد": a.paymentMethod || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "السلف");
    XLSX.writeFile(wb, "سلف_المدرسين.xlsx");
  };

  // Filter & Sort
  let filtered = advances.filter(a => {
    const matchSearch = !search || a.teacherName?.includes(search) || a.teacherPhone?.includes(search) || a.notes?.includes(search);
    const matchStatus = !filterStatus || (filterStatus === "paid" ? a.isPaid : !a.isPaid);
    return matchSearch && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "date":   return (new Date(a.date) - new Date(b.date)) * dir;
      case "amount": return (Number(a.amount) - Number(b.amount)) * dir;
      case "teacher": return (a.teacherName||"").localeCompare(b.teacherName||"", "ar") * dir;
      case "status": return (Number(a.isPaid) - Number(b.isPaid)) * dir;
      default: return 0;
    }
  });

  const totalAmount = filtered.reduce((s, a) => s + Number(a.amount || 0), 0);
  const totalPaid = filtered.filter(a => a.isPaid).reduce((s, a) => s + Number(a.amount || 0), 0);
  const totalUnpaid = totalAmount - totalPaid;

  if (loading) return <div className="flex justify-center py-20"><div className="w-12 h-12 border-4 border-amber-200 border-t-amber-600 rounded-full animate-spin"></div></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-5 p-2 sm:p-0" dir="rtl">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-amber-500"></div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">💵 سلف المدرسين</h2>
            <p className="text-slate-500 text-sm mt-1">تسجيل ومتابعة السلف المأخوذة من الرواتب</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="bg-amber-50 border border-amber-100 px-4 py-3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-amber-600">إجمالي السلف</p>
              <p className="text-xl font-black text-amber-700">{totalAmount.toLocaleString("en-US")} د.ك</p>
            </div>
            <div className="bg-red-50 border border-red-100 px-4 py-3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-red-600">مستحق</p>
              <p className="text-xl font-black text-red-700">{totalUnpaid.toLocaleString("en-US")} د.ك</p>
            </div>
            <div className="bg-green-50 border border-green-100 px-4 py-3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-green-600">مسدد</p>
              <p className="text-xl font-black text-green-700">{totalPaid.toLocaleString("en-US")} د.ك</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div
          className="p-4 bg-amber-50 border-b flex justify-between items-center cursor-pointer"
          onClick={() => { setShowForm(v => !v); if (editId) { setEditId(null); setForm(emptyForm); } }}>
          <h3 className="font-black text-amber-800 flex items-center gap-2">
            {showForm ? "▲" : "▼"} {editId ? "✏️ تعديل السلفة" : "➕ تسجيل سلفة جديدة"}
          </h3>
          {showForm && <span className="text-slate-400 text-sm">اضغط للإغلاق</span>}
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* اسم المعلم */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">اسم المعلم/ة *</label>
                <RS
                  options={teachers.map(t => ({ value: t.name, label: t.name }))}
                  value={form.teacherName}
                  onChange={handleTeacherChange}
                  placeholder="اختر المعلم/ة..."
                  accent="#f59e0b"
                />
              </div>
              {/* الهاتف تلقائي */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">رقم الهاتف (تلقائي)</label>
                <input type="text" readOnly value={form.teacherPhone}
                  className="w-full bg-slate-100 border border-slate-200 text-slate-500 rounded-xl p-2.5 text-sm"
                  dir="ltr" placeholder="يتعبأ تلقائياً" />
              </div>
              {/* التاريخ */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">تاريخ السلفة *</label>
                <input type="date" required value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className={inputStyle} />
              </div>
              {/* المبلغ */}
              <div>
                <label className="block text-xs font-bold text-amber-600 mb-1.5">المبلغ (د.ك) *</label>
                <input type="number" required min="0.01" step="any" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className={inputStyle + " !border-amber-300 !bg-amber-50 !text-amber-800 font-black text-center"} />
              </div>
              {/* الحساب */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">الحساب المالي</label>
                <RS
                  options={financialAccounts.map(a => ({ value: a.name, label: a.name }))}
                  value={form.financialAccount}
                  onChange={v => setForm(f => ({ ...f, financialAccount: v }))}
                  placeholder="اختر الحساب..."
                  accent="#f59e0b"
                />
              </div>
              {/* ملاحظات */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 mb-1.5">ملاحظات</label>
                <input type="text" value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className={inputStyle} placeholder="أي ملاحظات إضافية..." />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit"
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-black py-3.5 rounded-xl shadow-md transition-all">
                {editId ? "حفظ التعديل ✓" : "تسجيل السلفة 💵"}
              </button>
              {editId && (
                <button type="button" onClick={() => { setEditId(null); setForm(emptyForm); setShowForm(false); }}
                  className="bg-slate-100 text-slate-600 font-bold py-3.5 px-6 rounded-xl">
                  إلغاء
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-wrap gap-3 items-center">
        <input type="text" placeholder="🔍 بحث باسم المعلم/ة أو الهاتف..."
          value={search} onChange={e => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-400" />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          <option value="">الكل</option>
          <option value="unpaid">🔴 مستحق</option>
          <option value="paid">✅ مسدد</option>
        </select>
        {(search || filterStatus) && (
          <button onClick={() => { setSearch(""); setFilterStatus(""); }}
            className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200">مسح ✕</button>
        )}
        <button onClick={exportToExcel}
          className="bg-green-50 text-green-700 font-bold py-2.5 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">
          Excel 📊
        </button>
        <span className="text-xs text-slate-400 mr-auto">{filtered.length} سلفة</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-center">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-4">#</th>
                <SortTh col="teacher" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>اسم المعلم/ة</SortTh>
                <th className="p-4">الهاتف</th>
                <SortTh col="date" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تاريخ السلفة</SortTh>
                <SortTh col="amount" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-amber-600">المبلغ</SortTh>
                <th className="p-4">الحساب</th>
                <th className="p-4 text-right">ملاحظات</th>
                <SortTh col="status" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الحالة</SortTh>
                <th className="p-4">السداد</th>
                <th className="p-4 min-w-[180px]">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sorted.map((adv, idx) => (
                <tr key={adv._id} className={`hover:bg-slate-50 transition-colors ${adv.isPaid ? "opacity-60" : ""}`}>
                  <td className="p-4 text-slate-400 font-bold">{idx + 1}</td>
                  <td className="p-4 font-black text-slate-800 whitespace-nowrap">أ. {adv.teacherName}</td>
                  <td className="p-4 font-bold text-slate-600 text-xs" dir="ltr">{adv.teacherPhone || "—"}</td>
                  <td className="p-4 text-slate-500 whitespace-nowrap">{new Date(adv.date).toLocaleDateString("en-US")}</td>
                  <td className="p-4 font-black text-amber-600 text-base bg-amber-50/30">
                    {Number(adv.amount).toLocaleString("en-US")} <span className="text-xs font-normal">د.ك</span>
                  </td>
                  <td className="p-4 text-xs text-slate-500">{adv.financialAccount ? <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full font-bold">{adv.financialAccount}</span> : "—"}</td>
                  <td className="p-4 text-right text-slate-500 text-xs max-w-[200px]">
                    <p className="truncate">{adv.notes || "—"}</p>
                  </td>
                  <td className="p-4">
                    {adv.isPaid
                      ? <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[11px] font-bold">مسدد ✓</span>
                      : <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-[11px] font-bold">مستحق</span>}
                  </td>
                  <td className="p-4 text-xs text-slate-500">
                    {adv.isPaid ? (
                      <div>
                        <p className="font-bold text-green-600">{Number(adv.paidAmount).toLocaleString("en-US")} د.ك</p>
                        <p>{adv.paidDate ? new Date(adv.paidDate).toLocaleDateString("en-US") : ""}</p>
                        <p className="text-[10px]">{adv.paymentMethod}</p>
                      </div>
                    ) : "—"}
                  </td>
                  <td className="p-4">
                    <div className="flex gap-1.5 justify-center flex-wrap">
                      {!adv.isPaid && (
                        <button
                          onClick={() => { setPayModal(adv); setPayForm({ ...emptyPayForm, paidAmount: adv.amount }); }}
                          className="bg-green-50 text-green-700 hover:bg-green-600 hover:text-white px-3 py-1.5 rounded-lg text-[11px] font-bold border border-green-200 transition-all">
                          سداد 💰
                        </button>
                      )}
                      <button onClick={() => handleEdit(adv)}
                        className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg text-[11px] font-bold border border-blue-200 transition-all">
                        تعديل ✏️
                      </button>
                      <button onClick={() => handleDelete(adv._id)}
                        className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-[11px] font-bold border border-red-200 transition-all">
                        حذف 🗑
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr><td colSpan="9" className="p-12 text-slate-400 text-center">
                  <div className="text-4xl mb-3">💵</div>
                  <p>لا توجد سلف مسجلة.</p>
                </td></tr>
              )}
            </tbody>
            {sorted.length > 0 && (
              <tfoot className="bg-amber-50 border-t-2 border-amber-200">
                <tr>
                  <td colSpan="4" className="p-4 font-black text-right text-amber-800">الإجماليات</td>
                  <td className="p-4 font-black text-amber-700">{totalAmount.toLocaleString("en-US")} د.ك</td>
                  <td></td>
                  <td colSpan="3" className="p-4 text-sm">
                    <span className="text-red-600 font-bold ml-4">مستحق: {totalUnpaid.toLocaleString("en-US")} د.ك</span>
                    <span className="text-green-600 font-bold">مسدد: {totalPaid.toLocaleString("en-US")} د.ك</span>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Pay Modal */}
      {payModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-8 border-green-500">
            <div className="p-5 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-800">💰 سداد السلفة</h3>
              <button onClick={() => setPayModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 font-bold">✕</button>
            </div>
            <div className="p-6">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5 space-y-1">
                <div className="flex justify-between"><span className="text-xs font-bold text-amber-700">المعلم/ة:</span><span className="font-black text-amber-900">أ. {payModal.teacherName}</span></div>
                <div className="flex justify-between"><span className="text-xs font-bold text-amber-700">تاريخ السلفة:</span><span className="font-bold text-sm">{new Date(payModal.date).toLocaleDateString("en-US")}</span></div>
                <div className="flex justify-between border-t border-amber-200 pt-2 mt-1">
                  <span className="text-xs font-bold text-red-600">المبلغ المطلوب:</span>
                  <span className="text-xl font-black text-red-700">{Number(payModal.amount).toLocaleString("en-US")} د.ك</span>
                </div>
              </div>
              <form onSubmit={handlePaySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">المبلغ المسدد (د.ك) *</label>
                  <input type="number" required min="0.01" step="any" value={payForm.paidAmount}
                    onChange={e => setPayForm(f => ({ ...f, paidAmount: e.target.value }))}
                    className="w-full bg-green-50 border border-green-300 text-green-700 font-black text-xl rounded-xl p-3 text-center outline-none focus:ring-2 focus:ring-green-400" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">تاريخ السداد *</label>
                  <input type="date" required value={payForm.paidDate}
                    onChange={e => setPayForm(f => ({ ...f, paidDate: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-400" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">طريقة السداد</label>
                  <RS
                    options={financialAccounts.map(a => ({ value: a.name, label: a.name }))}
                    value={payForm.paymentMethod}
                    onChange={v => setPayForm(f => ({ ...f, paymentMethod: v }))}
                    placeholder="اختر الحساب..."
                    accent="#10b981"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">ملاحظات</label>
                  <input type="text" value={payForm.paidNotes}
                    onChange={e => setPayForm(f => ({ ...f, paidNotes: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none" />
                </div>
                <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white font-black py-4 rounded-2xl shadow-lg">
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
