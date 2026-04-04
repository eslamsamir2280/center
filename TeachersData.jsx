import * as XLSX from "xlsx";
import { useState, useEffect } from "react";
import Select from "react-select";

// إعدادات وشكل مكتبة React-Select
const rsStyles = (accent = "#3b82f6") => ({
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
    background: state.isSelected ? "#eff6ff" : state.isFocused ? "#f8fafc" : "transparent",
    color: state.isSelected ? "#1d4ed8" : "#334155",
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

function RS({ options, value, onChange, placeholder = "اختر...", isDisabled = false, isClearable = false, accent = "#3b82f6" }) {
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

function whatsappLink(phone) {
  const clean = (phone || "").replace(/\D/g, "");
  const full = clean.startsWith("965") ? clean : `965${clean}`;
  return `https://wa.me/${full}`;
}

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#3b82f6" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

const FormFields = ({ data, setData, isEdit = false, uniqueSubjects, governorates }) => {
  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 transition-all outline-none";
  const modalInput = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none";

  return (
    <div className={`grid gap-4 ${isEdit ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-6"}`}>
      <div>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">الاسم</label>
        <input type="text" required value={data.name} onChange={e => setData({ ...data, name: e.target.value })} className={isEdit ? modalInput : inputStyle} placeholder="أ. محمد علي" />
      </div>
      <div>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">الهاتف</label>
        <input type="text" required value={data.phone} onChange={e => setData({ ...data, phone: e.target.value })} className={isEdit ? modalInput : inputStyle} dir="ltr" placeholder="965xxxxxxxx" />
      </div>
      <div style={{minWidth: 150}}>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">المادة</label>
        <RS options={uniqueSubjects.map(sub => ({ value: sub, label: sub }))} value={data.specialty} onChange={val => setData({ ...data, specialty: val })} placeholder="-- المادة --" accent="#3b82f6" />
      </div>
      <div>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">الجنس</label>
        <RS options={[{value:"ذكر", label:"ذكر"}, {value:"أنثى", label:"أنثى"}]} value={data.gender} onChange={val => setData({ ...data, gender: val })} placeholder="اختر..." accent="#3b82f6" />
      </div>
      <div style={{minWidth: 150}}>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">المحافظة</label>
        <RS options={governorates.map(g => ({ value: g._id, label: g.name }))} value={data.governorate} onChange={val => setData({ ...data, governorate: val })} placeholder="-- المحافظة --" accent="#3b82f6" />
      </div>
      <div>
        <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">الباسورد</label>
        <input type="text" required={!isEdit} value={data.password} onChange={e => setData({ ...data, password: e.target.value })} className={isEdit ? modalInput : inputStyle} dir="ltr" placeholder={isEdit ? "اتركه فارغاً إن لم تغيره" : "••••••••"} />
      </div>
    </div>
  );
};

export default function TeachersData() {
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [governorates, setGovernorates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [teacherPage, setTeacherPage] = useState(1);
  const [teacherPerPage, setTeacherPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [selectedIds, setSelectedIds] = useState([]);

  const emptyForm = { name: "", phone: "", specialty: "", password: "", gender: "", governorate: "" };
  const [form, setForm] = useState(emptyForm);
  const [editModal, setEditModal] = useState(null); 
  const [editForm, setEditForm] = useState(emptyForm);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [techRes, subRes, govRes] = await Promise.all([
        fetch("/api/settings/teachers"),
        fetch("/api/settings/subjects"),
        fetch("/api/settings/governorates"),
      ]);
      setTeachers(await techRes.json());
      setSubjects(await subRes.json());
      const govData = await govRes.json();
      setGovernorates(Array.isArray(govData) ? govData : []);
    } catch (error) { console.error("Error:", error); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/settings/teachers", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await res.json();
      if (res.ok) { alert("✅ تم إضافة المعلم/ة بنجاح!"); setForm(emptyForm); fetchData(); }
      else alert(`❌ فشل الحفظ: ${result.message || "حدث خطأ"}`);
    } catch { alert("⚠️ خطأ في الاتصال"); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/settings/teachers/${editModal._id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) { alert("✅ تم التعديل!"); setEditModal(null); fetchData(); }
      else alert("❌ فشل التعديل");
    } catch { alert("⚠️ خطأ"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("هل أنت متأكد من الحذف؟")) return;
    try { await fetch(`/api/settings/teachers/${id}`, { method: "DELETE" }); fetchData(); }
    catch { alert("حدث خطأ"); }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`⚠️ سيتم حذف ${selectedIds.length} معلم، متأكد؟`)) return;
    setLoading(true);
    try {
      for (const id of selectedIds) { await fetch(`/api/settings/teachers/${id}`, { method: "DELETE" }); }
      setSelectedIds([]); fetchData(); alert("✅ تم الحذف الجماعي بنجاح");
    } catch { alert("حدث خطأ أثناء الحذف"); setLoading(false); }
  };

  const toggleActive = async (id, currentStatus) => {
    try {
      await fetch(`/api/settings/teachers/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      fetchData();
    } catch { alert("حدث خطأ"); }
  };

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setTeacherPage(1);
  };

  const uniqueSubjects = [...new Set(subjects.map(s => s.name))];

  const filteredTeachers = teachers.filter(t => {
    const matchSearch = !teacherSearch || t.name.toLowerCase().includes(teacherSearch.toLowerCase()) || (t.phone||"").includes(teacherSearch);
    const matchStatus = !filterStatus || (filterStatus === "نشط" ? t.isActive : !t.isActive);
    return matchSearch && matchStatus;
  });

  const sortedTeachers = [...filteredTeachers].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "name":      return ((a.name||"").localeCompare(b.name||"", "ar")) * dir;
      case "gender":    return ((a.gender||"").localeCompare(b.gender||"", "ar")) * dir;
      case "phone":     return ((a.phone||"").localeCompare(b.phone||"")) * dir;
      case "specialty": return ((a.specialty||"").localeCompare(b.specialty||"", "ar")) * dir;
      case "governorate": return ((a.governorate?.name||"").localeCompare(b.governorate?.name||"", "ar")) * dir;
      case "status":    return ((a.isActive ? 1 : 0) - (b.isActive ? 1 : 0)) * dir;
      default: return 0;
    }
  });

  const paginatedTeachers = sortedTeachers.slice((teacherPage - 1) * teacherPerPage, teacherPage * teacherPerPage);
  const totalPages = Math.ceil(sortedTeachers.length / teacherPerPage);

  const exportToExcel = (teachersData) => {
    const data = (teachersData||[]).map(t => ({
      "الاسم": t.name||"", "الهاتف": t.phone||"", "المادة": t.subject||"",
      "الجنس": t.gender||"", "المحافظة": t.governorate||"", "نشط": t.isActive ? "نعم" : "لا"
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "بيانات المدرسين"); XLSX.writeFile(wb, "بيانات_المدرسين.xlsx");
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedTeachers.length) setSelectedIds([]);
    else setSelectedIds(paginatedTeachers.map(t => t._id));
  };

  const toggleSelect = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
      <div className="text-lg font-bold text-slate-600">جاري تحميل البيانات...</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2 sm:p-0">
      <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden text-center sm:text-right">
        <div className="absolute top-0 right-0 w-2 h-full bg-blue-500"></div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2"><span>👨‍🏫</span> بيانات المدرسين</h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">إدارة المعلم/ةن وصلاحيات الدخول.</p>
          </div>
          <button onClick={() => exportToExcel(teachers)} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
        </div>
      </div>

      <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border">
        <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-3">إضافة معلم جديد</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormFields data={form} setData={setForm} uniqueSubjects={uniqueSubjects} governorates={governorates} />
          <button type="submit" className="w-full lg:w-auto bg-blue-600 hover:bg-blue-700 text-white font-black py-3.5 px-10 rounded-xl shadow-lg transition-all active:scale-95">حفظ المعلم/ة 💾</button>
        </form>
      </div>

      <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-wrap gap-3 items-center">
        <input type="text" placeholder="🔍 بحث بالاسم أو الهاتف..." value={teacherSearch} onChange={e => { setTeacherSearch(e.target.value); setTeacherPage(1); }} className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400" />
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setTeacherPage(1); }} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          <option value="">الكل</option><option value="نشط">نشط فقط</option><option value="موقوف">موقوف فقط</option>
        </select>
        <select value={teacherPerPage} onChange={e => { setTeacherPerPage(Number(e.target.value)); setTeacherPage(1); }} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} / صفحة</option>)}
        </select>
        {(teacherSearch || filterStatus) && (
          <button onClick={() => { setTeacherSearch(""); setFilterStatus(""); setTeacherPage(1); }} className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200">مسح ✕</button>
        )}
        {selectedIds.length > 0 && (
           <button onClick={handleBulkDelete} className="bg-red-100 text-red-700 px-4 py-2.5 rounded-xl text-sm font-black hover:bg-red-600 hover:text-white transition-colors">
             حذف المحددين ({selectedIds.length}) 🗑
           </button>
        )}
        <span className="text-xs text-slate-400 mr-auto">{sortedTeachers.length} معلم</span>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm min-w-[900px]">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-4 w-10">
                  <input type="checkbox" className="w-4 h-4 accent-blue-600 cursor-pointer" checked={paginatedTeachers.length > 0 && selectedIds.length === paginatedTeachers.length} onChange={toggleSelectAll} />
                </th>
                <SortTh col="name"        sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المعلم/ة</SortTh>
                <SortTh col="gender"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الجنس</SortTh>
                <SortTh col="phone"       sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الهاتف</SortTh>
                <SortTh col="specialty"   sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>التخصص</SortTh>
                <SortTh col="governorate" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المحافظة</SortTh>
                <th className="p-4">الباسورد</th>
                <SortTh col="status"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الحالة</SortTh>
                <th className="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginatedTeachers.map(t => (
                <tr key={t._id} className={`transition-colors ${!t.isActive ? "bg-slate-50/50" : "hover:bg-slate-50"}`}>
                  <td className="p-4"><input type="checkbox" className="w-4 h-4 accent-blue-600 cursor-pointer" checked={selectedIds.includes(t._id)} onChange={() => toggleSelect(t._id)} /></td>
                  <td className="p-4 font-bold text-slate-800 whitespace-nowrap">{t.name}</td>
                  <td className="p-4 text-slate-500 text-xs font-bold whitespace-nowrap">{t.gender || "—"}</td>
                  <td className="p-4 font-bold text-slate-700 whitespace-nowrap" dir="ltr">{t.phone}</td>
                  <td className="p-4 whitespace-nowrap"><span className="bg-slate-100 px-3 py-1 rounded-md text-xs font-bold">{t.specialty || "—"}</span></td>
                  <td className="p-4 whitespace-nowrap text-slate-600">{t.governorate?.name || "—"}</td>
                  <td className="p-4 font-mono text-xs text-slate-400 whitespace-nowrap">{t.password}</td>
                  <td className="p-4 whitespace-nowrap">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black border ${t.isActive ? "bg-green-50 text-green-600 border-green-200" : "bg-red-50 text-red-600 border-red-200"}`}>
                      {t.isActive ? "نشط" : "موقوف"}
                    </span>
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    <div className="flex justify-center gap-1.5">
                      <button onClick={() => { setEditModal(t); setEditForm({ name: t.name, phone: t.phone, specialty: t.specialty || "", password: "", gender: t.gender || "", governorate: t.governorate?._id || t.governorate || "" }); }}
                        className="bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all">تعديل</button>
                      <button onClick={() => toggleActive(t._id, t.isActive)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${t.isActive ? "bg-orange-50 text-orange-600" : "bg-green-50 text-green-600"}`}>
                        {t.isActive ? "إيقاف" : "تفعيل"}
                      </button>
                      <a href={whatsappLink(t.phone)} target="_blank" rel="noopener noreferrer" className="bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-100 transition-all">💬</a>
                      <button onClick={() => handleDelete(t._id)} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all">حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedTeachers.length === 0 && (
                <tr><td colSpan="9" className="p-20 text-center"><div className="text-5xl mb-4 opacity-10">👨‍🏫</div><p className="text-slate-400 font-bold">لا توجد نتائج.</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-xs text-slate-500">عرض <b>{Math.min((teacherPage-1)*teacherPerPage+1, sortedTeachers.length)}</b> - <b>{Math.min(teacherPage*teacherPerPage, sortedTeachers.length)}</b> من <b>{sortedTeachers.length}</b></p>
            <div className="flex gap-1">
              <button onClick={() => setTeacherPage(1)} disabled={teacherPage===1} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">«</button>
              <button onClick={() => setTeacherPage(p => p-1)} disabled={teacherPage===1} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">‹</button>
              <button onClick={() => setTeacherPage(p => p+1)} disabled={teacherPage===totalPages} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">›</button>
              <button onClick={() => setTeacherPage(totalPages)} disabled={teacherPage===totalPages} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">»</button>
            </div>
          </div>
        )}
      </div>

      {editModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b bg-slate-50 flex justify-between items-center">
              <h3 className="text-lg font-black text-slate-800">✏️ تعديل بيانات المعلم/ة</h3>
              <button onClick={() => setEditModal(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-sm text-slate-400 font-bold">✕</button>
            </div>
            <div className="p-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center mb-5">
                <p className="font-black text-blue-800 text-lg">{editModal.name}</p>
                <p className="text-xs text-blue-500 font-mono" dir="ltr">{editModal.phone}</p>
              </div>
              <form onSubmit={handleEdit} className="space-y-4">
                <FormFields data={editForm} setData={setEditForm} isEdit={true} uniqueSubjects={uniqueSubjects} governorates={governorates} />
                <div className="flex gap-3 mt-2">
                  <button type="submit" className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-black shadow-lg">حفظ التعديلات ✓</button>
                  <button type="button" onClick={() => setEditModal(null)} className="px-6 py-3 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}