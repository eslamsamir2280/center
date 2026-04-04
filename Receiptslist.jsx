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

const ITEMS_OPTIONS = [10, 25, 50, 100];

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)} style={{ userSelect: "none" }}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#6366f1" : "#64748b" }}>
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
      <p className="text-xs text-slate-500">عرض <b>{Math.min((page-1)*perPage+1,total)}</b> - <b>{Math.min(page*perPage,total)}</b> من <b>{total}</b></p>
      <div className="flex gap-1">
        <button onClick={() => onPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">«</button>
        <button onClick={() => onPage(page-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">‹</button>
        {Array.from({length:Math.min(5,totalPages)},(_,i)=>{let p=page<=3?i+1:page>=totalPages-2?totalPages-4+i:page-2+i;if(p<1||p>totalPages)return null;return<button key={p} onClick={()=>onPage(p)} className={`px-3 py-1 text-xs rounded-lg border ${p===page?"bg-green-600 text-white border-green-600":"border-slate-200 hover:bg-slate-50"}`}>{p}</button>;})}
        <button onClick={() => onPage(page+1)} disabled={page===totalPages} className="px-3 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">›</button>
        <button onClick={() => onPage(totalPages)} disabled={page===totalPages} className="px-2 py-1 text-xs rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">»</button>
      </div>
    </div>
  );
}

export default function ReceiptsList() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterMethod, setFilterMethod] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedIds, setSelectedIds] = useState([]); // [جديد] Checkboxes

  // Modals
  const [addModal, setAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ phone: "", subscription: "", amount: "", paymentMethod: "", date: new Date().toISOString().split("T")[0], statement: "" });
  
  const [editModal, setEditModal] = useState(null); // [جديد] موديل التعديل
  const [editForm, setEditForm] = useState({ amount: "", paymentMethod: "", date: "", statement: "" });

  const [foundSubs, setFoundSubs] = useState([]);
  const [searchingPhone, setSearchingPhone] = useState(false);
  const [financialAccounts, setFinancialAccounts] = useState([]);

  const fetchReceipts = () => {
    fetch("/api/receipts").then(r => r.json()).then(data => { setReceipts(data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchReceipts();
    fetch("/api/settings/financial-accounts").then(r => r.json()).then(setFinancialAccounts).catch(() => {});
  }, []);

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setPage(1);
  };

  const handleDelete = async (r) => {
    if (!window.confirm(`حذف سند قبض ${r.amount} د.ك بتاريخ ${new Date(r.date).toLocaleDateString("en-US")}؟\nسيتم عكس تأثيره على الاشتراك.`)) return;
    try {
      const res = await fetch(`/api/receipts/${r._id}`, { method: "DELETE" });
      if (res.ok) { alert("✅ تم الحذف"); fetchReceipts(); }
      else { const d = await res.json(); alert(d.message || "خطأ"); }
    } catch { alert("خطأ"); }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`⚠️ سيتم حذف ${selectedIds.length} سند قبض، متأكد؟ (سيتم عكس تأثيرهم على حسابات المشتركين)`)) return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/receipts/${id}`, { method: "DELETE" });
      }
      setSelectedIds([]);
      fetchReceipts();
      alert("✅ تم الحذف الجماعي بنجاح");
    } catch {
      alert("حدث خطأ أثناء الحذف");
      setLoading(false);
    }
  };

  const handleSearchPhone = async () => {
    if (!addForm.phone) return;
    setSearchingPhone(true);
    try {
      const data = await fetch(`/api/receipts/find-subscription/${addForm.phone}`).then(r => r.json());
      setFoundSubs(Array.isArray(data) ? data : []);
      if (!data.length) alert("لا يوجد اشتراك نشط لهذا الرقم");
    } catch { alert("خطأ"); }
    finally { setSearchingPhone(false); }
  };

  const handleAddReceipt = async (e) => {
    e.preventDefault();
    if (!addForm.subscription) { alert("اختر اشتراكاً"); return; }
    try {
      const res = await fetch("/api/receipts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...addForm, amount: Number(addForm.amount) }),
      });
      if (res.ok) {
        alert("✅ تم إضافة السند");
        setAddModal(false);
        setAddForm({ phone: "", subscription: "", amount: "", paymentMethod: "", date: new Date().toISOString().split("T")[0], statement: "" });
        setFoundSubs([]);
        fetchReceipts();
      } else { const d = await res.json(); alert(d.message || "خطأ"); }
    } catch { alert("خطأ"); }
  };

  // [جديد] تقديم تعديل السند
  const handleEditReceipt = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/receipts/${editModal._id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editForm, amount: Number(editForm.amount) }),
      });
      if (res.ok) {
        alert("✅ تم تعديل السند بنجاح");
        setEditModal(null);
        fetchReceipts();
      } else { const d = await res.json(); alert(d.message || "خطأ"); }
    } catch { alert("خطأ"); }
  };

  const paymentMethods = [...new Set(receipts.map(r => r.paymentMethod).filter(Boolean))];

  const filtered = receipts.filter(r => {
    const subId = (r.subscription?._id || r.subscription || "").toString();
    const matchSearch = !search || r.phone?.includes(search) || r.statement?.includes(search) || subId.slice(-6).includes(search) || subId.includes(search);
    const matchMethod = !filterMethod || r.paymentMethod === filterMethod;
    return matchSearch && matchMethod;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "date":    return (new Date(a.date||0) - new Date(b.date||0)) * dir;
      case "ref":     return ((a.subscription?._id||"").slice(-6).localeCompare((b.subscription?._id||"").slice(-6))) * dir;
      case "phone":   return ((a.phone||"").localeCompare(b.phone||"")) * dir;
      case "amount":  return (Number(a.amount||0) - Number(b.amount||0)) * dir;
      case "method":  return ((a.paymentMethod||"").localeCompare(b.paymentMethod||"", "ar")) * dir;
      case "statement": return ((a.statement||"").localeCompare(b.statement||"", "ar")) * dir;
      default: return 0;
    }
  });

  const totalFiltered = filtered.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalAll = receipts.reduce((s, r) => s + Number(r.amount || 0), 0);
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

  const inputStyle = "w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-400";

  const exportToExcel = () => {
    const data = sorted.map(r => ({
      "التاريخ": new Date(r.date).toLocaleDateString("en-US"),
      "المرجع": (r.subscription?._id||"").toString().slice(-6),
      "رقم العميل": r.phone,
      "المبلغ (د.ك)": r.amount,
      "طريقة الدفع": r.paymentMethod,
      "البيان": r.statement,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    if (!ws["!views"]) ws["!views"] = [];
    ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "سندات القبض");
    XLSX.writeFile(wb, "سندات_القبض.xlsx");
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin"></div></div>;

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-fade-in p-2 sm:p-0">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-green-500"></div>
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2"><span>💰</span> سجل سندات القبض</h2>
          <p className="text-slate-500 text-xs mt-1">المبالغ المحصلة من العملاء</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-green-50 border border-green-100 px-8 py-3 rounded-2xl text-center">
            <p className="text-[10px] font-bold text-green-700 mb-1">إجمالي التحصيلات</p>
            <p className="text-2xl font-black text-green-600">{totalAll.toLocaleString("en-US")} <span className="text-xs font-normal">د.ك</span></p>
          </div>
          <div className="flex gap-2">
            <button onClick={exportToExcel} className="bg-emerald-50 text-emerald-700 font-bold py-3 px-4 rounded-xl border border-emerald-200 hover:bg-emerald-600 hover:text-white text-sm">Excel 📊</button>
            <button onClick={() => setAddModal(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-xl font-black shadow-md text-sm">
              + إضافة سند
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3">
        <div className="flex flex-wrap gap-3 items-center">
          <input type="text" placeholder="🔍 هاتف / بيان / رقم مرجعي..."
            value={search} onChange={e => { setSearch(e.target.value); resetPage(); }}
            className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-400" />
          <div style={{minWidth:160}}>
            <RS
              options={[{value:"",label:"كل الحسابات"},...paymentMethods.map(m=>({value:m,label:m}))]}
              value={filterMethod}
              onChange={v=>{setFilterMethod(v);resetPage();}}
              placeholder="كل الحسابات"
              isClearable
              accent="#10b981"
            />
          </div>
          <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); resetPage(); }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
            {ITEMS_OPTIONS.map(n => <option key={n} value={n}>{n} / صفحة</option>)}
          </select>
          {(search || filterMethod) && (
            <button onClick={() => { setSearch(""); setFilterMethod(""); resetPage(); }}
              className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200">مسح ✕</button>
          )}
          {selectedIds.length > 0 && (
             <button onClick={handleBulkDelete} className="bg-red-100 text-red-700 px-4 py-2.5 rounded-xl text-sm font-black hover:bg-red-600 hover:text-white transition-colors">
               حذف المحددين ({selectedIds.length}) 🗑
             </button>
          )}
          <span className="text-xs text-slate-400 mr-auto">{filtered.length} نتيجة</span>
        </div>
        
        {/* [جديد] ظهور الإجمالي عند البحث بشكل واضح */}
        {search && (
          <div className="bg-teal-50 border-r-4 border-teal-500 rounded-xl p-3 flex justify-between items-center text-teal-800">
             <span className="font-bold text-sm">إجمالي مبالغ نتائج البحث الحالية:</span>
             <span className="text-xl font-black">{totalFiltered.toLocaleString("en-US")} د.ك</span>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-4 w-10">
                  <input type="checkbox" className="w-4 h-4 accent-green-600 cursor-pointer"
                    checked={paginated.length > 0 && selectedIds.length === paginated.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <SortTh col="date"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>التاريخ</SortTh>
                <SortTh col="ref"       sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-violet-600">المرجع</SortTh>
                <SortTh col="phone"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>رقم العميل</SortTh>
                <SortTh col="amount"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-green-700">المبلغ</SortTh>
                <SortTh col="method"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>طريقة الدفع</SortTh>
                <SortTh col="statement" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-right">البيان</SortTh>
                <th className="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginated.map(receipt => (
                <tr key={receipt._id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <input type="checkbox" className="w-4 h-4 accent-green-600 cursor-pointer"
                      checked={selectedIds.includes(receipt._id)}
                      onChange={() => toggleSelect(receipt._id)}
                    />
                  </td>
                  <td className="p-4 text-slate-500">{new Date(receipt.date).toLocaleDateString("en-US")}</td>
                  <td className="p-4">
                    {receipt.subscription?._id
                      ? <span className="bg-violet-50 text-violet-700 text-[11px] px-3 py-1 rounded-full font-bold border border-violet-200 font-mono cursor-pointer" title={(receipt.subscription?._id||"").toString()} onClick={()=>navigator.clipboard?.writeText((receipt.subscription?._id||"").toString().slice(-6))}>
                          #{(receipt.subscription._id||"").toString().slice(-6)}
                        </span>
                      : <span className="text-slate-300 text-xs">—</span>
                    }
                  </td>
                  <td className="p-4 font-bold text-slate-800" dir="ltr">{receipt.phone}</td>
                  <td className="p-4 font-black text-green-600 text-base">{receipt.amount} د.ك</td>
                  <td className="p-4"><span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-[11px] font-bold">{receipt.paymentMethod}</span></td>
                  <td className="p-4 text-right text-slate-600">{receipt.statement}</td>
                  <td className="p-4">
                    <div className="flex gap-1.5 justify-center">
                      <button onClick={() => {
                        setEditModal(receipt);
                        setEditForm({
                          amount: receipt.amount,
                          paymentMethod: receipt.paymentMethod,
                          date: new Date(receipt.date).toISOString().split("T")[0],
                          statement: receipt.statement || ""
                        });
                      }} className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-200 transition-all">تعديل ✏️</button>
                      
                      <button onClick={() => handleDelete(receipt)}
                        className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 transition-all">حذف 🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr><td colSpan="8" className="p-12 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-30">📭</div>لا توجد نتائج.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination total={filtered.length} page={page} perPage={perPage} onPage={setPage} />
      </div>

      {/* Modal إضافة سند يدوي */}
      {addModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-4 border-green-500">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-800">💰 إضافة سند قبض يدوي</h3>
              <button onClick={() => { setAddModal(false); setFoundSubs([]); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow text-slate-400 font-bold">✕</button>
            </div>
            <form onSubmit={handleAddReceipt} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">رقم هاتف العميل</label>
                <div className="flex gap-2">
                  <input type="text" required value={addForm.phone}
                    onChange={e => { setAddForm({ ...addForm, phone: e.target.value, subscription: "" }); setFoundSubs([]); }}
                    className={inputStyle} dir="ltr" placeholder="965xxxxxxxx" />
                  <button type="button" onClick={handleSearchPhone} disabled={searchingPhone}
                    className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold text-sm whitespace-nowrap">
                    {searchingPhone ? "..." : "بحث"}
                  </button>
                </div>
              </div>

              {foundSubs.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">اختر الاشتراك</label>
                  <RS
                    options={foundSubs.map(s=>({value:s._id,label:`${new Date(s.subscriptionDate).toLocaleDateString("en-US")} | إجمالي: ${s.totalAmount} | متبقي: ${s.remainingAmount}`}))}
                    value={addForm.subscription}
                    onChange={v=>setAddForm({...addForm,subscription:v})}
                    placeholder="اختر الاشتراك..."
                    accent="#10b981"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">المبلغ (د.ك)</label>
                  <input type="number" step="any" required min="0.1" value={addForm.amount}
                    onChange={e => setAddForm({ ...addForm, amount: e.target.value })}
                    className={inputStyle + " font-black text-green-700"} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">التاريخ</label>
                  <input type="date" required value={addForm.date}
                    onChange={e => setAddForm({ ...addForm, date: e.target.value })}
                    className={inputStyle} />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">الحساب</label>
                <RS
                  options={financialAccounts.map(a=>({value:a.name,label:a.name}))}
                  value={addForm.paymentMethod}
                  onChange={v=>setAddForm({...addForm,paymentMethod:v})}
                  placeholder="اختر الحساب..."
                  accent="#10b981"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">البيان</label>
                <input type="text" value={addForm.statement}
                  onChange={e => setAddForm({ ...addForm, statement: e.target.value })}
                  className={inputStyle} placeholder="بيان السند..." />
              </div>

              <button type="submit" className="w-full bg-green-600 text-white py-3.5 rounded-2xl font-black shadow-lg">
                حفظ السند ✓
              </button>
            </form>
          </div>
        </div>
      )}

      {/* [جديد] Modal التعديل */}
      {editModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border-t-4 border-blue-500">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-800">✏️ تعديل بيانات السند</h3>
              <button onClick={() => setEditModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow text-slate-400 font-bold">✕</button>
            </div>
            <form onSubmit={handleEditReceipt} className="p-6 space-y-4">
              <div className="bg-blue-50 text-blue-800 text-xs font-bold p-3 rounded-xl border border-blue-200 text-center">
                تعديل المبلغ سيقوم تلقائياً بتحديث الحسابات الخاصة بالمشترك
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">المبلغ (د.ك)</label>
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
                  options={financialAccounts.map(a=>({value:a.name,label:a.name}))}
                  value={editForm.paymentMethod}
                  onChange={v=>setEditForm({...editForm,paymentMethod:v})}
                  placeholder="اختر الحساب..."
                  accent="#3b82f6"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">البيان</label>
                <input type="text" value={editForm.statement}
                  onChange={e => setEditForm({ ...editForm, statement: e.target.value })}
                  className={inputStyle} placeholder="بيان السند..." />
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