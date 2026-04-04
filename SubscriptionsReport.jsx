import * as XLSX from "xlsx";
import { useState, useEffect } from "react";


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

function Pagination({ total, page, perPage, onPage }) {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t">
      <p className="text-xs text-slate-500">عرض <b>{Math.min((page-1)*perPage+1,total)}</b> - <b>{Math.min(page*perPage,total)}</b> من <b>{total}</b></p>
      <div className="flex gap-1">
        <button onClick={() => onPage(1)} disabled={page===1} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">«</button>
        <button onClick={() => onPage(page-1)} disabled={page===1} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">‹</button>
        {Array.from({length: Math.min(5, totalPages)}, (_, i) => {
          let p = page<=3 ? i+1 : page>=totalPages-2 ? totalPages-4+i : page-2+i;
          if (p<1||p>totalPages) return null;
          return <button key={p} onClick={() => onPage(p)} className={`px-3 py-1 text-xs rounded-lg border ${p===page?"bg-violet-600 text-white":"hover:bg-slate-50"}`}>{p}</button>;
        })}
        <button onClick={() => onPage(page+1)} disabled={page===totalPages} className="px-3 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">›</button>
        <button onClick={() => onPage(totalPages)} disabled={page===totalPages} className="px-2 py-1 text-xs rounded-lg border disabled:opacity-40 hover:bg-slate-50">»</button>
      </div>
    </div>
  );
}

export default function SubscriptionsReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRegion, setFilterRegion] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [sortKey, setSortKey] = useState("phone");
  const [sortDir, setSortDir] = useState("asc");

  useEffect(() => {
    Promise.all([
      fetch("/api/subscriptions").then(r => r.json()),
      fetch("/api/renewals").then(r => r.json()).catch(() => []),
    ]).then(([subs, renewals]) => {
        // بناء renewalBreakdown لكل phone
        const renewalMap = {};
        (renewals || []).forEach(r => {
          if (!renewalMap[r.phone]) renewalMap[r.phone] = [];
          renewalMap[r.phone].push({ newHours: r.newHours, newAmount: r.newAmount, date: r.date });
        });

        const rows = subs
          .filter(s => s.status !== "ملغي")
          .map(s => {
            const bookedHours   = (s.teachersDetails || []).reduce((sum, t) => sum + Number(t.hours || 0), 0);
            const consumedHours = (s.teachersDetails || []).reduce((sum, t) => sum + Number(t.consumedHours || 0), 0);
            const renewalBreakdown = renewalMap[s.phone] || [];
            return {
              _id: s._id,
              phone: s.phone,
              region: s.region || "—",
              bookedHours,
              consumedHours,
              renewalBreakdown,
              totalAmount: Number(s.totalAmount || 0),
              paidAmount: Number(s.paidAmount || 0),
              remainingAmount: Number(s.remainingAmount || 0),
              status: s.status,
              subscriptionDate: s.subscriptionDate,
            };
          });
        setData(rows);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSort = (col) => {
    if (sortKey === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(col); setSortDir("asc"); }
    setPage(1);
  };

  const regions = [...new Set(data.map(r => r.region).filter(Boolean))];

  const filtered = data.filter(r => {
    const matchSearch = !search || r.phone.includes(search);
    const matchRegion = !filterRegion || r.region === filterRegion;
    const subDate = r.subscriptionDate ? new Date(r.subscriptionDate) : null;
    const matchFrom = !filterDateFrom || (subDate && subDate >= new Date(filterDateFrom));
    const matchTo = !filterDateTo || (subDate && subDate <= new Date(filterDateTo + "T23:59:59"));
    return matchSearch && matchRegion && matchFrom && matchTo;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "phone":       return ((a.phone||"").localeCompare(b.phone||"")) * dir;
      case "region":      return ((a.region||"").localeCompare(b.region||"", "ar")) * dir;
      case "booked":      return (a.bookedHours - b.bookedHours) * dir;
      case "consumed":    return (a.consumedHours - b.consumedHours) * dir;
      case "total":       return (a.totalAmount - b.totalAmount) * dir;
      case "paid":        return (a.paidAmount - b.paidAmount) * dir;
      case "remaining":   return (a.remainingAmount - b.remainingAmount) * dir;
      default: return 0;
    }
  });

  const paginated = sorted.slice((page-1)*perPage, page*perPage);

  // إجماليات
  const totals = filtered.reduce((acc, r) => ({
    booked: acc.booked + r.bookedHours,
    consumed: acc.consumed + r.consumedHours,
    total: acc.total + r.totalAmount,
    paid: acc.paid + r.paidAmount,
    remaining: acc.remaining + r.remainingAmount,
  }), { booked: 0, consumed: 0, total: 0, paid: 0, remaining: 0 });

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin mb-4"></div>
      <div className="text-lg font-bold text-slate-600">جاري تحميل التقرير...</div>
    </div>
  );


  const exportToExcel = () => {
    const rows = (sorted||paginated||[]).map(r => ({
      "رقم الهاتف": r.phone||"", "المنطقة": r.region||"", "الصف": r.grade||"",
      "ساعات محجوزة": r.bookedHours||0, "ساعات تمت": r.consumedHours||0,
      "إجمالي الاشتراك": r.totalAmount||0, "المدفوع": r.paidAmount||0,
      "المتبقي": r.remainingAmount||0,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    if (!ws["!views"]) ws["!views"] = []; ws["!views"].push({ rightToLeft: true });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "تقرير الاشتراكات");
    XLSX.writeFile(wb, "تقرير_الاشتراكات.xlsx");
  };
  return (
    <div className="max-w-7xl mx-auto space-y-4 p-2 sm:p-0">
      {/* الترويسة */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-violet-500"></div>
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap"><h2 className="text-xl font-black text-slate-800 flex items-center gap-2"><span>📋</span> تقرير الاشتراكات النهائي</h2>
              <button onClick={exportToExcel} className="bg-green-50 text-green-700 font-bold py-2 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm">Excel 📊</button>
            </div>
            <p className="text-slate-500 text-xs mt-1">ساعات محجوزة • ساعات تمت • المدفوع • المتبقي</p>
          </div>
          <div className="bg-violet-50 border border-violet-100 px-6 py-3 rounded-2xl text-center">
            <p className="text-[10px] font-bold text-violet-700">عدد الاشتراكات النشطة</p>
            <p className="text-2xl font-black text-violet-600">{data.length}</p>
          </div>
        </div>
      </div>

      {/* الفلاتر */}
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-wrap gap-3 items-center">
        <input type="text" placeholder="🔍 بحث برقم الهاتف..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-400" />
        <select value={filterRegion} onChange={e => { setFilterRegion(e.target.value); setPage(1); }}
          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          <option value="">كل المناطق</option>
          {regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-400 whitespace-nowrap">من:</label>
          <input type="date" value={filterDateFrom} onChange={e => { setFilterDateFrom(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-400 whitespace-nowrap">إلى:</label>
          <input type="date" value={filterDateTo} onChange={e => { setFilterDateTo(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none" />
        </div>
        <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }}
          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none">
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} / صفحة</option>)}
        </select>
        {(search || filterRegion || filterDateFrom || filterDateTo) && (
          <button onClick={() => { setSearch(""); setFilterRegion(""); setFilterDateFrom(""); setFilterDateTo(""); setPage(1); }} className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold">مسح ✕</button>
        )}
        <span className="text-xs text-slate-400 mr-auto">{filtered.length} اشتراك</span>
      </div>

      {/* الإجماليات */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "ساعات محجوزة", value: totals.booked, unit: "ساعة", color: "blue" },
          { label: "ساعات تمت", value: totals.consumed, unit: "ساعة", color: "indigo" },
          { label: "إجمالي الاشتراك", value: totals.total, unit: "د.ك", color: "slate" },
          { label: "إجمالي المدفوع", value: totals.paid, unit: "د.ك", color: "green" },
          { label: "إجمالي المتبقي", value: totals.remaining, unit: "د.ك", color: "red" },
        ].map(c => (
          <div key={c.label} className={`bg-${c.color}-50 border border-${c.color}-100 rounded-2xl p-4 text-center`}>
            <p className={`text-[10px] font-bold text-${c.color}-600 mb-1`}>{c.label}</p>
            <p className={`text-lg font-black text-${c.color}-700`}>{c.value.toLocaleString("en-US")} <span className="text-xs font-normal">{c.unit}</span></p>
          </div>
        ))}
      </div>

      {/* الجدول */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm min-w-[800px]">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <SortTh col="phone"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الهاتف</SortTh>
                <SortTh col="region"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>المنطقة</SortTh>
                <SortTh col="subscriptionDate" sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>تاريخ الاشتراك</SortTh>
                <SortTh col="booked"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-blue-700">ساعات محجوزة</SortTh>
                <SortTh col="consumed"  sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-indigo-700">ساعات تمت</SortTh>
                <SortTh col="total"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort}>الاشتراك</SortTh>
                <SortTh col="paid"      sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-green-700">المدفوع</SortTh>
                <SortTh col="remaining" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="text-red-600">المتبقي</SortTh>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginated.map(r => (
                <tr key={r._id} className={`hover:bg-slate-50 transition-colors ${r.remainingAmount > 0 ? "border-r-2 border-r-red-300" : ""}`}>
                  <td className="p-4 font-bold text-slate-800" dir="ltr">{r.phone}</td>
                  <td className="p-4"><span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded">{r.region}</span></td>
                  <td className="p-4 text-slate-500 text-xs font-bold">{r.subscriptionDate ? new Date(r.subscriptionDate).toLocaleDateString("en-US") : "—"}</td>
                  <td className="p-4 font-black text-blue-600 bg-blue-50/20">
                    {r.bookedHours} <span className="text-[10px] font-normal text-slate-400">ساعة</span>
                    <HoursNote total={r.bookedHours} breakdown={r.renewalBreakdown} />
                  </td>
                  <td className="p-4 font-black text-indigo-600">{r.consumedHours} <span className="text-[10px] font-normal text-slate-400">ساعة</span></td>
                  <td className="p-4 font-black text-slate-700">
                    {r.totalAmount.toLocaleString("en-US")} <span className="text-[10px] font-normal">د.ك</span>
                    <AmountNote total={r.totalAmount} breakdown={r.renewalBreakdown} />
                  </td>
                  <td className="p-4 font-black text-green-600 bg-green-50/20">
                    {r.paidAmount.toLocaleString("en-US")} <span className="text-[10px] font-normal">د.ك</span>
                  </td>
                  <td className={`p-4 font-black ${r.remainingAmount > 0 ? "text-red-600 bg-red-50/20" : "text-slate-400"}`}>
                    {r.remainingAmount > 0 ? <>{r.remainingAmount.toLocaleString("en-US")} <span className="text-[10px] font-normal">د.ك</span></> : "✓"}
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && <tr><td colSpan="8" className="p-12 text-slate-400 text-center"><div className="text-4xl mb-3 opacity-20">📋</div>لا توجد نتائج.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination total={filtered.length} page={page} perPage={perPage} onPage={setPage} />
      </div>
    </div>
  );
}
