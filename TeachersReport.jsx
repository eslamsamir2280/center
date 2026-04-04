import * as XLSX from "xlsx";
import { useState, useEffect } from "react";

function SortTh({ children, col, sortKey, sortDir, onSort, className = "" }) {
  const active = sortKey === col;
  return (
    <th className={"p-4 whitespace-nowrap cursor-pointer select-none " + className} onClick={() => onSort(col)}>
      <span className="inline-flex items-center gap-1">
        {children}
        <span style={{ fontSize: 9, opacity: active ? 1 : 0.3, color: active ? "#6366f1" : "#64748b" }}>
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

export default function TeachersReport() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");

  useEffect(() => {
    fetch("/api/teacher-reports/summary")
      .then(res => res.json())
      .then(data => { setReports(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const calculateDuration = (startDate) => {
    const start = new Date(startDate);
    const end = new Date();
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) { months -= 1; days += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    let r = [];
    if (years > 0) r.push(`${years} سنة`);
    if (months > 0) r.push(`${months} شهر`);
    if (days > 0) r.push(`${days} يوم`);
    return r.length > 0 ? r.join(" و ") : "نفس اليوم";
  };

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setPage(1);
  };

  const filtered = reports.filter(r =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) || r.phone.includes(searchTerm)
  );

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "name":     return ((a.name||"").localeCompare(b.name||"", "ar")) * dir;
      case "phone":    return ((a.phone||"").localeCompare(b.phone||"")) * dir;
      case "students": return (Number(a.studentsCount||0) - Number(b.studentsCount||0)) * dir;
      case "hours":    return (Number(a.totalHours||0) - Number(b.totalHours||0)) * dir;
      case "date":     return (new Date(a.createdAt||0) - new Date(b.createdAt||0)) * dir;
      case "duration": return (new Date(a.createdAt||0) - new Date(b.createdAt||0)) * dir;
      default: return 0;
    }
  });

  const paginated = sorted.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(sorted.length / perPage);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
      <div className="text-lg font-bold text-slate-600">جاري تحميل التقرير...</div>
    </div>
  );


  const exportToExcel = () => {
    const rows = (sorted||[]).map(r => ({
      "المدرس": r.name||"", "الهاتف": r.phone||"", "المادة": r.subject||"",
      "عدد الطلاب": r.studentsCount||0, "إجمالي الساعات": r.totalHours||0,
      "تاريخ الانضمام": r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US") : "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "تقرير المدرسين");
    XLSX.writeFile(wb, "تقرير_المدرسين.xlsx");
  };
  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2 sm:p-0">
      <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-indigo-500"></div>
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2"><span>📈</span> تقرير أداء المدرسين</h2>
              <button onClick={exportToExcel} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">إحصائيات مدة العمل والطلاب والساعات.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <input type="text" placeholder="بحث بالاسم أو الهاتف..." value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setPage(1); }}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-400" />
            <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
              {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} / صفحة</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <SortTh col="name"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المعلم/ة</SortTh>
                <SortTh col="phone"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الهاتف</SortTh>
                <SortTh col="students" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-blue-700">الطلاب</SortTh>
                <SortTh col="hours"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-purple-700">الساعات الكلية</SortTh>
                <SortTh col="date"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تاريخ التسجيل</SortTh>
                <SortTh col="duration" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-indigo-700">مدة العمل</SortTh>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginated.map(row => (
                <tr key={row._id} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-800">{row.name}</td>
                  <td className="p-4 text-slate-600" dir="ltr">{row.phone}</td>
                  <td className="p-4"><span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-black border border-blue-100">{row.studentsCount}</span></td>
                  <td className="p-4"><span className="bg-purple-50 text-purple-700 px-3 py-1 rounded-full font-black border border-purple-100">{row.totalHours}</span></td>
                  <td className="p-4 text-slate-500">{new Date(row.createdAt).toLocaleDateString("en-US")}</td>
                  <td className="p-4 font-black text-indigo-600">{calculateDuration(row.createdAt)}</td>
                </tr>
              ))}
              {paginated.length === 0 && <tr><td colSpan="6" className="p-12 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-20">📋</div>لا توجد بيانات.</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-xs text-slate-500">عرض <b>{Math.min((page-1)*perPage+1, sorted.length)}</b> - <b>{Math.min(page*perPage, sorted.length)}</b> من <b>{sorted.length}</b></p>
            <div className="flex gap-1">
              <button onClick={() => setPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">«</button>
              <button onClick={() => setPage(p=>p-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">‹</button>
              <button onClick={() => setPage(p=>p+1)} disabled={page===totalPages} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">›</button>
              <button onClick={() => setPage(totalPages)} disabled={page===totalPages} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">»</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
