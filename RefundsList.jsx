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

const ITEMS_OPTIONS = [10, 25, 50, 100];

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#ef4444" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

function Pagination({ total, page, perPage, onPage }) {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-slate-100">
      <p className="text-xs text-slate-500">
        عرض <span className="font-bold">{Math.min((page-1)*perPage+1,total)}</span> - <span className="font-bold">{Math.min(page*perPage,total)}</span> من <span className="font-bold">{total}</span>
      </p>
      <div className="flex gap-1">
        <button onClick={() => onPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">«</button>
        <button onClick={() => onPage(page-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">‹</button>
        {Array.from({length:Math.min(5,totalPages)},(_,i)=>{
          let p=page<=3?i+1:page>=totalPages-2?totalPages-4+i:page-2+i;
          if(p<1||p>totalPages)return null;
          return <button key={p} onClick={()=>onPage(p)} className={`px-3 py-1 text-xs rounded-lg border ${p===page?"bg-red-600 text-white border-red-600":"border-slate-200 hover:bg-slate-50"}`}>{p}</button>;
        })}
        <button onClick={() => onPage(page+1)} disabled={page===totalPages} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">›</button>
        <button onClick={() => onPage(totalPages)} disabled={page===totalPages} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">»</button>
      </div>
    </div>
  );
}

export default function RefundsList() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [financialAccounts, setFinancialAccounts] = useState([]);
  
  const [selectedIds, setSelectedIds] = useState([]); 

  // المودال الخاص بالتعديل
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({ amount: "", paymentMethod: "", date: "", statement: "" });

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setPage(1);
  };

  const fetchRefunds = () => {
    fetch("/api/refunds").then(r => r.json()).then(data => { setRefunds(data); setLoading(false); }).catch(() => setLoading(false));
  };

  const fetchAccounts = () => {
    fetch("/api/settings/financial-accounts").then(r => r.json()).then(setFinancialAccounts).catch(() => {});
  };

  const exportToExcel = (filtered) => {
    const data = filtered.map(r => ({
      "التاريخ": new Date(r.date || r.createdAt).toLocaleDateString("en-US"),
      "رقم العميل": r.phone,
      "المبلغ (د.ك)": r.amount,
      "الساعات المستردة": r.hoursRefunded || "",
      "المعلم/ة": r.teacherName || "",
      "المادة": r.subject || "",
      "طريقة الدفع": r.paymentMethod || "",
      "البيان": r.statement || "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    if (!ws["!views"]) ws["!views"] = [];
    ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "سندات المرتجع");
    XLSX.writeFile(wb, "سندات_المرتجع.xlsx");
  };

  useEffect(() => { fetchRefunds(); fetchAccounts(); }, []);

  const handleDelete = async (r) => {
    if (!window.confirm(`حذف مرتجع ${r.amount} د.ك؟\nسيتم عكس تأثيره على الاشتراك.`)) return;
    try {
      const res = await fetch(`/api/refunds/${r._id}`, { method: "DELETE" });
      if (res.ok) { alert("✅ تم الحذف"); fetchRefunds(); }
      else { const d = await res.json(); alert(d.message || "خطأ"); }
    } catch { alert("خطأ"); }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`⚠️ سيتم حذف ${selectedIds.length} مرتجع. سيتم عكس تأثيرهم بالكامل. متأكد؟`)) return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/refunds/${id}`, { method: "DELETE" });
      }
      setSelectedIds([]);
      fetchRefunds();
      alert("✅ تم الحذف الجماعي بنجاح");
    } catch {
      alert("حدث خطأ أثناء الحذف");
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/refunds/${editModal._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        alert("✅ تم تعديل المرتجع بنجاح");
        setEditModal(null);
        fetchRefunds();
      } else {
        const data = await res.json();
        alert("خطأ: " + (data.message || "فشل التعديل"));
      }
    } catch { alert("خطأ في الاتصال"); }
  };

  const paymentMethods = [...new Set(refunds.map(r => r.paymentMethod).filter(Boolean))];

  const filtered = refunds.filter(r => {
    const matchSearch = !search || r.phone?.includes(search) || r.statement?.includes(search);
    const matchMethod = !filterMethod || r.paymentMethod === filterMethod;
    return matchSearch && matchMethod;
  });

  const totalFiltered = filtered.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalAll = refunds.reduce((s, r) => s + Number(r.amount || 0), 0);

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "date":    return (new Date(a.date||0) - new Date(b.date||0)) * dir;
      case "phone":   return ((a.phone||"").localeCompare(b.phone||"")) * dir;
      case "amount":  return (Number(a.amount||0) - Number(b.amount||0)) * dir;
      case "method":  return ((a.paymentMethod||"").localeCompare(b.paymentMethod||"", "ar")) * dir;
      case "statement": return ((a.statement||"").localeCompare(b.statement||"", "ar")) * dir;
      default: return 0;
    }
  });

  const paginated = sorted.slice((page-1)*perPage, page*perPage);

  const resetPage = () => setPage(1);

  const toggleSelectAll = () => {
    if (selectedIds.length === paginated.length) setSelectedIds([]);
    else setSelectedIds(paginated.map(r => r._id));
  };

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const inputStyle = "w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400 transition-all";

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-12 h-12 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-fade-in p-2 sm:p-0">
      {/* الترويسة */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-red-500"></div>
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2"><span>📉</span> سجل المرتجعات</h2>
          <p className="text-slate-500 text-xs mt-1">عرض المبالغ المستردة من الخزينة</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-red-50 border border-red-100 px-8 py-3 rounded-2xl text-center">
            <p className="text-[10px] font-bold text-red-700 mb-1">إجمالي المرتجعات</p>
            <p className="text-2xl font-black text-red-600">{totalAll.toLocaleString("en-US")} <span className="text-xs font-normal">د.ك</span></p>
          </div>
          <button onClick={() => exportToExcel(filtered)} className="bg-green-50 text-green-700 font-bold py-3 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
        </div>
      </div>

      {/* البحث والفلاتر */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-3 items-center">
        <input
          type="text" placeholder="🔍 بحث برقم الهاتف أو السبب..."
          value={search} onChange={e => { setSearch(e.target.value); resetPage(); }}
          className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400"
        />
        <div style={{minWidth:160}}>
          <RS
            options={[{value:"",label:"كل الحسابات"},...paymentMethods.map(m=>({value:m,label:m}))]}
            value={filterMethod}
            onChange={v=>{setFilterMethod(v);resetPage();}}
            placeholder="كل الحسابات"
            isClearable
            accent="#ef4444"
          />
        </div>
        <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); resetPage(); }}
          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          {ITEMS_OPTIONS.map(n => <option key={n} value={n}>{n} / صفحة</option>)}
        </select>
        {(search || filterMethod) && (
          <button onClick={() => { setSearch(""); setFilterMethod(""); resetPage(); }}
            className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200">
            مسح الفلاتر ✕
          </button>
        )}
        
        {selectedIds.length > 0 && (
           <button onClick={handleBulkDelete} className="bg-red-100 text-red-700 px-4 py-2.5 rounded-xl text-sm font-black hover:bg-red-600 hover:text-white transition-colors">
             حذف المحددين ({selectedIds.length}) 🗑
           </button>
        )}

        <span className="text-xs text-slate-400 mr-auto">{filtered.length} نتيجة • {totalFiltered.toLocaleString("en-US")} د.ك</span>
      </div>

      {/* الجدول */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm min-w-[800px]">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-4 w-10">
                   <input type="checkbox" className="w-4 h-4 accent-red-600 cursor-pointer"
                     checked={paginated.length > 0 && selectedIds.length === paginated.length}
                     onChange={toggleSelectAll}
                   />
                </th>
                <SortTh col="date"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تاريخ الاسترداد</SortTh>
                <th className="p-4">المرجع</th>
                <SortTh col="phone"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>رقم العميل</SortTh>
                <SortTh col="amount"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-red-700">المبلغ</SortTh>
                <SortTh col="method"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>طريقة الصرف</SortTh>
                <SortTh col="statement" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-right">البيان / السبب</SortTh>
                <th className="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginated.map(refund => (
                <tr key={refund._id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                     <input type="checkbox" className="w-4 h-4 accent-red-600 cursor-pointer"
                       checked={selectedIds.includes(refund._id)}
                       onChange={() => toggleSelect(refund._id)}
                     />
                  </td>
                  <td className="p-4 text-slate-500">{new Date(refund.date).toLocaleDateString("en-US")}</td>
                  <td className="p-4"><span className="bg-slate-100 text-slate-500 font-mono text-[10px] px-2.5 py-1 rounded-md border border-slate-200">#{refund.subscription?._id?.slice(-6) || "N/A"}</span></td>
                  <td className="p-4 font-bold text-slate-800" dir="ltr">{refund.phone}</td>
                  <td className="p-4 font-black text-red-600 text-base">{refund.amount} د.ك</td>
                  <td className="p-4"><span className="bg-orange-50 text-orange-700 border border-orange-100 px-3 py-1.5 rounded-full text-xs font-bold">{refund.paymentMethod}</span></td>
                  <td className="p-4 text-right text-slate-600">{refund.statement}</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-1.5">
                      <button onClick={() => {
                        setEditModal(refund);
                        setEditForm({
                          amount: refund.amount,
                          paymentMethod: refund.paymentMethod,
                          date: new Date(refund.date).toISOString().split("T")[0],
                          statement: refund.statement || ""
                        });
                      }} className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all">
                        تعديل ✏️
                      </button>
                      <button onClick={() => handleDelete(refund)}
                        className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all">
                        حذف 🗑
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr><td colSpan="8" className="p-12 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-30">💸</div>لا توجد نتائج.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination total={filtered.length} page={page} perPage={perPage} onPage={setPage} />
      </div>

      {/* Modal التعديل */}
      {editModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-4 border-blue-500">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-800">✏️ تعديل سند صرف المرتجع</h3>
              <button onClick={() => setEditModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow text-slate-400 font-bold">✕</button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">المبلغ المسترد (د.ك)</label>
                  <input type="number" step="any" required min="0.1" value={editForm.amount}
                    onChange={e => setEditForm({ ...editForm, amount: e.target.value })}
                    className={inputStyle + " font-black text-blue-700 !border-blue-300 !bg-blue-50"} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">التاريخ</label>
                  <input type="date" required value={editForm.date}
                    onChange={e => setEditForm({ ...editForm, date: e.target.value })}
                    className={inputStyle} />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">الحساب</label>
                <RS
                  options={financialAccounts.map(a => ({ value: a.name, label: a.name }))}
                  value={editForm.paymentMethod}
                  onChange={v => setEditForm({ ...editForm, paymentMethod: v })}
                  placeholder="اختر الحساب..."
                  accent="#3b82f6"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">البيان / السبب</label>
                <input type="text" value={editForm.statement}
                  onChange={e => setEditForm({ ...editForm, statement: e.target.value })}
                  className={inputStyle} placeholder="سبب الاسترداد..." />
              </div>

              <div className="flex gap-2 mt-2">
                 <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-black shadow-lg transition-all">
                   حفظ التعديلات ✓
                 </button>
                 <button type="button" onClick={() => setEditModal(null)} className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50">إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}