import * as XLSX from "xlsx";
import { useState, useEffect } from "react";
import Select from "react-select";

const rsStyles = (accent = "#f59e0b") => ({
  control: (base, state) => ({ ...base, direction: "rtl", borderRadius: 12, border: `1.5px solid ${state.isFocused ? accent : "#e2e8f0"}`, boxShadow: state.isFocused ? `0 0 0 3px ${accent}22` : "none", background: "#f8fafc", minHeight: 40, fontSize: 13, fontFamily: "inherit", "&:hover": { borderColor: accent } }),
  menu: (base) => ({ ...base, borderRadius: 12, border: "1.5px solid #e2e8f0", zIndex: 99999, direction: "rtl", fontFamily: "inherit" }),
  menuPortal: (base) => ({ ...base, zIndex: 99999 }),
  option: (base, state) => ({ ...base, direction: "rtl", fontSize: 12, fontWeight: state.isSelected ? 700 : 500, background: state.isSelected ? "#fef3c7" : state.isFocused ? "#f8fafc" : "transparent", color: state.isSelected ? "#92400e" : "#334155", cursor: "pointer" }),
  singleValue: (base) => ({ ...base, color: "#1e293b", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#94a3b8", fontWeight: 400 }),
  input: (base) => ({ ...base, direction: "rtl" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({ ...base, color: "#94a3b8", transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none", padding: "0 6px" }),
  clearIndicator: (base) => ({ ...base, color: "#94a3b8", cursor: "pointer", padding: "0 4px" }),
});

function RS({ options, value, onChange, placeholder = "اختر...", isClearable = false, accent = "#f59e0b" }) {
  const selected = options.find(o => o.value === value) || null;
  return <Select options={options} value={selected} onChange={opt => onChange(opt ? opt.value : "")} placeholder={placeholder} isClearable={isClearable} isSearchable isRtl menuPortalTarget={typeof document !== "undefined" ? document.body : null} menuPosition="fixed" styles={rsStyles(accent)} noOptionsMessage={() => "لا توجد نتائج"} />;
}

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-3 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">{children}<span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#f59e0b" : "#64748b" }}>{active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}</span></span>
    </th>
  );
}

function Pagination({ total, page, perPage, onPage }) {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-slate-100">
      <p className="text-xs text-slate-500">عرض <span className="font-bold">{Math.min((page-1)*perPage+1,total)}</span> - <span className="font-bold">{Math.min(page*perPage,total)}</span> من <span className="font-bold">{total}</span></p>
      <div className="flex gap-1">
        <button onClick={() => onPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">«</button>
        <button onClick={() => onPage(page-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">‹</button>
        {Array.from({length:Math.min(5,totalPages)},(_,i)=>{let p=page<=3?i+1:page>=totalPages-2?totalPages-4+i:page-2+i;if(p<1||p>totalPages)return null;return<button key={p} onClick={()=>onPage(p)} className={`px-3 py-1 text-xs rounded-lg border ${p===page?"bg-amber-500 text-white border-amber-500":"border-slate-200 hover:bg-slate-50"}`}>{p}</button>;})}
        <button onClick={() => onPage(page+1)} disabled={page===totalPages} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">›</button>
        <button onClick={() => onPage(totalPages)} disabled={page===totalPages} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">»</button>
      </div>
    </div>
  );
}

const ITEMS_OPTIONS = [10, 25, 50, 100];

export default function RenewalsLog({ phoneFilter = "", onClear }) {
  const [renewals, setRenewals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(phoneFilter || "");
  const [filterTeacher, setFilterTeacher] = useState("");
  const [filterMethod, setFilterMethod] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  
  // حالة الاختيار المتعدد
  const [selectedIds, setSelectedIds] = useState([]);

  const fetchRenewals = () => {
    fetch("/api/renewals").then(r => r.json()).then(data => { setRenewals(Array.isArray(data) ? data : []); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchRenewals(); }, []);

  const handleDelete = async (r) => {
    if (!window.confirm(`حذف تجديد ${r.newHours} ساعة لـ ${r.teacherName}؟\nسيتم عكس تأثيره على الاشتراك.`)) return;
    try {
      const res = await fetch(`/api/renewals/${r._id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) { alert("✅ تم الحذف وعكس التأثير"); fetchRenewals(); }
      else alert(data.message || "خطأ");
    } catch { alert("خطأ في الاتصال"); }
  };

  // دالة الحذف الجماعي
  const handleBulkDelete = async () => {
    if (!window.confirm(`⚠️ سيتم حذف ${selectedIds.length} عملية تجديد وعكس تأثيرهم على الاشتراكات. متأكد؟`)) return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/renewals/${id}`, { method: "DELETE" });
      }
      setSelectedIds([]);
      fetchRenewals();
      alert("✅ تم الحذف الجماعي بنجاح");
    } catch {
      alert("حدث خطأ أثناء الحذف الجماعي");
      setLoading(false);
    }
  };

  const openEdit = (r) => {
    setEditForm({
      newHours: r.newHours,
      newAmount: r.newAmount,
      paidNow: r.paidNow,
      paymentMethod: r.paymentMethod || "",
      date: r.date ? new Date(r.date).toISOString().split("T")[0] : "",
      statement: r.statement || "",
      remainingDueDate: r.remainingDueDate ? new Date(r.remainingDueDate).toISOString().split("T")[0] : "",
    });
    setEditModal(r);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await fetch(`/api/renewals/${editModal._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (res.ok) { alert("✅ تم التعديل بنجاح"); setEditModal(null); fetchRenewals(); }
      else alert(data.message || "خطأ");
    } catch { alert("خطأ في الاتصال"); }
    setEditLoading(false);
  };

  const handleSort = (col) => { if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortKey(col); setSortDir("asc"); } setPage(1); };

  const teachers = [...new Set(renewals.map(r => r.teacherName).filter(Boolean))];
  const methods  = [...new Set(renewals.map(r => r.paymentMethod).filter(Boolean))];

  const filtered = renewals.filter(r => {
    const matchSearch = !search || r.phone?.includes(search) || r.teacherName?.includes(search) || r.subject?.includes(search) || r.region?.includes(search);
    const matchTeacher = !filterTeacher || r.teacherName === filterTeacher;
    const matchMethod  = !filterMethod  || r.paymentMethod === filterMethod;
    const rDate = new Date(r.date);
    const matchFrom = !filterDateFrom || rDate >= new Date(filterDateFrom);
    const matchTo   = !filterDateTo   || rDate <= new Date(filterDateTo + "T23:59:59");
    return matchSearch && matchTeacher && matchMethod && matchFrom && matchTo;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "date":       return (new Date(a.date) - new Date(b.date)) * dir;
      case "phone":      return (a.phone||"").localeCompare(b.phone||"") * dir;
      case "teacher":    return (a.teacherName||"").localeCompare(b.teacherName||"","ar") * dir;
      case "subject":    return (a.subject||"").localeCompare(b.subject||"","ar") * dir;
      case "newHours":   return (a.newHours - b.newHours) * dir;
      case "newAmount":  return (a.newAmount - b.newAmount) * dir;
      case "paidNow":    return (a.paidNow - b.paidNow) * dir;
      case "remaining":  return (a.remaining - b.remaining) * dir;
      default: return 0;
    }
  });

  const paginated = sorted.slice((page-1)*perPage, page*perPage);
  const totalNewAmount = filtered.reduce((s,r) => s+(r.newAmount||0), 0);
  const totalPaid      = filtered.reduce((s,r) => s+(r.paidNow||0), 0);
  const totalRemaining = filtered.reduce((s,r) => s+(r.remaining||0), 0);
  const totalHours     = filtered.reduce((s,r) => s+(r.newHours||0), 0);

  // دوال الاختيار
  const toggleSelectAll = () => {
    if (selectedIds.length === paginated.length) setSelectedIds([]);
    else setSelectedIds(paginated.map(r => r._id));
  };

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const exportToExcel = () => {
    const rows = filtered.map(r => ({
      "تاريخ التجديد": new Date(r.date).toLocaleDateString("en-US"),
      "رقم الهاتف": r.phone||"", "المنطقة": r.region||"", "الصف": r.grade||"",
      "المعلم/ة": r.teacherName||"", "المادة": r.subject||"",
      "الساعات المضافة": r.newHours||0, "مبلغ التجديد": r.newAmount||0,
      "المدفوع": r.paidNow||0, "المتبقي": r.remaining||0,
      "طريقة الدفع": r.paymentMethod||"", "البيان": r.statement||"",
      "إجمالي الساعات بعد التجديد": r.totalHoursAfter||"",
      "إجمالي المبلغ بعد التجديد": r.totalAmountAfter||"",
      "المتبقي بعد التجديد": r.remainingAfter||"",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "سجل التجديدات");
    XLSX.writeFile(wb, "سجل_التجديدات.xlsx");
  };

  const inputStyle = "bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all";
  const hasFilters = search || filterTeacher || filterMethod || filterDateFrom || filterDateTo;

  if (loading) return <div className="flex justify-center py-20"><div className="w-12 h-12 border-4 border-amber-200 border-t-amber-500 rounded-full animate-spin"></div></div>;

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-2 sm:p-0" dir="rtl">

      {/* Header */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-amber-500"></div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">🔄 سجل التجديدات</h2>
            <p className="text-slate-500 text-sm mt-0.5">{filtered.length} تجديد • {renewals.length} إجمالي</p>
          </div>
          <div className="flex gap-2">
            {phoneFilter && onClear && (
              <button onClick={() => { setSearch(""); onClear(); }}
                className="bg-amber-100 text-amber-800 font-bold py-2.5 px-4 rounded-xl border border-amber-200 text-sm">
                📱 {phoneFilter} ✕
              </button>
            )}
            <button onClick={exportToExcel} className="bg-green-50 text-green-700 font-bold py-2.5 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
          </div>
        </div>
      </div>

      {/* إجماليات */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "الساعات المضافة", val: totalHours + " ساعة", color: "amber" },
          { label: "إجمالي مبالغ التجديد", val: totalNewAmount.toLocaleString("en-US") + " د.ك", color: "blue" },
          { label: "إجمالي المدفوع", val: totalPaid.toLocaleString("en-US") + " د.ك", color: "emerald" },
          { label: "إجمالي المتبقي", val: totalRemaining.toLocaleString("en-US") + " د.ك", color: "red" },
        ].map(({ label, val, color }) => (
          <div key={label} className={`bg-white border border-${color}-100 rounded-2xl p-4 text-center shadow-sm`}>
            <p className={`text-[10px] font-bold text-${color}-600 mb-1`}>{label}</p>
            <p className={`text-xl font-black text-${color}-700`}>{val}</p>
          </div>
        ))}
      </div>

      {/* فلاتر */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <input type="text" placeholder="🔍 بحث بالهاتف أو المعلم/ة أو المادة..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} className={inputStyle + " w-full"} />
          </div>
          <RS options={[{value:"",label:"كل المعلمين"},...teachers.map(t=>({value:t,label:t}))]} value={filterTeacher} onChange={v=>{setFilterTeacher(v);setPage(1);}} placeholder="المعلم/ة" isClearable />
          <RS options={[{value:"",label:"كل الحسابات"},...methods.map(m=>({value:m,label:m}))]} value={filterMethod} onChange={v=>{setFilterMethod(v);setPage(1);}} placeholder="طريقة الدفع" isClearable />
          <input type="date" value={filterDateFrom} onChange={e=>{setFilterDateFrom(e.target.value);setPage(1);}} className={inputStyle + " w-full"} title="من تاريخ" />
          <input type="date" value={filterDateTo} onChange={e=>{setFilterDateTo(e.target.value);setPage(1);}} className={inputStyle + " w-full"} title="إلى تاريخ" />
        </div>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            {hasFilters && <button onClick={()=>{setSearch("");setFilterTeacher("");setFilterMethod("");setFilterDateFrom("");setFilterDateTo("");setPage(1);}} className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-xl text-xs font-bold hover:bg-slate-200">مسح الفلاتر ✕</button>}
            
            {/* زر الحذف الجماعي */}
            {selectedIds.length > 0 && (
               <button onClick={handleBulkDelete} className="bg-red-100 text-red-700 px-4 py-1.5 rounded-xl text-xs font-black hover:bg-red-600 hover:text-white transition-colors">
                 حذف المحددين ({selectedIds.length}) 🗑
               </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">{filtered.length} نتيجة</span>
            <select value={perPage} onChange={e=>{setPerPage(Number(e.target.value));setPage(1);}} className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs outline-none">
              {ITEMS_OPTIONS.map(n => <option key={n} value={n}>{n} / صفحة</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-amber-200">
              <tr>
                <th className="p-3 w-10">
                   <input type="checkbox" className="w-4 h-4 accent-amber-600 cursor-pointer"
                     checked={paginated.length > 0 && selectedIds.length === paginated.length}
                     onChange={toggleSelectAll}
                   />
                </th>
                <SortTh col="date"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تاريخ التجديد</SortTh>
                <SortTh col="phone"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>رقم الهاتف</SortTh>
                <th className="p-3">المنطقة</th>
                <th className="p-3">الصف</th>
                <SortTh col="teacher"   sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المعلم/ة</SortTh>
                <SortTh col="subject"   sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المادة</SortTh>
                <SortTh col="newHours"  sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-amber-600">ساعات مضافة</SortTh>
                <SortTh col="newAmount" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-blue-600">مبلغ التجديد</SortTh>
                <SortTh col="paidNow"   sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-emerald-600">المدفوع</SortTh>
                <SortTh col="remaining" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-red-600">المتبقي</SortTh>
                <th className="p-3">طريقة الدفع</th>
                <th className="p-3 text-right">البيان</th>
                <th className="p-3 text-slate-400 text-xs">بعد التجديد</th>
                <th className="p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map(r => (
                <tr key={r._id} className="hover:bg-amber-50/40 transition-colors">
                  <td className="p-3">
                     <input type="checkbox" className="w-4 h-4 accent-amber-600 cursor-pointer"
                       checked={selectedIds.includes(r._id)}
                       onChange={() => toggleSelect(r._id)}
                     />
                  </td>
                  <td className="p-3 text-slate-500 whitespace-nowrap font-bold">{new Date(r.date).toLocaleDateString("en-US")}</td>
                  <td className="p-3 font-bold text-slate-800 whitespace-nowrap" dir="ltr">{r.phone}</td>
                  <td className="p-3 text-xs text-slate-500">{r.region||"—"}</td>
                  <td className="p-3 text-xs text-slate-500 whitespace-nowrap">{r.grade||"—"}</td>
                  <td className="p-3 font-bold text-slate-700 whitespace-nowrap">{r.teacherName}</td>
                  <td className="p-3"><span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-lg text-xs font-bold">{r.subject}</span></td>
                  <td className="p-3 font-black text-amber-600">+{r.newHours} ساعة</td>
                  <td className="p-3 font-black text-blue-600">{r.newAmount?.toLocaleString("en-US")} د.ك</td>
                  <td className="p-3 font-black text-emerald-600">{r.paidNow?.toLocaleString("en-US")} د.ك</td>
                  <td className="p-3">{r.remaining > 0 ? <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-black">{r.remaining?.toLocaleString("en-US")} د.ك</span> : <span className="text-slate-300 text-xs">خالص ✓</span>}</td>
                  <td className="p-3">{r.paymentMethod ? <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg text-xs font-bold">{r.paymentMethod}</span> : <span className="text-slate-300 text-xs">—</span>}</td>
                  <td className="p-3 text-right text-xs text-slate-500 max-w-[150px] truncate">{r.statement||"—"}</td>
                  <td className="p-3">
                    <div className="text-[10px] text-slate-400 space-y-0.5 whitespace-nowrap">
                      <div>{r.totalHoursAfter} ساعة إجمالي</div>
                      <div className="text-emerald-600 font-bold">{r.paidAmountAfter?.toLocaleString("en-US")} مدفوع</div>
                      {r.remainingAfter > 0 && <div className="text-red-500 font-bold">{r.remainingAfter?.toLocaleString("en-US")} متبقي</div>}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1 justify-center">
                      <button onClick={() => openEdit(r)}
                        className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-2.5 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all">
                        تعديل ✏️
                      </button>
                      <button onClick={() => handleDelete(r)}
                        className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all">
                        حذف 🗑
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr><td colSpan="14" className="p-16 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-20">🔄</div>لا توجد تجديدات بعد.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination total={filtered.length} page={page} perPage={perPage} onPage={setPage} />
      </div>

      {/* Modal التعديل */}
      {editModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b flex justify-between items-center bg-teal-50">
              <h3 className="font-black text-teal-800">✏️ تعديل التجديد — {editModal.teacherName}</h3>
              <button onClick={() => setEditModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow text-slate-400 font-bold">✕</button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">الساعات المضافة</label>
                  <input type="number" min="0.5" step="any" required value={editForm.newHours}
                    onChange={e => setEditForm({...editForm, newHours: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">مبلغ التجديد</label>
                  <input type="number" min="0" step="any" required value={editForm.newAmount}
                    onChange={e => setEditForm({...editForm, newAmount: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">المدفوع</label>
                  <input type="number" min="0" step="any" required value={editForm.paidNow}
                    onChange={e => setEditForm({...editForm, paidNow: e.target.value})}
                    className="w-full bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">طريقة الدفع</label>
                  <input type="text" value={editForm.paymentMethod}
                    onChange={e => setEditForm({...editForm, paymentMethod: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-teal-600 mb-1">تاريخ التجديد</label>
                  <input type="date" required value={editForm.date}
                    onChange={e => setEditForm({...editForm, date: e.target.value})}
                    className="w-full bg-teal-50 border border-teal-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-red-500 mb-1">تاريخ سداد المتبقي</label>
                  <input type="date" value={editForm.remainingDueDate}
                    onChange={e => setEditForm({...editForm, remainingDueDate: e.target.value})}
                    className="w-full bg-red-50 border border-red-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400"/>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">البيان</label>
                <textarea rows="2" value={editForm.statement}
                  onChange={e => setEditForm({...editForm, statement: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400 resize-none"/>
              </div>
              {/* ملخص */}
              <div className="bg-slate-50 rounded-xl p-3 flex justify-between text-xs font-bold">
                <span className="text-blue-600">المبلغ: {Number(editForm.newAmount)||0} د.ك</span>
                <span className="text-green-600">المدفوع: {Number(editForm.paidNow)||0} د.ك</span>
                <span className={`${(Number(editForm.newAmount)||0)-(Number(editForm.paidNow)||0)>0?"text-red-600":"text-emerald-600"}`}>
                  المتبقي: {Math.max(0,(Number(editForm.newAmount)||0)-(Number(editForm.paidNow)||0))} د.ك
                </span>
              </div>
              <button type="submit" disabled={editLoading}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-black py-3.5 rounded-2xl text-base">
                {editLoading ? "⏳ جاري الحفظ..." : "✓ حفظ التعديل"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}