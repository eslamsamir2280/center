import { useState, useEffect, useRef, useCallback } from "react";
import Select from "react-select";
import * as XLSX from "xlsx";

// دالة مساعدة لتوحيد تنسيق التواريخ (يوم-شهر-سنة)
function formatDate(input) {
  if (!input) return "—";
  const d = new Date(input);
  if (isNaN(d.getTime())) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

const rsStyles = (accent = "#6366f1") => ({
  control: (base, state) => ({
    ...base,
    direction: "rtl",
    borderRadius: 12,
    border: `1.5px solid ${state.isFocused ? accent : "#e2e8f0"}`,
    boxShadow: state.isFocused ? `0 0 0 3px ${accent}22` : "none",
    background: state.isDisabled ? "#f1f5f9" : "#f8fafc",
    minHeight: 44,
    fontSize: 14,
    fontFamily: "inherit",
    cursor: state.isDisabled ? "not-allowed" : "pointer",
    "&:hover": { borderColor: state.isFocused ? accent : "#cbd5e1" },
  }),
  menu: (base) => ({
    ...base,
    borderRadius: 14,
    border: "1.5px solid #e2e8f0",
    boxShadow: "0 20px 50px -10px rgba(15,23,42,0.18)",
    overflow: "hidden",
    zIndex: 99999,
    direction: "rtl",
    fontFamily: "inherit",
  }),
  menuPortal: (base) => ({ ...base, zIndex: 99999 }),
  option: (base, state) => ({
    ...base,
    direction: "rtl",
    fontSize: 13,
    fontWeight: state.isSelected ? 700 : 500,
    background: state.isSelected
      ? "#eef2ff"
      : state.isFocused
        ? "#f8fafc"
        : "transparent",
    color: state.isSelected ? "#4338ca" : "#334155",
    cursor: "pointer",
    padding: "10px 14px",
  }),
  singleValue: (base) => ({ ...base, color: "#1e293b", fontWeight: 600 }),
  placeholder: (base) => ({ ...base, color: "#94a3b8", fontWeight: 400 }),
  input: (base) => ({ ...base, direction: "rtl", fontFamily: "inherit" }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base,
    color: "#94a3b8",
    transition: "transform .2s",
    transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "none",
    padding: "0 8px",
  }),
  clearIndicator: (base) => ({
    ...base,
    color: "#94a3b8",
    cursor: "pointer",
    padding: "0 4px",
  }),
  noOptionsMessage: (base) => ({
    ...base,
    fontSize: 13,
    color: "#94a3b8",
    direction: "rtl",
  }),
});

function RS({
  options,
  value,
  onChange,
  placeholder = "اختر...",
  isDisabled = false,
  isClearable = false,
  accent = "#6366f1",
}) {
  const selected = options.find((o) => o.value === value) || null;
  return (
    <Select
      options={options}
      value={selected}
      onChange={(opt) => onChange(opt ? opt.value : "")}
      placeholder={placeholder}
      isDisabled={isDisabled}
      isClearable={isClearable}
      isSearchable
      isRtl
      menuPortalTarget={typeof document !== "undefined" ? document.body : null}
      menuPosition="fixed"
      styles={rsStyles(accent)}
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
    <th
      className={
        "p-3 whitespace-nowrap cursor-pointer select-none " + className
      }
      onClick={() => onSort(col)}
      style={{ userSelect: "none" }}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        <span
          style={{
            fontSize: 9,
            opacity: active ? 1 : 0.3,
            color: active ? "#6366f1" : "#64748b",
          }}
        >
          {active ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
}

function HoursNote({ total, breakdown = [] }) {
  if (!breakdown || breakdown.length === 0) return null;
  const renewedHours = breakdown.reduce((s, r) => s + (r.newHours || 0), 0);
  const originalHours = Math.max(0, total - renewedHours);
  return (
    <div className="text-[11px] font-black mt-1 flex items-center justify-center gap-1 bg-slate-100 px-2 py-0.5 rounded-lg w-fit mx-auto border border-slate-200">
      <span className="text-slate-500">{originalHours}</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600">
          +{r.newHours}
        </span>
      ))}
    </div>
  );
}

function AmountNote({ total, breakdown = [] }) {
  if (!breakdown || breakdown.length === 0) return null;
  const renewedAmount = breakdown.reduce((s, r) => s + (r.newAmount || 0), 0);
  const originalAmount = Math.max(0, total - renewedAmount);
  return (
    <div className="text-[11px] font-black mt-1 flex items-center justify-center gap-1 bg-slate-100 px-2 py-0.5 rounded-lg w-fit mx-auto border border-slate-200">
      <span className="text-slate-500">{originalAmount}</span>
      {breakdown.map((r, i) => (
        <span key={i} className="text-teal-600">
          +{r.newAmount}
        </span>
      ))}
    </div>
  );
}

function Pagination({ total, page, perPage, onPage }) {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200 gap-4">
      <p className="text-xs font-bold text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
        عرض{" "}
        <span className="text-blue-600 text-sm">
          {Math.min((page - 1) * perPage + 1, total)}
        </span>{" "}
        -{" "}
        <span className="text-blue-600 text-sm">
          {Math.min(page * perPage, total)}
        </span>{" "}
        من <span className="text-blue-600 text-sm">{total}</span>
      </p>
      <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
        <button
          onClick={() => onPage(1)}
          disabled={page === 1}
          className="px-3 py-1.5 text-xs font-black rounded-xl text-slate-400 disabled:opacity-30 hover:bg-slate-100 hover:text-slate-700 transition-all"
        >
          «
        </button>
        <button
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className="px-3 py-1.5 text-xs font-black rounded-xl text-slate-400 disabled:opacity-30 hover:bg-slate-100 hover:text-slate-700 transition-all"
        >
          ‹
        </button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let p =
            page <= 3
              ? i + 1
              : page >= totalPages - 2
                ? totalPages - 4 + i
                : page - 2 + i;
          if (p < 1 || p > totalPages) return null;
          return (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`w-9 h-9 flex items-center justify-center text-sm font-black rounded-xl transition-all ${p === page ? "bg-blue-600 text-white shadow-md scale-105" : "text-slate-600 hover:bg-blue-50 hover:text-blue-600"}`}
            >
              {p}
            </button>
          );
        })}
        <button
          onClick={() => onPage(page + 1)}
          disabled={page === totalPages}
          className="px-3 py-1.5 text-xs font-black rounded-xl text-slate-400 disabled:opacity-30 hover:bg-slate-100 hover:text-slate-700 transition-all"
        >
          ›
        </button>
        <button
          onClick={() => onPage(totalPages)}
          disabled={page === totalPages}
          className="px-3 py-1.5 text-xs font-black rounded-xl text-slate-400 disabled:opacity-30 hover:bg-slate-100 hover:text-slate-700 transition-all"
        >
          »
        </button>
      </div>
    </div>
  );
}

export default function SubscriptionsList({ setActiveTab }) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [setupData, setSetupData] = useState({
    regions: [],
    years: [],
    subjects: [],
    teachers: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);

  const [selectedSub, setSelectedSub] = useState(null);
  const [subRenewals, setSubRenewals] = useState([]);
  const [subReceipts, setSubReceipts] = useState([]);
  const [financialAccounts, setFinancialAccounts] = useState([]);

  const [currentTab, setCurrentTab] = useState("الكل");

  const [sortKey, setSortKey] = useState("serial");
  const [sortDir, setSortDir] = useState("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTeacher, setFilterTeacher] = useState("");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState("");
  const [filterDebtStatus, setFilterDebtStatus] = useState("الكل");
  const [filterRegion, setFilterRegion] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [subPerPage, setSubPerPage] = useState(25);

  const defaultCols = [
    "serial",
    "ref",
    "user",
    "date",
    "phone",
    "region",
    "teacher",
    "subject",
    "grade",
    "status",
    "hours",
    "consumed",
    "remainingHours",
    "renewals",
    "total",
    "paid",
    "remaining",
    "dueDate",
    "method",
    "notes",
    "lastModified",
    "actions",
  ];
  const colLabels = {
    serial: "م",
    ref: "المرجع",
    user: "المستخدم",
    date: "تاريخ الاشتراك",
    phone: "رقم الهاتف",
    region: "المنطقة",
    teacher: "المعلم",
    subject: "المادة",
    grade: "الصف",
    status: "الحالة",
    hours: "محجوز",
    consumed: "تم",
    remainingHours: "متبقي ساعات",
    renewals: "التجديدات",
    total: "الاشتراك",
    paid: "المدفوع",
    remaining: "المتبقي",
    dueDate: "تاريخ المتبقي",
    method: "طريقة الدفع",
    notes: "ملاحظات",
    lastModified: "آخر تعديل",
    actions: "إجراءات",
  };
  const [visibleCols, setVisibleCols] = useState(() => {
    try {
      const saved = localStorage.getItem("subs_cols");
      return saved ? JSON.parse(saved) : defaultCols;
    } catch {
      return defaultCols;
    }
  });
  const [showColSettings, setShowColSettings] = useState(false);

  const toggleCol = (col) => {
    const next = visibleCols.includes(col)
      ? visibleCols.filter((c) => c !== col)
      : [...visibleCols, col];
    setVisibleCols(next);
    localStorage.setItem("subs_cols", JSON.stringify(next));
  };
  const show = (col) => visibleCols.includes(col);

  const [receiptModal, setReceiptModal] = useState(null);
  const [receiptForm, setReceiptForm] = useState({
    amountNow: "",
    scheduleAmount: "",
    scheduleDueDate: "",
    paymentMethod: "",
    date: new Date().toISOString().split("T")[0],
    statement: "",
  });

  const [editReceiptModal, setEditReceiptModal] = useState(null);
  const [editReceiptForm, setEditReceiptForm] = useState({
    amount: "",
    paymentMethod: "",
    date: "",
    statement: "",
  });

  const [refundModal, setRefundModal] = useState(null);
  const [refundForm, setRefundForm] = useState({
    teacherIndex: 0,
    hoursToRefund: "",
    manualAmount: "",
    paymentMethod: "",
    date: new Date().toISOString().split("T")[0],
    statement: "",
    cancelSubscription: false,
  });
  const [renewModal, setRenewModal] = useState(null);
  const [renewForm, setRenewForm] = useState({
    teacherIndex: 0,
    newTeacherName: "",
    newHours: "",
    newAmount: "",
    paidNow: "",
    remainingDueDate: "",
    paymentMethod: "",
    date: new Date().toISOString().split("T")[0],
    renewalDate: new Date().toISOString().split("T")[0],
    statement: "",
  });
  const [importModal, setImportModal] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const [importResult, setImportResult] = useState(null);

  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [originalEditForm, setOriginalEditForm] = useState(null);
  const [editReceipts, setEditReceipts] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subsData, regs, yrs, subs, tchs, accounts, renewals] =
        await Promise.all([
          fetch("/api/subscriptions").then((r) => r.json()),
          fetch("/api/settings/regions").then((r) => r.json()),
          fetch("/api/settings/academic-years").then((r) => r.json()),
          fetch("/api/settings/subjects").then((r) => r.json()),
          fetch("/api/settings/teachers").then((r) => r.json()),
          fetch("/api/settings/financial-accounts").then((r) => r.json()),
          fetch("/api/renewals")
            .then((r) => r.json())
            .catch(() => []),
        ]);
      const renewalMap = {};
      (renewals || []).forEach((r) => {
        if (!renewalMap[r.phone]) renewalMap[r.phone] = [];
        renewalMap[r.phone].push({
          newHours: r.newHours,
          newAmount: r.newAmount,
          date: r.date,
        });
      });
      const sorted = (subsData || [])
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        .map((s) => ({ ...s, renewalBreakdown: renewalMap[s.phone] || [] }));
      setSubscriptions(sorted);
      setSetupData({
        regions: regs || [],
        years: yrs || [],
        subjects: subs || [],
        teachers: tchs || [],
      });
      setFinancialAccounts(accounts || []);

      if (selectedSub) {
        const updatedSub = sorted.find((s) => s._id === selectedSub._id);
        if (updatedSub) setSelectedSub(updatedSub);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchSelectedSubReceipts = async () => {
    if (!selectedSub) return;
    try {
      const all = await fetch("/api/receipts").then((r) => r.json());
      setSubReceipts(
        all.filter(
          (r) =>
            r.subscription?._id === selectedSub._id ||
            r.subscription === selectedSub._id,
        ),
      );
    } catch {
      setSubReceipts([]);
    }
  };

  useEffect(() => {
    if (!selectedSub) {
      setSubRenewals([]);
      setSubReceipts([]);
      return;
    }
    fetch(`/api/renewals?phone=${encodeURIComponent(selectedSub.phone)}`)
      .then((r) => r.json())
      .then((data) => setSubRenewals(Array.isArray(data) ? data : []))
      .catch(() => setSubRenewals([]));
    fetchSelectedSubReceipts();
  }, [selectedSub?._id]);

  const handleSort = (col) => {
    if (sortKey === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  const changeStatus = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/subscriptions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchData();
      else alert("خطأ أثناء تحديث الحالة");
    } catch {
      alert("خطأ في الاتصال بالسيرفر");
    }
  };

  const handleBulkStatusChange = async (newStatus) => {
    if (
      !window.confirm(
        `⚠️ سيتم تغيير حالة ${selectedIds.length} اشتراك إلى (${newStatus}). متأكد؟`,
      )
    )
      return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/subscriptions/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        });
      }
      setSelectedIds([]);
      fetchData();
      alert("✅ تم نقل الاشتراكات المحددة بنجاح");
    } catch {
      alert("حدث خطأ أثناء التحديث الجماعي");
      setLoading(false);
    }
  };

  const uniqueTeachers = [
    ...new Set(
      subscriptions
        .flatMap((s) => s.teachersDetails.map((t) => t.teacherName))
        .filter(Boolean),
    ),
  ];
  const uniquePaymentMethods = [
    ...new Set(subscriptions.map((s) => s.paymentMethod).filter(Boolean)),
  ];
  const uniqueRegions = [
    ...new Set(subscriptions.map((s) => s.region).filter(Boolean)),
  ];

  const getEffectiveStatus = (sub) => {
    const totalHours =
      sub.teachersDetails?.reduce((s, t) => s + (t.hours || 0), 0) || 0;
    const totalConsumed =
      sub.teachersDetails?.reduce((s, t) => s + (t.consumedHours || 0), 0) || 0;
    const isFinished = totalHours > 0 && totalHours - totalConsumed <= 0;

    let effectiveStatus = sub.status || "نشط";
    if (effectiveStatus !== "ملغي" && effectiveStatus !== "VIP" && isFinished) {
      effectiveStatus = "منتهي";
    }
    return effectiveStatus;
  };

  const filteredSubscriptions = subscriptions.filter((sub) => {
    const subId6 = (sub._id || "").toString().slice(-6);
    const globalSerialStr = (
      subscriptions.findIndex((s) => s._id === sub._id) + 1
    ).toString();
    
    // ✅ تم إضافة البحث في الملاحظات هنا (sub.notes?.includes(searchTerm))
    const matchSearch =
      !searchTerm ||
      sub.phone?.includes(searchTerm) ||
      sub.region?.includes(searchTerm) ||
      sub.notes?.includes(searchTerm) || 
      sub.teachersDetails?.some((t) => t.teacherName?.includes(searchTerm)) ||
      subId6.includes(searchTerm) ||
      globalSerialStr === searchTerm.trim();

    const effectiveStatus = getEffectiveStatus(sub);
    const matchStatus =
      currentTab === "الكل" ? true : effectiveStatus === currentTab;

    const matchTeacher =
      !filterTeacher ||
      sub.teachersDetails?.some((t) => t.teacherName === filterTeacher);
    const matchMethod =
      !filterPaymentMethod || sub.paymentMethod === filterPaymentMethod;
    const matchDebt =
      filterDebtStatus === "الكل"
        ? true
        : filterDebtStatus === "مدفوع"
          ? sub.remainingAmount <= 0
          : sub.remainingAmount > 0;
    const matchRegion = !filterRegion || sub.region === filterRegion;
    const subDate = sub.subscriptionDate
      ? new Date(sub.subscriptionDate)
      : null;
    const matchFrom =
      !filterDateFrom || (subDate && subDate >= new Date(filterDateFrom));
    const matchTo =
      !filterDateTo ||
      (subDate && subDate <= new Date(filterDateTo + "T23:59:59"));
    return (
      matchSearch &&
      matchStatus &&
      matchTeacher &&
      matchMethod &&
      matchRegion &&
      matchFrom &&
      matchTo &&
      matchDebt
    );
  });

  const sortedSubscriptions = [...filteredSubscriptions].sort((a, b) => {
    let aVal, bVal;
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortKey) {
      case "serial":
        aVal = subscriptions.findIndex((s) => s._id === a._id);
        bVal = subscriptions.findIndex((s) => s._id === b._id);
        break;
      case "date":
        aVal = new Date(a.subscriptionDate || 0);
        bVal = new Date(b.subscriptionDate || 0);
        break;
      case "phone":
        aVal = a.phone || "";
        bVal = b.phone || "";
        break;
      case "region":
        aVal = a.region || "";
        bVal = b.region || "";
        break;
      case "teacher":
        aVal = a.teachersDetails?.[0]?.teacherName || "";
        bVal = b.teachersDetails?.[0]?.teacherName || "";
        break;
      case "subject":
        aVal = a.teachersDetails?.[0]?.subject || "";
        bVal = b.teachersDetails?.[0]?.subject || "";
        break;
      case "grade":
        aVal = a.grade || "";
        bVal = b.grade || "";
        break;
      case "status":
        aVal = getEffectiveStatus(a);
        bVal = getEffectiveStatus(b);
        break;
      case "hours":
        aVal = a.teachersDetails?.reduce((s, t) => s + (t.hours || 0), 0) || 0;
        bVal = b.teachersDetails?.reduce((s, t) => s + (t.hours || 0), 0) || 0;
        break;
      case "consumed":
        aVal =
          a.teachersDetails?.reduce((s, t) => s + (t.consumedHours || 0), 0) ||
          0;
        bVal =
          b.teachersDetails?.reduce((s, t) => s + (t.consumedHours || 0), 0) ||
          0;
        break;
      case "total":
        aVal = a.totalAmount || 0;
        bVal = b.totalAmount || 0;
        break;
      case "paid":
        aVal = a.paidAmount || 0;
        bVal = b.paidAmount || 0;
        break;
      case "remainingHours":
        aVal =
          (a.teachersDetails?.reduce((s, t) => s + (t.hours || 0), 0) || 0) -
          (a.teachersDetails?.reduce((s, t) => s + (t.consumedHours || 0), 0) ||
            0);
        bVal =
          (b.teachersDetails?.reduce((s, t) => s + (t.hours || 0), 0) || 0) -
          (b.teachersDetails?.reduce((s, t) => s + (t.consumedHours || 0), 0) ||
            0);
        break;
      case "remaining":
        aVal = a.remainingAmount || 0;
        bVal = b.remainingAmount || 0;
        break;
      case "renewals":
        aVal =
          a.teachersDetails?.reduce(
            (m, t) => Math.max(m, (t.renewalsCount || 1) - 1),
            0,
          ) || 0;
        bVal =
          b.teachersDetails?.reduce(
            (m, t) => Math.max(m, (t.renewalsCount || 1) - 1),
            0,
          ) || 0;
        break;
      case "dueDate":
        aVal = new Date(a.remainingDueDate || 0);
        bVal = new Date(b.remainingDueDate || 0);
        break;
      case "method":
        aVal = a.paymentMethod || "";
        bVal = b.paymentMethod || "";
        break;
      default:
        return 0;
    }
    if (typeof aVal === "string") return aVal.localeCompare(bVal, "ar") * dir;
    if (aVal < bVal) return -1 * dir;
    if (aVal > bVal) return 1 * dir;
    return 0;
  });

  const paginatedSubscriptions = sortedSubscriptions.slice(
    (page - 1) * subPerPage,
    page * subPerPage,
  );

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedSubscriptions.length)
      setSelectedIds([]);
    else setSelectedIds(paginatedSubscriptions.map((s) => s._id));
  };
  const toggleSelect = (id) => {
    if (selectedIds.includes(id))
      setSelectedIds(selectedIds.filter((i) => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const handleDeleteSub = async (sub) => {
    if (
      !window.confirm(
        `⚠️ حذف اشتراك ${sub.phone}؟\nسيتم حذف كل السندات والحصص والمرتجعات نهائياً.`,
      )
    )
      return;
    try {
      const res = await fetch(`/api/subscriptions/${sub._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        alert("✅ تم الحذف");
        fetchData();
      } else {
        const d = await res.json();
        alert(d.message || "خطأ");
      }
    } catch {
      alert("خطأ في الاتصال");
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `⚠️ سيتم حذف ${selectedIds.length} اشتراك نهائياً بكل بياناتهم (حصص، سندات، مرتجعات). متأكد؟`,
      )
    )
      return;
    setLoading(true);
    try {
      for (const id of selectedIds) {
        await fetch(`/api/subscriptions/${id}`, { method: "DELETE" });
      }
      setSelectedIds([]);
      fetchData();
      alert("✅ تم الحذف الجماعي بنجاح");
    } catch {
      alert("حدث خطأ أثناء الحذف");
      setLoading(false);
    }
  };

  const handleDetailsReceiptDelete = async (r) => {
    if (
      !window.confirm(
        `حذف سند بمبلغ ${r.amount} د.ك؟ سيؤثر ذلك على رصيد العميل.`,
      )
    )
      return;
    try {
      const res = await fetch(`/api/receipts/${r._id}`, { method: "DELETE" });
      if (res.ok) {
        alert("تم حذف السند بنجاح");
        await fetchData();
        if (selectedSub) fetchSelectedSubReceipts();
        if (editModal && editForm) {
          const allRec = await fetch("/api/receipts").then((res) => res.json());
          setEditReceipts(
            allRec.filter(
              (x) =>
                x.subscription?._id === editForm._id ||
                x.subscription === editForm._id,
            ),
          );
          const allSubs = await fetch("/api/subscriptions").then((res) =>
            res.json(),
          );
          const updatedSub = allSubs.find((s) => s._id === editForm._id);
          if (updatedSub) {
            setEditForm((prev) => ({
              ...prev,
              teachersDetails: updatedSub.teachersDetails,
            }));
            setOriginalEditForm((prev) => ({
              ...prev,
              teachersDetails: updatedSub.teachersDetails,
            }));
          }
        }
      }
    } catch {
      alert("خطأ في الاتصال");
    }
  };

  const handleDetailsReceiptEdit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/receipts/${editReceiptModal._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editReceiptForm,
          amount: Number(editReceiptForm.amount),
        }),
      });
      if (res.ok) {
        alert("✅ تم تعديل السند بنجاح وتحديث حساب العميل");
        setEditReceiptModal(null);
        await fetchData();
        if (selectedSub) fetchSelectedSubReceipts();
        if (editModal && editForm) {
          const allRec = await fetch("/api/receipts").then((res) => res.json());
          setEditReceipts(
            allRec.filter(
              (x) =>
                x.subscription?._id === editForm._id ||
                x.subscription === editForm._id,
            ),
          );
          const allSubs = await fetch("/api/subscriptions").then((res) =>
            res.json(),
          );
          const updatedSub = allSubs.find((s) => s._id === editForm._id);
          if (updatedSub) {
            setEditForm((prev) => ({
              ...prev,
              teachersDetails: updatedSub.teachersDetails,
            }));
            setOriginalEditForm((prev) => ({
              ...prev,
              teachersDetails: updatedSub.teachersDetails,
            }));
          }
        }
      } else {
        alert("خطأ في التعديل");
      }
    } catch {
      alert("خطأ");
    }
  };

  const handleReceiptSubmit = async (e) => {
    e.preventDefault();
    const amountNow = Number(receiptForm.amountNow) || 0;
    const scheduleAmt = Number(receiptForm.scheduleAmount) || 0;
    if (amountNow <= 0) {
      alert("أدخل المبلغ المدفوع الآن");
      return;
    }
    const res = await fetch("/api/receipts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: receiptModal._id,
        phone: receiptModal.phone,
        amount: amountNow,
        paymentMethod: receiptForm.paymentMethod,
        date: receiptForm.date,
        statement: receiptForm.statement || "سداد دفعة",
      }),
    });
    if (!res.ok) {
      alert("خطأ أثناء السداد");
      return;
    }
    if (scheduleAmt > 0 && receiptForm.scheduleDueDate) {
      await fetch(`/api/subscriptions/${receiptModal._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remainingDueDate: receiptForm.scheduleDueDate }),
      });
    }
    alert(
      `تم السداد! المدفوع الآن: ${amountNow} د.ك${scheduleAmt > 0 ? ` | مجدول: ${scheduleAmt} د.ك في ${receiptForm.scheduleDueDate}` : ""}`,
    );
    setReceiptModal(null);
    fetchData();
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: refundModal._id,
        phone: refundModal.phone,
        teacherIndex: Number(refundForm.teacherIndex),
        hoursToRefund: Number(refundForm.hoursToRefund),
        manualAmount:
          refundForm.manualAmount !== ""
            ? Number(refundForm.manualAmount)
            : undefined,
        paymentMethod: refundForm.paymentMethod,
        date: refundForm.date,
        statement: refundForm.statement,
        cancelSubscription: refundForm.cancelSubscription,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      alert(data.message);
      setRefundModal(null);
      fetchData();
    } else alert(data.message || "خطأ أثناء المرتجع");
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/subscriptions/${renewModal._id}/renew`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...renewForm,
        renewalDate:
          renewForm.renewalDate || new Date().toISOString().split("T")[0],
      }),
    });
    if (res.ok) {
      alert("تم التجديد بنجاح!");
      setRenewModal(null);
      fetchData();
    } else alert("خطأ أثناء التجديد");
  };

  const openEditModal = async (sub) => {
    const formData = {
      _id: sub._id,
      phone: sub.phone,
      region: sub.region,
      grade: sub.grade,
      status: sub.status || "نشط",
      subscriptionDate: sub.subscriptionDate
        ? new Date(sub.subscriptionDate).toISOString().split("T")[0]
        : "",
      remainingDueDate: sub.remainingDueDate
        ? new Date(sub.remainingDueDate).toISOString().split("T")[0]
        : "",
      paymentMethod: sub.paymentMethod || "",
      notes: sub.notes || "",
      teachersDetails: JSON.parse(JSON.stringify(sub.teachersDetails)),
    };
    setEditForm(formData);
    setOriginalEditForm(JSON.parse(JSON.stringify(formData)));
    setEditModal(true);
    try {
      const all = await fetch("/api/receipts").then((r) => r.json());
      setEditReceipts(
        all.filter(
          (r) => r.subscription?._id === sub._id || r.subscription === sub._id,
        ),
      );
    } catch {
      setEditReceipts([]);
    }
  };

  const isEditDirty = () => {
    if (!editForm || !originalEditForm) return false;
    const simpleFields = [
      "phone",
      "region",
      "grade",
      "status",
      "subscriptionDate",
      "remainingDueDate",
      "paymentMethod",
      "notes",
    ];
    for (const f of simpleFields)
      if (String(editForm[f] || "") !== String(originalEditForm[f] || ""))
        return true;
    return (
      JSON.stringify(editForm.teachersDetails || []) !==
      JSON.stringify(originalEditForm.teachersDetails || [])
    );
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/subscriptions/${editForm._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      alert("تم التعديل بنجاح!");
      setEditModal(false);
      fetchData();
    } else alert("خطأ أثناء التعديل");
  };

  const inputStyle =
    "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all";

  if (loading)
    return (
      <div className="flex justify-center py-20">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );

  const renewRemaining =
    (Number(renewForm.newAmount) || 0) - (Number(renewForm.paidNow) || 0);

  // ===================== DETAILS VIEW =====================
  if (selectedSub) {
    const detailTotalHours = selectedSub.teachersDetails.reduce(
      (s, t) => s + (t.hours || 0),
      0,
    );
    const effectiveStatus = getEffectiveStatus(selectedSub);

    return (
      <div className="max-w-6xl mx-auto space-y-6 p-2 sm:p-0">
        <div className="flex gap-4 justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <button
            onClick={() => setSelectedSub(null)}
            className="bg-slate-100 text-slate-700 px-6 py-2.5 rounded-xl font-bold hover:bg-slate-200"
          >
            ← العودة
          </button>
          <div className="flex items-center gap-3">
            <span dir="ltr" className="font-black text-slate-700">
              {selectedSub.phone}
            </span>
            <span
              className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                effectiveStatus === "ملغي"
                  ? "bg-red-50 text-red-600 border-red-200"
                  : effectiveStatus === "VIP"
                    ? "bg-amber-50 text-amber-600 border-amber-200"
                    : effectiveStatus === "منتهي"
                      ? "bg-slate-100 text-slate-600 border-slate-300"
                      : "bg-blue-50 text-blue-600 border-blue-100"
              }`}
            >
              {effectiveStatus}
            </span>
          </div>
        </div>

        {/* الإجماليات */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <DetailCard
            label="إجمالي الساعات"
            value={detailTotalHours}
            color="purple"
            isHours={true}
          />
          <DetailCard
            label="الإجمالي المالي"
            value={selectedSub.totalAmount}
            color="blue"
          />
          <DetailCard
            label="المدفوع"
            value={selectedSub.paidAmount}
            color="green"
          />
          <DetailCard
            label="المتبقي"
            value={selectedSub.remainingAmount}
            color="red"
          />
        </div>

        {/* سجل سندات القبض الخاص بالاشتراك والتجديدات */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
          <div className="bg-slate-50 px-5 py-4 border-b flex justify-between items-center flex-wrap gap-2">
            <div>
              <h4 className="font-black text-slate-800 text-lg">
                💰 سندات القبض
              </h4>
            </div>
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
              {subReceipts.length} سند مسجل
            </span>
          </div>
          {subReceipts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-center">
                <thead className="bg-white border-b text-slate-500 text-xs">
                  <tr>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">المبلغ</th>
                    <th className="p-3">الحساب</th>
                    <th className="p-3 text-right">البيان</th>
                    <th className="p-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subReceipts.map((r) => (
                    <tr
                      key={r._id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-3 font-bold">
                        {formatDate(r.date)}
                      </td>
                      <td className="p-3 font-black text-green-600">
                        {r.amount} د.ك
                      </td>
                      <td className="p-3 text-xs">
                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full font-bold">
                          {r.paymentMethod}
                        </span>
                      </td>
                      <td className="p-3 text-right text-xs text-slate-600 max-w-[200px] truncate">
                        {r.statement}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1.5 justify-center">
                          <button
                            onClick={() => {
                              setEditReceiptModal(r);
                              setEditReceiptForm({
                                amount: r.amount,
                                paymentMethod: r.paymentMethod,
                                date: new Date(r.date)
                                  .toISOString()
                                  .split("T")[0],
                                statement: r.statement || "",
                              });
                            }}
                            className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-600 hover:text-white transition-colors"
                          >
                            تعديل ✏️
                          </button>
                          <button
                            onClick={() => handleDetailsReceiptDelete(r)}
                            className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-600 hover:text-white transition-colors"
                          >
                            حذف 🗑
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* ✅ إضافة الإجمالي هنا */}
                <tfoot className="bg-emerald-50 border-t-2 border-emerald-200">
                  <tr>
                    <td className="p-3 font-black text-emerald-800 text-right">إجمالي المقبوضات</td>
                    <td className="p-3 font-black text-emerald-700 text-base">{subReceipts.reduce((sum, r) => sum + Number(r.amount || 0), 0)} د.ك</td>
                    <td colSpan="3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="p-8 text-center text-slate-400 font-bold">
              لا توجد سندات مسجلة.
            </p>
          )}
        </div>

        {/* المواد والمعلمين */}
        {selectedSub.teachersDetails.map((t, i) => {
          const teacherRenewals = subRenewals.filter(
            (r) => r.teacherName === t.teacherName && r.subject === t.subject,
          );
          return (
            <div
              key={i}
              className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
            >
              <div className="bg-slate-50 px-5 py-3 border-b flex justify-between items-center flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-black text-slate-800">
                    أ. {t.teacherName}
                  </span>
                  <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-lg text-xs font-bold">
                    {t.subject}
                  </span>
                  {t.renewalsCount > 1 && (
                    <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs font-black">
                      🔄 {t.renewalsCount - 1} تجديد
                    </span>
                  )}
                </div>
                <div className="flex gap-4 text-xs bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <span className="text-slate-500">
                    محجوز:{" "}
                    <span className="font-black text-blue-600">{t.hours}</span>
                  </span>
                  <span className="text-slate-500">
                    تم:{" "}
                    <span className="font-black text-green-600">
                      {t.consumedHours || 0}
                    </span>
                  </span>
                  <span className="text-slate-500">
                    متبقي:{" "}
                    <span className="font-black text-amber-600">
                      {t.actualRemainingHours ??
                        t.hours - (t.consumedHours || 0)}
                    </span>
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-center">
                  <thead className="bg-white border-b text-slate-500 text-xs">
                    <tr>
                      <th className="p-3">النوع</th>
                      <th className="p-3">التاريخ</th>
                      <th className="p-3 text-amber-600">ساعات مضافة</th>
                      <th className="p-3 text-blue-600">المبلغ</th>
                      <th className="p-3 text-green-600">المدفوع</th>
                      <th className="p-3 text-red-500">المتبقي</th>
                      <th className="p-3 text-red-400 text-xs">
                        تاريخ سداد المتبقي
                      </th>
                      <th className="p-3">طريقة الدفع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/50 hover:bg-slate-50">
                      <td className="p-3">
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-lg text-xs font-black">
                          الاشتراك
                        </span>
                      </td>
                      <td className="p-3 font-bold text-slate-600">
                        {formatDate(selectedSub.subscriptionDate)}
                      </td>
                      <td className="p-3 font-black text-amber-600">
                        {teacherRenewals.length > 0
                          ? t.hours -
                            teacherRenewals.reduce(
                              (s, r) => s + (r.newHours || 0),
                              0,
                            )
                          : t.hours}
                      </td>
                      <td className="p-3 font-black text-blue-600">
                        {(teacherRenewals.length > 0
                          ? t.amount -
                            teacherRenewals.reduce(
                              (s, r) => s + (r.newAmount || 0),
                              0,
                            )
                          : t.amount
                        ).toLocaleString("en-US")}{" "}
                        د.ك
                      </td>
                      <td className="p-3 font-black text-green-600">
                        {(teacherRenewals.length > 0
                          ? t.paidAmount -
                            teacherRenewals.reduce(
                              (s, r) => s + (r.paidNow || 0),
                              0,
                            )
                          : t.paidAmount
                        ).toLocaleString("en-US")}{" "}
                        د.ك
                      </td>
                      <td className="p-3">
                        {t.remainingAmount > 0 &&
                        teacherRenewals.length === 0 ? (
                          <span className="text-red-600 font-black">
                            {t.remainingAmount} د.ك
                          </span>
                        ) : (
                          <span className="text-slate-300 text-xs">—</span>
                        )}
                      </td>
                      <td className="p-3 text-xs">
                        {t.remainingAmount > 0 &&
                        teacherRenewals.length === 0 &&
                        selectedSub.remainingDueDate ? (
                          <span
                            className={`font-bold ${new Date(selectedSub.remainingDueDate) < new Date() ? "text-red-600" : "text-slate-500"}`}
                          >
                            {formatDate(selectedSub.remainingDueDate)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="p-3 text-xs text-slate-500">
                        {selectedSub.paymentMethod || "—"}
                      </td>
                    </tr>
                    {[...teacherRenewals].sort((a,b)=>new Date(a.date)-new Date(b.date)).map((r, ri) => (
                      <tr key={ri} className="bg-teal-50/30 hover:bg-teal-50">
                        <td className="p-3">
                          <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded-lg text-xs font-black">
                            {ri + 1}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-teal-700">
                          {formatDate(r.date)}
                        </td>
                        <td className="p-3 font-black text-amber-600">
                          +{r.newHours}
                        </td>
                        <td className="p-3 font-black text-blue-600">
                          {r.newAmount?.toLocaleString("en-US")} د.ك
                        </td>
                        <td className="p-3 font-black text-green-600">
                          {r.paidNow?.toLocaleString("en-US")} د.ك
                        </td>
                        <td className="p-3">
                          {r.remaining > 0 ? (
                            <span className="text-red-600 font-black">
                              {r.remaining} د.ك
                            </span>
                          ) : (
                            <span className="text-slate-300 text-xs">
                              خالص ✓
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-xs">
                          {r.remaining > 0 && r.remainingDueDate ? (
                            <span
                              className={`font-bold ${new Date(r.remainingDueDate) < new Date() ? "text-red-600" : "text-slate-500"}`}
                            >
                              {formatDate(r.remainingDueDate)}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="p-3 text-xs text-slate-500">
                          {r.paymentMethod || "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-emerald-50 border-t-2 border-emerald-200 font-black">
                      <td
                        className="p-3 text-right text-emerald-700"
                        colSpan="2"
                      >
                        الإجمالي
                      </td>
                      <td className="p-3 text-amber-700">{t.hours} ساعة</td>
                      <td className="p-3 text-blue-700">
                        {t.amount?.toLocaleString("en-US")} د.ك
                      </td>
                      <td className="p-3 text-green-700">
                        {t.paidAmount?.toLocaleString("en-US")} د.ك
                      </td>
                      <td className="p-3">
                        {t.remainingAmount > 0 ? (
                          <span className="text-red-700">
                            {t.remainingAmount} د.ك
                          </span>
                        ) : (
                          <span className="text-emerald-600">خالص ✓</span>
                        )}
                      </td>
                      <td className="p-3"></td>
                      <td className="p-3"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}

        {editReceiptModal && (
          <Modal
            isVisible={true}
            onClose={() => setEditReceiptModal(null)}
            title="✏️ تعديل بيانات السند"
          >
            <form onSubmit={handleDetailsReceiptEdit} className="space-y-4">
              <div className="bg-blue-50 text-blue-800 text-xs font-bold p-3 rounded-xl border border-blue-200 text-center">
                تعديل المبلغ سيحدث حسابات المشترك تلقائياً
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">
                    المبلغ (د.ك)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0.1"
                    value={editReceiptForm.amount}
                    onFocus={(e) => {
                      if (e.target.value == 0) {
                        setEditReceiptForm({ ...editReceiptForm, amount: "" });
                      } else e.target.select();
                    }}
                    onChange={(e) =>
                      setEditReceiptForm({
                        ...editReceiptForm,
                        amount: e.target.value,
                      })
                    }
                    className={inputStyle + " font-black text-blue-700"}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1 block">
                    التاريخ
                  </label>
                  <input
                    type="date"
                    required
                    value={editReceiptForm.date}
                    onChange={(e) =>
                      setEditReceiptForm({
                        ...editReceiptForm,
                        date: e.target.value,
                      })
                    }
                    className={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  الحساب
                </label>
                <RS
                  options={financialAccounts.map((a) => ({
                    value: a.name,
                    label: a.name,
                  }))}
                  value={editReceiptForm.paymentMethod}
                  onChange={(v) =>
                    setEditReceiptForm({ ...editReceiptForm, paymentMethod: v })
                  }
                  placeholder="اختر الحساب..."
                  accent="#3b82f6"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  البيان
                </label>
                <input
                  type="text"
                  value={editReceiptForm.statement}
                  onChange={(e) =>
                    setEditReceiptForm({
                      ...editReceiptForm,
                      statement: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg"
              >
                حفظ التعديلات ✓
              </button>
            </form>
          </Modal>
        )}
      </div>
    );
  }

  // ===================== MAIN LIST VIEW =====================
  return (
    <div className="w-full space-y-4 p-2 sm:p-0">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800">سجل الاشتراكات</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {subscriptions.length} إجمالي • {filteredSubscriptions.length} نتيجة
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {setActiveTab && (
            <button
              onClick={() => setActiveTab("form")}
              className="bg-blue-600 text-white font-bold py-2.5 px-5 rounded-xl hover:bg-blue-700 text-sm shadow-lg"
            >
              {" "}
              + اشتراك جديد
            </button>
          )}
          <button
            onClick={() => {
              const data = [];
              sortedSubscriptions.forEach((sub) => {
                const serial =
                  subscriptions.findIndex((s) => s._id === sub._id) + 1;
                sub.teachersDetails.forEach((t, tIdx) => {
                  data.push({
                    م: tIdx === 0 ? serial : "",
                    "رقم الهاتف": tIdx === 0 ? sub.phone : "",
                    المنطقة: tIdx === 0 ? sub.region : "",
                    الصف: tIdx === 0 ? sub.grade : "",
                    الحالة: tIdx === 0 ? sub.status || "نشط" : "",
                    "تاريخ الاشتراك":
                      tIdx === 0 ? formatDate(sub.subscriptionDate) : "",
                    المادة: t.subject,
                    المعلم: t.teacherName,
                    الساعات: t.hours,
                    المبلغ: t.amount,
                    المدفوع: t.paidAmount,
                    الإجمالي: tIdx === 0 ? sub.totalAmount : "",
                    "المدفوع الكلي": tIdx === 0 ? sub.paidAmount : "",
                    المتبقي: tIdx === 0 ? sub.remainingAmount : "",
                    "طريقة الدفع": tIdx === 0 ? sub.paymentMethod || "" : "",
                    "تاريخ المتبقي":
                      tIdx === 0
                        ? sub.remainingDueDate
                          ? formatDate(sub.remainingDueDate)
                          : ""
                        : "",
                    الملاحظات: tIdx === 0 ? sub.notes || "" : "",
                    "آخر تعديل": tIdx === 0 ? formatDate(sub.updatedAt) : "",
                    المُعدِّل:
                      tIdx === 0
                        ? sub.updatedBy || sub.createdBy || "النظام"
                        : "",
                  });
                });
              });
              const ws = XLSX.utils.json_to_sheet(data);
              if (!ws["!views"]) ws["!views"] = [];
              ws["!views"].push({ rightToLeft: true });
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "سجل الاشتراكات");
              XLSX.writeFile(wb, "Subscriptions_Data.xlsx");
            }}
            className="bg-green-50 text-green-700 font-bold py-2.5 px-4 rounded-xl border border-green-200 hover:bg-green-600 hover:text-white text-sm"
          >
            Excel 📊
          </button>
          <button
            onClick={() => {
              setImportModal(true);
              setImportRows([]);
              setImportErrors([]);
              setImportResult(null);
            }}
            className="bg-indigo-50 text-indigo-700 font-bold py-2.5 px-4 rounded-xl border border-indigo-200 hover:bg-indigo-600 hover:text-white text-sm"
          >
            استيراد 📥
          </button>
          <button
            onClick={() => setShowColSettings((v) => !v)}
            className="bg-slate-100 text-slate-600 font-bold py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-200 text-sm relative"
          >
            ⚙️ الأعمدة
            {showColSettings && (
              <div
                style={{
                  position: "absolute",
                  top: "110%",
                  left: 0,
                  zIndex: 9999,
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 16,
                  padding: 16,
                  boxShadow: "0 20px 40px -10px rgba(0,0,0,0.15)",
                  minWidth: 280,
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  textAlign: "right",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <p
                  style={{
                    gridColumn: "1/-1",
                    fontWeight: 800,
                    marginBottom: 4,
                    fontSize: 12,
                    color: "#64748b",
                  }}
                >
                  إظهار / إخفاء الأعمدة
                </p>
                {defaultCols.map((col) => (
                  <label
                    key={col}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      cursor: "pointer",
                      fontSize: 12,
                      fontWeight: 600,
                      color: visibleCols.includes(col) ? "#4f46e5" : "#94a3b8",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={visibleCols.includes(col)}
                      onChange={() => toggleCol(col)}
                      style={{ width: 14, height: 14, accentColor: "#6366f1" }}
                    />{" "}
                    {colLabels[col]}
                  </label>
                ))}
              </div>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm flex gap-2 overflow-x-auto mb-4 scrollbar-hide">
        {[
          { id: "الكل", label: "الكل 📋" },
          { id: "نشط", label: "المتاحة 🟢" },
          { id: "VIP", label: "VIP 🌟" },
          { id: "منتهي", label: "منتهية 🏁" },
          { id: "ملغي", label: "ملغية ❌" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setCurrentTab(t.id);
              setPage(1);
            }}
            className={`px-6 py-3 rounded-xl text-sm font-black whitespace-nowrap transition-all flex-1 ${currentTab === t.id ? "bg-blue-600 text-white shadow-lg scale-[1.02]" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="🔍 بحث في الملاحظات/رقم/منطقة..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="flex-1 min-w-[180px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400"
          />

          <select
            value={filterDebtStatus}
            onChange={(e) => {
              setFilterDebtStatus(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none"
          >
            <option value="الكل">💳 كل حالات الدفع</option>
            <option value="مدفوع">✅ مدفوع بالكامل</option>
            <option value="عليه">⚠️ عليه مبلغ</option>
          </select>
          <div style={{ minWidth: 150 }}>
            <RS
              options={[
                { value: "", label: "كل المناطق" },
                ...uniqueRegions.map((r) => ({ value: r, label: r })),
              ]}
              value={filterRegion}
              onChange={(v) => {
                setFilterRegion(v);
                setPage(1);
              }}
              placeholder="كل المناطق"
              isClearable
              accent="#6366f1"
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <RS
              options={[
                { value: "", label: "كل المعلمين" },
                ...uniqueTeachers.map((t) => ({ value: t, label: t })),
              ]}
              value={filterTeacher}
              onChange={(v) => {
                setFilterTeacher(v);
                setPage(1);
              }}
              placeholder="كل المعلمين"
              isClearable
              accent="#6366f1"
            />
          </div>
          <div style={{ minWidth: 150 }}>
            <RS
              options={[
                { value: "", label: "كل طرق الدفع" },
                ...uniquePaymentMethods.map((m) => ({ value: m, label: m })),
              ]}
              value={filterPaymentMethod}
              onChange={(v) => {
                setFilterPaymentMethod(v);
                setPage(1);
              }}
              placeholder="طريقة الدفع"
              isClearable
              accent="#6366f1"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-500">من:</label>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => {
                setFilterDateFrom(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-500">إلى:</label>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => {
                setFilterDateTo(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm outline-none"
            />
          </div>
          <select
            value={subPerPage}
            onChange={(e) => {
              setSubPerPage(Number(e.target.value));
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm outline-none"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} / صفحة
              </option>
            ))}
          </select>
          {(searchTerm ||
            filterDebtStatus !== "الكل" ||
            filterTeacher ||
            filterPaymentMethod ||
            filterRegion ||
            filterDateFrom ||
            filterDateTo) && (
            <button
              onClick={() => {
                setSearchTerm("");
                setFilterDebtStatus("الكل");
                setFilterTeacher("");
                setFilterPaymentMethod("");
                setFilterRegion("");
                setFilterDateFrom("");
                setFilterDateTo("");
                setPage(1);
              }}
              className="bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-200"
            >
              مسح ✕
            </button>
          )}

          {selectedIds.length > 0 && (
            <div className="flex gap-2 flex-wrap bg-blue-50 p-2 rounded-xl border border-blue-100 items-center animate-fade-in">
              <span className="text-xs font-black text-blue-800 ml-2">
                تم تحديد ({selectedIds.length}):
              </span>
              <button
                onClick={() => handleBulkStatusChange("VIP")}
                className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-black hover:bg-amber-600 hover:text-white transition-colors"
              >
                VIP ⭐
              </button>
              <button
                onClick={() => handleBulkStatusChange("منتهي")}
                className="bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-black hover:bg-slate-600 hover:text-white transition-colors"
              >
                إنهاء 🏁
              </button>
              <button
                onClick={() => handleBulkStatusChange("نشط")}
                className="bg-green-100 text-green-700 px-3 py-1.5 rounded-lg text-xs font-black hover:bg-green-600 hover:text-white transition-colors"
              >
                تنشيط 🟢
              </button>
              <button
                onClick={handleBulkDelete}
                className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg text-xs font-black hover:bg-red-600 hover:text-white transition-colors"
              >
                حذف 🗑
              </button>
            </div>
          )}

          <span className="text-xs text-slate-400 mr-auto font-bold">
            {filteredSubscriptions.length} نتيجة
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto pb-2">
          <table
            className="w-full text-sm text-center"
            style={{ minWidth: 1550 }}
          >
            <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
              <tr>
                <th className="p-3 w-10">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                    checked={
                      paginatedSubscriptions.length > 0 &&
                      selectedIds.length === paginatedSubscriptions.length
                    }
                    onChange={toggleSelectAll}
                  />
                </th>
                {show("serial") && (
                  <SortTh
                    col="serial"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    م
                  </SortTh>
                )}
                {show("ref") && (
                  <th className="p-3 whitespace-nowrap text-violet-600">
                    المرجع
                  </th>
                )}
                {show("user") && (
                  <th className="p-3 whitespace-nowrap">المستخدم</th>
                )}
                {show("date") && (
                  <SortTh
                    col="date"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    تاريخ الاشتراك
                  </SortTh>
                )}
                {show("phone") && (
                  <SortTh
                    col="phone"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    رقم الهاتف
                  </SortTh>
                )}
                {show("region") && (
                  <SortTh
                    col="region"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    المنطقة
                  </SortTh>
                )}
                {show("teacher") && (
                  <SortTh
                    col="teacher"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    المعلم
                  </SortTh>
                )}
                {show("subject") && (
                  <SortTh
                    col="subject"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    المادة
                  </SortTh>
                )}
                {show("grade") && (
                  <SortTh
                    col="grade"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    الصف
                  </SortTh>
                )}
                {show("status") && (
                  <SortTh
                    col="status"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    حالة الباقة
                  </SortTh>
                )}
                {show("hours") && (
                  <SortTh
                    col="hours"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-blue-600"
                  >
                    محجوز
                  </SortTh>
                )}
                {show("consumed") && (
                  <SortTh
                    col="consumed"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-green-600"
                  >
                    تم
                  </SortTh>
                )}
                {show("remainingHours") && (
                  <SortTh
                    col="remainingHours"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-amber-600"
                  >
                    متبقي ساعات
                  </SortTh>
                )}
                {show("renewals") && (
                  <SortTh
                    col="renewals"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-teal-600"
                  >
                    التجديدات
                  </SortTh>
                )}
                {show("total") && (
                  <SortTh
                    col="total"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    الاشتراك
                  </SortTh>
                )}
                {show("paid") && (
                  <SortTh
                    col="paid"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-green-600"
                  >
                    المدفوع
                  </SortTh>
                )}
                {show("remaining") && (
                  <SortTh
                    col="remaining"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-red-500"
                  >
                    المتبقي
                  </SortTh>
                )}
                {show("dueDate") && (
                  <SortTh
                    col="dueDate"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    تاريخ المتبقي
                  </SortTh>
                )}
                {show("method") && (
                  <SortTh
                    col="method"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    طريقة الدفع
                  </SortTh>
                )}
                {show("notes") && (
                  <th className="p-3 whitespace-nowrap text-slate-500">
                    ملاحظات
                  </th>
                )}
                {show("lastModified") && (
                  <SortTh
                    col="lastModified"
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    آخر تعديل
                  </SortTh>
                )}
                {show("actions") && (
                  <th className="p-3 whitespace-nowrap min-w-[240px]">
                    إجراءات
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {paginatedSubscriptions.map((sub) => {
                const globalSerial =
                  subscriptions.findIndex((s) => s._id === sub._id) + 1;
                const effectiveStatus = getEffectiveStatus(sub);
                const isCancelled = effectiveStatus === "ملغي";
                const totalConsumed =
                  sub.teachersDetails?.reduce(
                    (s, t) => s + (t.consumedHours || 0),
                    0,
                  ) || 0;
                const totalHours =
                  sub.teachersDetails?.reduce(
                    (s, t) => s + (t.hours || 0),
                    0,
                  ) || 0;
                const displayNotes = sub.notes ? `${sub.notes}` : "";

                return (
                  <tr
                    key={sub._id}
                    className={`transition-colors ${isCancelled ? "bg-red-50/40 opacity-75" : "hover:bg-slate-50"}`}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                        checked={selectedIds.includes(sub._id)}
                        onChange={() => toggleSelect(sub._id)}
                      />
                    </td>
                    {show("serial") && (
                      <td className="p-3 font-black text-slate-500">
                        {globalSerial}
                      </td>
                    )}
                    {show("ref") && (
                      <td className="p-3">
                        <span
                          className="bg-violet-50 text-violet-700 px-2 py-1 rounded-full font-bold border border-violet-100 text-[11px] font-mono cursor-pointer"
                          title={(sub._id || "").toString()}
                          onClick={() =>
                            navigator.clipboard?.writeText(
                              (sub._id || "").toString().slice(-6),
                            )
                          }
                        >
                          #{(sub._id || "").toString().slice(-6)}
                        </span>
                      </td>
                    )}
                    {show("user") && (
                      <td className="p-3 text-xs">
                        {sub.createdBy ? (
                          <span className="bg-indigo-50 text-indigo-600 px-2 py-1 rounded-full font-bold border border-indigo-100">
                            {sub.createdBy}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )}
                    {show("date") && (
                      <td className="p-3 whitespace-nowrap text-xs">
                        <div className="font-bold text-slate-700">
                          {formatDate(sub.subscriptionDate)}
                        </div>
                        {(sub.renewalBreakdown || []).filter(
                          (r) => r.date && !isNaN(new Date(r.date)),
                        ).length > 0 && (
                          <div className="mt-0.5 space-y-0.5">
                            {[...sub.renewalBreakdown]
                              .filter((r) => r.date && !isNaN(new Date(r.date)))
                              .sort(
                                (a, b) => new Date(a.date) - new Date(b.date),
                              )
                              .map((r, i) => (
                                <div
                                  key={i}
                                  className="text-[10px] text-teal-600 font-bold"
                                >
                                  {i + 1}: {formatDate(r.date)}
                                </div>
                              ))}
                          </div>
                        )}
                      </td>
                    )}
                    {show("phone") && (
                      <td className="p-3 font-bold whitespace-nowrap" dir="ltr">
                        {sub.phone}
                      </td>
                    )}
                    {show("region") && (
                      <td className="p-3 whitespace-nowrap">{sub.region}</td>
                    )}
                    {show("teacher") && (
                      <td className="p-2 align-top">
                        {sub.teachersDetails.map((t, i) => (
                          <div
                            key={i}
                            className="py-1.5 border-b last:border-0 border-slate-100 font-bold text-slate-700 whitespace-nowrap text-xs"
                          >
                            {t.teacherName}
                          </div>
                        ))}
                      </td>
                    )}
                    {show("subject") && (
                      <td className="p-2 align-top">
                        {sub.teachersDetails.map((t, i) => (
                          <div
                            key={i}
                            className="py-1.5 border-b last:border-0 border-slate-100 text-slate-600 whitespace-nowrap text-xs"
                          >
                            {t.subject}
                          </div>
                        ))}
                      </td>
                    )}
                    {show("grade") && (
                      <td className="p-3 whitespace-nowrap text-xs">
                        {sub.grade}
                      </td>
                    )}
                    {show("status") && (
                      <td className="p-3 whitespace-nowrap">
                        {effectiveStatus === "نشط" && (
                          <span className="bg-green-50 text-green-600 px-2 py-1 rounded-full text-[10px] font-bold border border-green-200">
                            متاحة 🟢
                          </span>
                        )}
                        {effectiveStatus === "VIP" && (
                          <span className="bg-amber-50 text-amber-600 px-2 py-1 rounded-full text-[10px] font-bold border border-amber-200">
                            VIP 🌟
                          </span>
                        )}
                        {effectiveStatus === "منتهي" && (
                          <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-[10px] font-bold border border-slate-300">
                            منتهي 🏁
                          </span>
                        )}
                        {effectiveStatus === "ملغي" && (
                          <span className="bg-red-50 text-red-600 px-2 py-1 rounded-full text-[10px] font-bold border border-red-200">
                            ملغي ❌
                          </span>
                        )}
                      </td>
                    )}
                    {show("hours") && (
                      <td className="p-3 font-black text-blue-600">
                        {totalHours}
                        <HoursNote
                          total={totalHours}
                          breakdown={sub.renewalBreakdown}
                        />
                      </td>
                    )}
                    {show("consumed") && (
                      <td className="p-3 font-black text-green-600">
                        {totalConsumed}
                      </td>
                    )}
                    {show("remainingHours") && (
                      <td
                        className={`p-3 font-black ${totalHours - totalConsumed > 0 ? "text-amber-600" : "text-slate-300"}`}
                      >
                        {totalHours - totalConsumed > 0
                          ? totalHours - totalConsumed
                          : "—"}
                      </td>
                    )}
                    {show("renewals") && (
                      <td className="p-3">
                        {(() => {
                          const cnt = sub.teachersDetails.reduce(
                            (m, t) => Math.max(m, (t.renewalsCount || 1) - 1),
                            0,
                          );
                          return cnt > 0 ? (
                            <button
                              onClick={() =>
                                setActiveTab &&
                                setActiveTab("renewals-log", sub.phone)
                              }
                              className="bg-teal-100 text-teal-700 px-3 py-1 rounded-full text-xs font-black hover:bg-teal-600 hover:text-white transition-all"
                            >
                              🔄 {cnt}
                            </button>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          );
                        })()}
                      </td>
                    )}
                    {show("total") && (
                      <td className="p-3 font-black text-slate-800 whitespace-nowrap">
                        {sub.totalAmount?.toLocaleString("en-US")}
                        <AmountNote
                          total={sub.totalAmount}
                          breakdown={sub.renewalBreakdown}
                        />
                      </td>
                    )}
                    {show("paid") && (
                      <td className="p-3 font-black text-green-600 whitespace-nowrap">
                        {sub.paidAmount?.toLocaleString("en-US")}
                        <AmountNote
                          total={sub.paidAmount}
                          breakdown={sub.renewalBreakdown}
                        />
                      </td>
                    )}
                    {show("remaining") && (
                      <td
                        className={`p-3 font-black whitespace-nowrap ${sub.remainingAmount > 0 ? "text-red-500" : "text-slate-400"}`}
                      >
                        {sub.remainingAmount > 0
                          ? sub.remainingAmount?.toLocaleString("en-US")
                          : "خالص ✓"}
                      </td>
                    )}
                    {show("dueDate") && (
                      <td className="p-3 text-xs whitespace-nowrap">
                        {sub.remainingDueDate ? (
                          <span
                            className={`font-bold ${new Date(sub.remainingDueDate) < new Date() && sub.remainingAmount > 0 ? "text-red-600" : "text-slate-500"}`}
                          >
                            {formatDate(sub.remainingDueDate)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )}
                    {show("method") && (
                      <td className="p-3 text-xs whitespace-nowrap">
                        {sub.paymentMethod ? (
                          <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-[10px] font-bold">
                            {sub.paymentMethod}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )}
                    {show("notes") && (
                      <td className="p-3 text-xs text-slate-500 text-right max-w-[150px]">
                        <span className="line-clamp-2 whitespace-pre-wrap">
                          {displayNotes}
                        </span>
                      </td>
                    )}
                    {show("lastModified") && (
                      <td className="p-3 text-xs whitespace-nowrap">
                        {sub.updatedAt ? (
                          <div className="flex flex-col gap-1 items-center">
                            <span
                              className="font-bold text-slate-700"
                              dir="ltr"
                            >
                              {formatDate(sub.updatedAt)}
                            </span>
                            <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg text-[10px] font-black">
                              ({sub.updatedBy || sub.createdBy || "النظام"})
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    )}
                    {show("actions") && (
                      <td className="p-3">
                        <div className="flex gap-1.5 justify-center flex-wrap mb-2">
                          <ActionButton
                            onClick={() => handleDeleteSub(sub)}
                            label="حذف 🗑"
                            color="red"
                          />
                          <ActionButton
                            onClick={() => setSelectedSub(sub)}
                            label="تفاصيل 👁"
                            color="blue"
                          />
                          {!isCancelled && (
                            <>
                              <ActionButton
                                onClick={() => openEditModal(sub)}
                                label="تعديل ✏️"
                                color="purple"
                              />
                              {sub.remainingAmount > 0 && (
                                <ActionButton
                                  onClick={() => {
                                    setReceiptModal(sub);
                                    setReceiptForm({
                                      amountNow: sub.remainingAmount,
                                      scheduleAmount: "",
                                      scheduleDueDate: "",
                                      paymentMethod: "",
                                      date: new Date()
                                        .toISOString()
                                        .split("T")[0],
                                      statement: "",
                                    });
                                  }}
                                  label="سداد 💰"
                                  color="green"
                                />
                              )}
                              <ActionButton
                                onClick={() => {
                                  setRenewModal(sub);
                                  setRenewForm({
                                    ...renewForm,
                                    teacherIndex: 0,
                                    newTeacherName:
                                      sub.teachersDetails[0].teacherName,
                                    newHours: "",
                                    newAmount: "",
                                    paidNow: "",
                                    statement: "",
                                  });
                                }}
                                label="تجديد 🔄"
                                color="teal"
                              />
                              <a
                                href={whatsappLink(sub.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg text-[11px] font-bold border border-emerald-200 transition-all active:scale-95 flex items-center justify-center"
                              >
                                💬 واتساب
                              </a>
                              {sub.paidAmount > 0 && (
                                <ActionButton
                                  onClick={() => {
                                    setRefundModal(sub);
                                    setRefundForm({
                                      teacherIndex: 0,
                                      hoursToRefund: "",
                                      manualAmount: "",
                                      paymentMethod: "",
                                      date: new Date()
                                        .toISOString()
                                        .split("T")[0],
                                      statement: "",
                                      cancelSubscription: false,
                                    });
                                  }}
                                  label="مرتجع 📉"
                                  color="red"
                                />
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          total={filteredSubscriptions.length}
          page={page}
          perPage={subPerPage}
          onPage={setPage}
        />
      </div>

      {/* MODALS START HERE */}

      {/* EDIT MODAL */}
      <Modal
        isVisible={editModal}
        onClose={() => setEditModal(false)}
        title="✏️ تعديل بيانات الاشتراك"
        wide
      >
        {editForm && (
          <form
            onSubmit={handleEditSubmit}
            className="space-y-4 max-h-[75vh] overflow-y-auto px-1 pb-2"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  className={inputStyle}
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  تاريخ الاشتراك
                </label>
                <input
                  type="date"
                  required
                  value={editForm.subscriptionDate}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      subscriptionDate: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  المنطقة
                </label>
                <select
                  value={editForm.region}
                  onChange={(e) => setEditForm({ ...editForm, region: e.target.value })}
                  className={inputStyle}
                >
                  <option value={editForm.region}>{editForm.region || "اختر..."}</option>
                  {setupData.regions.filter(r=>r.name!==editForm.region).map((r) => (
                    <option key={r._id} value={r.name}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  الصف
                </label>
                <select
                  value={editForm.grade}
                  onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
                  className={inputStyle}
                >
                  <option value={editForm.grade}>{editForm.grade || "اختر..."}</option>
                  {setupData.years.filter(y=>y.name!==editForm.grade).map((y) => (
                    <option key={y._id} value={y.name}>{y.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  طريقة الدفع
                </label>
                <select
                  value={editForm.paymentMethod}
                  onChange={(e) =>
                    setEditForm({ ...editForm, paymentMethod: e.target.value })
                  }
                  className={inputStyle}
                >
                  <option value="">اختر الحساب...</option>
                  {financialAccounts.map((acc) => (
                    <option key={acc._id} value={acc.name}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-red-400 mb-1">
                  تاريخ سداد المتبقي
                </label>
                <input
                  type="date"
                  value={editForm.remainingDueDate}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      remainingDueDate: e.target.value,
                    })
                  }
                  className={inputStyle + " !bg-red-50 !border-red-200"}
                />
              </div>

              {/* تعديل الحالة داخل البوب أب */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  حالة الاشتراك
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value })
                  }
                  className={inputStyle}
                >
                  <option value="نشط">نشط 🟢</option>
                  <option value="VIP">VIP 🌟</option>
                  <option value="منتهي">منتهي 🏁</option>
                  <option value="ملغي">ملغي ❌</option>
                </select>
              </div>
            </div>

            {/* سجل السندات داخل التعديل */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-sm text-slate-700">
                  💰 سجل سندات القبض
                </h4>
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs font-bold">
                  {editReceipts.length} سند
                </span>
              </div>
              {editReceipts.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-40 overflow-y-auto">
                  <table className="w-full text-xs text-center">
                    <thead className="bg-white border-b text-slate-500 sticky top-0">
                      <tr>
                        <th className="p-2">التاريخ</th>
                        <th className="p-2 text-green-600">المبلغ</th>
                        <th className="p-2">الحساب</th>
                        <th className="p-2 text-right">البيان</th>
                        <th className="p-2">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {editReceipts.map((r) => (
                        <tr key={r._id} className="hover:bg-slate-50">
                          <td className="p-2 font-bold">
                            {formatDate(r.date)}
                          </td>
                          <td className="p-2 font-black text-green-600">
                            {r.amount} د.ك
                          </td>
                          <td className="p-2">
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold">
                              {r.paymentMethod}
                            </span>
                          </td>
                          <td className="p-2 text-right text-slate-600 truncate max-w-[150px]">
                            {r.statement}
                          </td>
                          <td className="p-2">
                            <div className="flex gap-1 justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditReceiptModal(r);
                                  setEditReceiptForm({
                                    amount: r.amount,
                                    paymentMethod: r.paymentMethod,
                                    date: new Date(r.date)
                                      .toISOString()
                                      .split("T")[0],
                                    statement: r.statement || "",
                                  });
                                }}
                                className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-[10px] font-bold hover:bg-blue-600 hover:text-white"
                              >
                                تعديل ✏️
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDetailsReceiptDelete(r)}
                                className="px-2 py-1 bg-red-50 text-red-600 rounded text-[10px] font-bold hover:bg-red-600 hover:text-white"
                              >
                                حذف 🗑
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center text-slate-400 text-xs font-bold py-2">
                  لا توجد سندات مسجلة.
                </p>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-sm text-slate-700">
                📚 المواد والمعلمين
              </h4>
              {editForm.teachersDetails.map((teacher, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-slate-200 p-3 space-y-2 relative"
                >
                  {editForm.teachersDetails.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const confirmDel = window.confirm(
                          "سيتم إزالة هذه المادة من الاشتراك، متأكد؟",
                        );
                        if (confirmDel) {
                          const newT = [...editForm.teachersDetails];
                          newT.splice(index, 1);
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }
                      }}
                      className="absolute top-3 left-3 bg-red-50 text-red-600 px-2 py-1 rounded text-[10px] font-black hover:bg-red-600 hover:text-white transition-colors"
                    >
                      حذف المادة 🗑
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        المادة
                      </label>
                      <RS
                        options={setupData.subjects.map((s) => ({
                          value: s.name,
                          label: s.name,
                        }))}
                        value={teacher.subject}
                        onChange={(val) => {
                          const newT = [...editForm.teachersDetails];
                          newT[index].subject = val;
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }}
                        placeholder="اختر المادة..."
                        accent="#6366f1"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        المعلم/ة
                      </label>
                      <RS
                        options={setupData.teachers
                          .filter((t) => t.isActive)
                          .map((t) => ({ value: t.name, label: t.name }))}
                        value={teacher.teacherName}
                        onChange={(val) => {
                          const newT = [...editForm.teachersDetails];
                          newT[index].teacherName = val;
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }}
                        placeholder="اختر المعلم/ة.."
                        accent="#6366f1"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400">
                        الساعات
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        min="0.1"
                        value={teacher.hours}
                        onFocus={(e) => {
                          if (e.target.value == 0) {
                            const newT = [...editForm.teachersDetails];
                            newT[index].hours = "";
                            setEditForm({ ...editForm, teachersDetails: newT });
                          } else e.target.select();
                        }}
                        onChange={(e) => {
                          const newT = [...editForm.teachersDetails];
                          newT[index].hours = e.target.value;
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }}
                        className={inputStyle}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400">
                        المبلغ المطلوب
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        min="0"
                        value={teacher.amount}
                        onFocus={(e) => {
                          if (e.target.value == 0) {
                            const newT = [...editForm.teachersDetails];
                            newT[index].amount = "";
                            setEditForm({ ...editForm, teachersDetails: newT });
                          } else e.target.select();
                        }}
                        onChange={(e) => {
                          const newT = [...editForm.teachersDetails];
                          newT[index].amount = e.target.value;
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }}
                        className={inputStyle}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-green-500">
                        المدفوع
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        min="0"
                        value={teacher.paidAmount}
                        onFocus={(e) => {
                          if (e.target.value == 0) {
                            const newT = [...editForm.teachersDetails];
                            newT[index].paidAmount = "";
                            setEditForm({ ...editForm, teachersDetails: newT });
                          } else e.target.select();
                        }}
                        onChange={(e) => {
                          const newT = [...editForm.teachersDetails];
                          newT[index].paidAmount = e.target.value;
                          setEditForm({ ...editForm, teachersDetails: newT });
                        }}
                        className={
                          inputStyle + " !border-green-200 !bg-green-50"
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setEditForm({
                  ...editForm,
                  teachersDetails: [
                    ...editForm.teachersDetails,
                    {
                      teacherName: "",
                      subject: "",
                      hours: "",
                      amount: "",
                      paidAmount: "",
                    },
                  ],
                })
              }
              className="w-full border-2 border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50 font-black py-2.5 rounded-xl text-sm transition-all"
            >
              ＋ إضافة مادة / معلم جديد
            </button>

            {(() => {
              const tot = editForm.teachersDetails.reduce(
                (s, t) => s + Number(t.amount || 0),
                0,
              );
              const paid = editForm.teachersDetails.reduce(
                (s, t) => s + Number(t.paidAmount || 0),
                0,
              );
              const rem = tot - paid;
              return (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 mb-1">
                      الإجمالي
                    </p>
                    <p className="font-black">{tot} د.ك</p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-xl border border-green-200">
                    <p className="text-[10px] font-bold text-green-500 mb-1">
                      المدفوع
                    </p>
                    <p className="font-black text-green-700">{paid} د.ك</p>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${rem > 0 ? "bg-red-50 border-red-200" : "bg-slate-50 border-slate-200"}`}
                  >
                    <p
                      className={`text-[10px] font-bold mb-1 ${rem > 0 ? "text-red-500" : "text-slate-400"}`}
                    >
                      المديونية
                    </p>
                    <p
                      className={`font-black ${rem > 0 ? "text-red-700" : "text-slate-400"}`}
                    >
                      {rem > 0 ? `${rem} د.ك` : "خالص ✓"}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                ملاحظات
              </label>
              <textarea
                rows="2"
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm({ ...editForm, notes: e.target.value })
                }
                className={inputStyle}
              />
            </div>
            <button
              type="submit"
              disabled={!isEditDirty()}
              className={`w-full py-4 rounded-2xl font-black shadow-lg transition-all ${isEditDirty() ? "bg-purple-600 text-white hover:bg-purple-700 cursor-pointer" : "bg-slate-200 text-slate-400 cursor-not-allowed"}`}
            >
              {isEditDirty() ? "حفظ التعديلات ✓" : "لا يوجد تغيير"}
            </button>
          </form>
        )}
      </Modal>

      {/* RECEIPT / PARTIAL PAYMENT MODAL */}
      <Modal
        isVisible={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title="💰 سداد - يمكنك الجدولة"
      >
        {receiptModal && (
          <form onSubmit={handleReceiptSubmit} className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
              <p className="text-xs text-amber-700 font-bold">
                المتبقي على العميل:{" "}
                <span className="text-lg font-black">
                  {receiptModal.remainingAmount?.toLocaleString("en-US")} د.ك
                </span>
              </p>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-black text-green-700">
                ✅ المدفوع الآن
              </p>
              <input
                type="number"
                step="any"
                required
                min="0.1"
                value={receiptForm.amountNow}
                onFocus={(e) => {
                  if (e.target.value == 0) {
                    setReceiptForm({ ...receiptForm, amountNow: "" });
                  } else e.target.select();
                }}
                onChange={(e) =>
                  setReceiptForm({
                    ...receiptForm,
                    amountNow: e.target.value,
                    scheduleAmount:
                      receiptModal.remainingAmount - Number(e.target.value) > 0
                        ? receiptModal.remainingAmount - Number(e.target.value)
                        : "",
                  })
                }
                className={
                  inputStyle + " text-center text-lg font-black text-green-700"
                }
                placeholder="المبلغ المدفوع الآن"
              />
              <RS
                options={financialAccounts.map((a) => ({
                  value: a.name,
                  label: a.name,
                }))}
                value={receiptForm.paymentMethod}
                onChange={(v) =>
                  setReceiptForm({ ...receiptForm, paymentMethod: v })
                }
                placeholder="-- الحساب --"
                accent="#10b981"
              />
              <input
                type="date"
                value={receiptForm.date}
                onChange={(e) =>
                  setReceiptForm({ ...receiptForm, date: e.target.value })
                }
                className={inputStyle}
              />
              <input
                type="text"
                placeholder="البيان (اختياري)"
                value={receiptForm.statement}
                onChange={(e) =>
                  setReceiptForm({ ...receiptForm, statement: e.target.value })
                }
                className={inputStyle}
              />
            </div>
            {Number(receiptForm.amountNow) > 0 &&
              Number(receiptForm.amountNow) < receiptModal.remainingAmount && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-black text-blue-700">
                    📅 جدولة المبلغ المتبقي
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-slate-500 whitespace-nowrap">
                      المبلغ المجدول:
                    </label>
                    <input
                      type="number"
                      readOnly
                      value={
                        receiptModal.remainingAmount -
                        Number(receiptForm.amountNow)
                      }
                      className="flex-1 bg-slate-100 border border-slate-200 text-slate-600 font-black rounded-xl p-3 text-sm text-center"
                    />
                    <span className="text-xs font-bold text-slate-500">
                      د.ك
                    </span>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-blue-600 mb-1">
                      تاريخ السداد المجدول *
                    </label>
                    <input
                      type="date"
                      required
                      value={receiptForm.scheduleDueDate}
                      onChange={(e) =>
                        setReceiptForm({
                          ...receiptForm,
                          scheduleDueDate: e.target.value,
                        })
                      }
                      className={inputStyle + " !bg-blue-50 !border-blue-300"}
                    />
                  </div>
                </div>
              )}
            <button
              type="submit"
              className="w-full bg-green-600 text-white py-4 rounded-2xl font-black shadow-lg"
            >
              تأكيد السداد ✓
            </button>
          </form>
        )}
      </Modal>

      {/* REFUND MODAL */}
      <Modal
        isVisible={!!refundModal}
        onClose={() => setRefundModal(null)}
        title="📉 مرتجع الساعات"
      >
        {refundModal && (
          <form onSubmit={handleRefundSubmit} className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-xs font-bold text-orange-700 text-center">
              ⚠️ المعيار: الساعات — المبلغ يُحسب تلقائياً بسعر الساعة
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                المادة / المعلم/ة
              </label>
              <select
                value={refundForm.teacherIndex}
                onChange={(e) =>
                  setRefundForm({
                    ...refundForm,
                    teacherIndex: e.target.value,
                    hoursToRefund: "",
                  })
                }
                className={inputStyle}
              >
                {refundModal.teachersDetails.map((t, idx) => {
                  const available = t.hours - (t.consumedHours || 0);
                  const pph = t.hours > 0 ? (t.amount / t.hours).toFixed(2) : 0;
                  return (
                    <option key={idx} value={idx}>
                      {t.subject} — أ. {t.teacherName} | متاح: {available} ساعة
                      ({pph} د.ك/ساعة)
                    </option>
                  );
                })}
              </select>
            </div>
            {(() => {
              const t = refundModal.teachersDetails[refundForm.teacherIndex];
              const consumed = t?.consumedHours || 0;
              const available = (t?.hours || 0) - consumed;
              const pph = t?.hours > 0 ? t.amount / t.hours : 0;
              const hoursBack = Number(refundForm.hoursToRefund) || 0;
              const suggestedAmount = Math.round(pph * hoursBack);
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-blue-50 p-2 rounded-xl border border-blue-100">
                      <p className="text-slate-500 font-bold">المحجوزة</p>
                      <p className="font-black text-blue-600 text-base">
                        {t?.hours || 0}
                      </p>
                    </div>
                    <div className="bg-green-50 p-2 rounded-xl border border-green-100">
                      <p className="text-slate-500 font-bold">تم</p>
                      <p className="font-black text-green-600 text-base">
                        {consumed}
                      </p>
                    </div>
                    <div className="bg-amber-50 p-2 rounded-xl border border-amber-100">
                      <p className="text-slate-500 font-bold">قابل للاسترداد</p>
                      <p className="font-black text-amber-600 text-base">
                        {available}
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-red-500 mb-1">
                      عدد الساعات المرتجعة *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      min="0.1"
                      max={available}
                      value={refundForm.hoursToRefund}
                      onFocus={(e) => {
                        if (e.target.value == 0) {
                          setRefundForm({ ...refundForm, hoursToRefund: "" });
                        } else e.target.select();
                      }}
                      onChange={(e) => {
                        const h = e.target.value;
                        const suggested = Math.round(pph * Number(h));
                        setRefundForm({
                          ...refundForm,
                          hoursToRefund: h,
                          manualAmount: h ? suggested : "",
                        });
                      }}
                      className={
                        inputStyle + " text-center font-black text-red-600"
                      }
                      placeholder={`max ${available} ساعة`}
                    />
                  </div>
                  {hoursBack > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-red-600">
                          المبلغ المالي للاسترداد *
                        </label>
                        <span className="text-[10px] text-red-400 bg-red-100 px-2 py-0.5 rounded-full">
                          مقترح: {suggestedAmount.toLocaleString("en-US")} د.ك
                        </span>
                      </div>
                      <input
                        type="number"
                        step="any"
                        required
                        min="0"
                        value={refundForm.manualAmount}
                        onFocus={(e) => {
                          if (e.target.value == 0) {
                            setRefundForm({ ...refundForm, manualAmount: "" });
                          } else e.target.select();
                        }}
                        onChange={(e) =>
                          setRefundForm({
                            ...refundForm,
                            manualAmount: e.target.value,
                          })
                        }
                        className={
                          inputStyle +
                          " text-center text-lg font-black text-red-700 !bg-red-50 !border-red-300"
                        }
                        placeholder="أدخل المبلغ..."
                      />
                    </div>
                  )}
                </div>
              );
            })()}
            <RS
              options={financialAccounts.map((a) => ({
                value: a.name,
                label: a.name,
              }))}
              value={refundForm.paymentMethod}
              onChange={(v) =>
                setRefundForm({ ...refundForm, paymentMethod: v })
              }
              placeholder="-- اختر الحساب --"
              accent="#ef4444"
            />
            <input
              type="date"
              value={refundForm.date}
              onChange={(e) =>
                setRefundForm({ ...refundForm, date: e.target.value })
              }
              className={inputStyle}
            />
            <input
              type="text"
              placeholder="سبب المرتجع (اختياري)"
              value={refundForm.statement}
              onChange={(e) =>
                setRefundForm({ ...refundForm, statement: e.target.value })
              }
              className={inputStyle}
            />
            <label className="flex items-center gap-2 bg-red-50 p-3 rounded-xl border border-red-100">
              <input
                type="checkbox"
                checked={refundForm.cancelSubscription}
                onChange={() =>
                  setRefundForm({
                    ...refundForm,
                    cancelSubscription: !refundForm.cancelSubscription,
                  })
                }
                className="w-5 h-5 rounded"
              />
              <span className="text-xs font-bold text-red-800">
                إلغاء الاشتراك بعد المرتجع؟
              </span>
            </label>
            <button
              type="submit"
              className="w-full bg-red-600 text-white py-4 rounded-2xl font-black"
            >
              تأكيد مرتجع الساعات
            </button>
          </form>
        )}
      </Modal>

      {/* RENEW MODAL */}
      <Modal
        isVisible={!!renewModal}
        onClose={() => setRenewModal(null)}
        title="🔄 تجديد الباقة"
      >
        {renewModal && (
          <form onSubmit={handleRenewSubmit} className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
              <p className="text-[10px] font-bold text-slate-500 mb-2">
                📅 تاريخ الاشتراكات
              </p>
              <div className="flex items-center gap-2 text-xs">
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">
                  الاشتراك
                </span>
                <span className="font-bold text-slate-700">
                  {formatDate(renewModal.subscriptionDate)}
                </span>
              </div>
              {(renewModal.renewalHistory || []).map((d, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded font-bold">
                    {i + 1}
                  </span>
                  <span className="font-bold text-slate-600">
                    {formatDate(d)}
                  </span>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-[10px] font-black text-teal-600 mb-1">
                تاريخ التجديد (يدوي)
              </label>
              <input
                type="date"
                required
                value={renewForm.renewalDate}
                onChange={(e) =>
                  setRenewForm({ ...renewForm, renewalDate: e.target.value })
                }
                className={inputStyle + " !bg-teal-50 !border-teal-300"}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                المادة
              </label>
              <select
                value={renewForm.teacherIndex}
                onChange={(e) => {
                  const idx = e.target.value;
                  setRenewForm({
                    ...renewForm,
                    teacherIndex: idx,
                    newTeacherName: renewModal.teachersDetails[idx].teacherName,
                  });
                }}
                className={inputStyle}
              >
                {renewModal.teachersDetails.map((t, idx) => (
                  <option key={idx} value={idx}>
                    {t.subject} — أ. {t.teacherName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                تغيير المعلم/ة (اختياري)
              </label>
              <RS
                options={setupData.teachers
                  .filter((t) => t.isActive)
                  .map((t) => ({ value: t.name, label: t.name }))}
                value={renewForm.newTeacherName}
                onChange={(val) =>
                  setRenewForm({ ...renewForm, newTeacherName: val })
                }
                placeholder="اختر المعلم/ة.."
                isClearable
                accent="#0d9488"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  ساعات مضافة
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min="0.1"
                  value={renewForm.newHours}
                  onFocus={(e) => {
                    if (e.target.value == 0) {
                      setRenewForm({ ...renewForm, newHours: "" });
                    } else e.target.select();
                  }}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, newHours: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  مبلغ التجديد
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min="0"
                  value={renewForm.newAmount}
                  onFocus={(e) => {
                    if (e.target.value == 0) {
                      setRenewForm({ ...renewForm, newAmount: "" });
                    } else e.target.select();
                  }}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, newAmount: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-green-600 mb-1">
                  المدفوع الآن
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min="0"
                  value={renewForm.paidNow}
                  onFocus={(e) => {
                    if (e.target.value == 0) {
                      setRenewForm({ ...renewForm, paidNow: "" });
                    } else e.target.select();
                  }}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, paidNow: e.target.value })
                  }
                  className={inputStyle + " !bg-green-50 !border-green-200"}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-red-500 mb-1">
                  المتبقي
                </label>
                <input
                  readOnly
                  value={renewRemaining > 0 ? renewRemaining : 0}
                  className="w-full bg-slate-100 border border-slate-200 text-slate-500 font-bold rounded-xl p-3 text-sm text-center"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                طريقة الدفع
              </label>
              <RS
                options={financialAccounts.map((a) => ({
                  value: a.name,
                  label: a.name,
                }))}
                value={renewForm.paymentMethod}
                onChange={(v) =>
                  setRenewForm({ ...renewForm, paymentMethod: v })
                }
                placeholder="-- اختر الحساب --"
                accent="#0d9488"
              />
            </div>
            {renewRemaining > 0 && (
              <div>
                <label className="block text-[10px] font-black text-red-600 mb-1">
                  تاريخ سداد المتبقي
                </label>
                <input
                  type="date"
                  required
                  value={renewForm.remainingDueDate}
                  onChange={(e) =>
                    setRenewForm({
                      ...renewForm,
                      remainingDueDate: e.target.value,
                    })
                  }
                  className={inputStyle + " !bg-red-50 !border-red-200"}
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                ملاحظات / بيان التجديد
              </label>
              <textarea
                rows="2"
                value={renewForm.statement}
                onChange={(e) =>
                  setRenewForm({ ...renewForm, statement: e.target.value })
                }
                className={inputStyle}
                placeholder="سجل أي ملاحظات خاصة بالتجديد هنا..."
              />
            </div>

            <button
              type="submit"
              className="w-full bg-teal-600 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-teal-700 transition-all"
            >
              حفظ التجديد ✓
            </button>
          </form>
        )}
      </Modal>

      {/* EDIT RECEIPT MODAL */}
      {editReceiptModal && !selectedSub && (
        <Modal
          isVisible={true}
          onClose={() => setEditReceiptModal(null)}
          title="✏️ تعديل بيانات السند"
        >
          <form onSubmit={handleDetailsReceiptEdit} className="space-y-4">
            <div className="bg-blue-50 text-blue-800 text-xs font-bold p-3 rounded-xl border border-blue-200 text-center">
              تعديل المبلغ سيحدث حسابات المشترك تلقائياً
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  المبلغ (د.ك)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  min="0.1"
                  value={editReceiptForm.amount}
                  onFocus={(e) => {
                    if (e.target.value == 0) {
                      setEditReceiptForm({ ...editReceiptForm, amount: "" });
                    } else e.target.select();
                  }}
                  onChange={(e) =>
                    setEditReceiptForm({
                      ...editReceiptForm,
                      amount: e.target.value,
                    })
                  }
                  className={inputStyle + " font-black text-blue-700"}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">
                  التاريخ
                </label>
                <input
                  type="date"
                  required
                  value={editReceiptForm.date}
                  onChange={(e) =>
                    setEditReceiptForm({
                      ...editReceiptForm,
                      date: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 mb-1 block">
                الحساب
              </label>
              <RS
                options={financialAccounts.map((a) => ({
                  value: a.name,
                  label: a.name,
                }))}
                value={editReceiptForm.paymentMethod}
                onChange={(v) =>
                  setEditReceiptForm({ ...editReceiptForm, paymentMethod: v })
                }
                placeholder="اختر الحساب..."
                accent="#3b82f6"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 mb-1 block">
                البيان
              </label>
              <input
                type="text"
                value={editReceiptForm.statement}
                onChange={(e) =>
                  setEditReceiptForm({
                    ...editReceiptForm,
                    statement: e.target.value,
                  })
                }
                className={inputStyle}
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg"
            >
              حفظ التعديلات ✓
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function DetailCard({ label, value, color, isHours = false }) {
  const c = {
    blue: "border-blue-500 text-blue-700",
    green: "border-green-500 text-green-700",
    red: "border-red-500 text-red-700",
    purple: "border-purple-500 text-purple-700",
  };
  return (
    <div
      className={`bg-white p-5 rounded-2xl border-b-4 shadow-sm text-center ${c[color]}`}
    >
      <p className="text-[10px] font-black uppercase opacity-60 mb-1">
        {label}
      </p>
      <p className="text-2xl font-black">
        {value?.toLocaleString("en-US")}
        <span className="text-xs font-normal mr-1">
          {isHours ? "ساعة" : "د.ك"}
        </span>
      </p>
    </div>
  );
}

function ActionButton({ onClick, label, color }) {
  const c = {
    blue: "bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border-blue-200",
    purple:
      "bg-purple-50 text-purple-600 hover:bg-purple-600 hover:text-white border-purple-200",
    green:
      "bg-green-50 text-green-600 hover:bg-green-600 hover:text-white border-green-200",
    teal: "bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white border-teal-200",
    red: "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border-red-200",
    amber:
      "bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white border-amber-200",
    slate:
      "bg-slate-100 text-slate-600 hover:bg-slate-600 hover:text-white border-slate-300",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${c[color]}`}
    >
      {label}
    </button>
  );
}

function Modal({ isVisible, onClose, title, children, wide }) {
  if (!isVisible) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className={`bg-white w-full ${wide ? "max-w-3xl" : "max-w-md"} rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
          <h3 className="font-black text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-sm text-slate-400 font-bold hover:bg-slate-200"
          >
            ✕
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}