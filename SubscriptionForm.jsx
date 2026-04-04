import { useState, useEffect } from "react";
import Select from "react-select";

// ─── تخصيص شكل react-select ليتوافق مع تصميم النظام ───
const rsStyles = () => ({
  control: (base, state) => ({
    ...base,
    direction: "rtl",
    borderRadius: 12,
    border: `1.5px solid ${state.isFocused ? "#6366f1" : "#e2e8f0"}`,
    boxShadow: state.isFocused ? "0 0 0 3px rgba(99,102,241,0.12)" : "none",
    background: state.isDisabled ? "#f1f5f9" : "#f8fafc",
    minHeight: 44,
    fontSize: 14,
    fontFamily: "inherit",
    cursor: state.isDisabled ? "not-allowed" : "pointer",
    transition: "border-color .15s, box-shadow .15s",
    "&:hover": { borderColor: state.isFocused ? "#6366f1" : "#cbd5e1" },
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
    background: state.isSelected ? "#eef2ff" : state.isFocused ? "#f8fafc" : "transparent",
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
  clearIndicator: (base) => ({ ...base, color: "#94a3b8", cursor: "pointer", padding: "0 4px" }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 13, color: "#94a3b8", direction: "rtl" }),
});

// wrapper بسيط: string value <-> { value, label }
function RS({ options, value, onChange, placeholder = "اختر...", isDisabled = false, isClearable = false }) {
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
      styles={rsStyles()}
      noOptionsMessage={() => "لا توجد نتائج"}
    />
  );
}

// ─── المكوّن الرئيسي ───
export default function SubscriptionForm() {
  const [setupData, setSetupData] = useState({ regions: [], years: [], subjects: [], teachers: [] });
  const [financialAccounts, setFinancialAccounts] = useState([]);

  const [formData, setFormData] = useState({
    subscriptionDate: "",
    phone: "",
    region: "",
    grade: "",
    paymentMethod: "",
    notes: "",
    remainingDueDate: "",
  });

  const [teachers, setTeachers] = useState([
    { teacherName: "", subject: "", hours: "", amount: "", paidAmount: "" },
  ]);

  useEffect(() => {
    Promise.all([
      fetch("/api/settings/regions").then((r) => r.json()),
      fetch("/api/settings/academic-years").then((r) => r.json()),
      fetch("/api/settings/subjects").then((r) => r.json()),
      fetch("/api/settings/teachers").then((r) => r.json()),
      fetch("/api/settings/financial-accounts").then((r) => r.json()),
    ])
      .then(([regs, yrs, subs, tchs, accounts]) => {
        setSetupData({ regions: regs || [], years: yrs || [], subjects: subs || [], teachers: tchs || [] });
        setFinancialAccounts(accounts || []);
      })
      .catch((err) => console.error("خطأ في جلب بيانات الإعدادات:", err));
  }, []);

  const totalAmount     = teachers.reduce((t, r) => t + Number(r.amount     || 0), 0);
  const totalPaidAmount = teachers.reduce((t, r) => t + Number(r.paidAmount || 0), 0);
  const totalRemaining  = totalAmount - totalPaidAmount;

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleTeacherChange = (index, e) => {
    const updated = [...teachers];
    updated[index][e.target.name] = e.target.value;
    if (e.target.name === "subject") updated[index].teacherName = "";
    setTeachers(updated);
  };

  const addTeacher    = () => setTeachers([...teachers, { teacherName: "", subject: "", hours: "", amount: "", paidAmount: "" }]);
  const removeTeacher = (index) => setTeachers(teachers.filter((_, i) => i !== index));

 const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. التحقق من ملء جميع الحقول الأساسية للعميل
    if (!formData.subscriptionDate || !formData.phone || !formData.region || !formData.grade || !formData.paymentMethod) {
      alert("⚠️ يرجى التأكد من ملء جميع بيانات العميل الأساسية (التاريخ، الهاتف، المنطقة، الصف، وطريقة الدفع) قبل الحفظ.");
      return;
    }

    // 2. التحقق من ملء جميع بيانات المواد والمعلمين
    for (let i = 0; i < teachers.length; i++) {
      const t = teachers[i];
      if (!t.subject || !t.teacherName || !t.hours || t.amount === "" || t.paidAmount === "") {
        alert(`⚠️ يرجى إكمال جميع الخانات الفارغة للمادة رقم ${i + 1} (المادة، المعلم/ة، الساعات، المبلغ، والمدفوع).`);
        return;
      }
    }

    // جلب اسم المستخدم الحالي من localStorage
    let createdBy = "";
    try {
      const savedUser = localStorage.getItem("systemUser");
      if (savedUser) createdBy = JSON.parse(savedUser).name || JSON.parse(savedUser).username || "";
    } catch {}

    const payload = {
      ...formData,
      teachersDetails: teachers,
      totalAmount,
      paidAmount: totalPaidAmount,
      remainingAmount: totalRemaining,
      createdBy,
    };
    
    try {
      const response = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      const resData = await response.json(); // قراءة الرد من السيرفر

      if (response.ok) {
        alert("✅ تم تسجيل الاشتراك بنجاح!");
        setFormData({ subscriptionDate: "", phone: "", region: "", grade: "", paymentMethod: "", notes: "", remainingDueDate: "" });
        setTeachers([{ teacherName: "", subject: "", hours: "", amount: "", paidAmount: "" }]);
      } else {
        // إظهار رسالة الخطأ القادمة من السيرفر (مثل تكرار رقم الهاتف)
        alert(resData.message || "حدث خطأ أثناء التسجيل");
      }
    } catch {
      alert("❌ لا يمكن الاتصال بالخادم!");
    }
  };

  const inputStyle =
    "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:opacity-50";

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-2 sm:p-0 animate-fade-in">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800">تسجيل اشتراك جديد</h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">أدخل بيانات العميل والمواد لاحتساب الإجماليات.</p>
        </div>
        <div className="hidden sm:flex w-12 h-12 bg-blue-50 text-blue-600 rounded-xl items-center justify-center text-2xl shadow-inner">📝</div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ───── 1. بيانات العميل ───── */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-blue-500"></div>
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <span>👤</span> بيانات العميل الأساسية
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* تاريخ الاشتراك */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">تاريخ الاشتراك</label>
              <input
                type="date" name="subscriptionDate" required
                value={formData.subscriptionDate} onChange={handleInputChange}
                className={inputStyle}
              />
            </div>

            {/* رقم الهاتف */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">رقم الهاتف</label>
              <input
                type="text" name="phone" required
                value={formData.phone} onChange={handleInputChange}
                className={inputStyle} placeholder="01xxxxxxxxx" dir="ltr"
              />
            </div>

            {/* المنطقة */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">المنطقة</label>
              <RS
                options={setupData.regions.map((r) => ({ value: r.name, label: r.name }))}
                value={formData.region}
                onChange={(val) => setFormData({ ...formData, region: val })}
                placeholder="اختر المنطقة..."
                isClearable
              />
            </div>

            {/* الصف الدراسي */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 mb-1 uppercase">الصف الدراسي</label>
              <RS
                options={setupData.years.map((y) => ({ value: y.name, label: y.name }))}
                value={formData.grade}
                onChange={(val) => {
                  setFormData({ ...formData, grade: val });
                  setTeachers(teachers.map((t) => ({ ...t, subject: "", teacherName: "" })));
                }}
                placeholder="اختر الصف..."
                isClearable
              />
            </div>
          </div>
        </div>

        {/* ───── 2. المواد والمعلم/ةن ───── */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-indigo-500"></div>
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <h3 className="text-lg font-bold text-slate-800">📚 المواد والمعلم/ةن</h3>
            <button
              type="button" onClick={addTeacher}
              className="w-full sm:w-auto bg-indigo-50 text-indigo-700 font-bold px-5 py-2 rounded-xl text-sm border border-indigo-100 hover:bg-indigo-100 transition-all"
            >
              + إضافة مادة أخرى
            </button>
          </div>

          <div className="space-y-4">
            {teachers.map((teacher, index) => {
              const availableSubjects = setupData.subjects.filter((s) => s.academicYear?.name === formData.grade);
              const availableTeachers = setupData.teachers.filter((t) => t.isActive === true);

              return (
                <div key={index} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 relative group">

                  {/* المادة */}
                  <div className="lg:col-span-1">
                    <label className="text-[10px] font-bold text-slate-400 mb-1 block">المادة</label>
                    <RS
                      options={availableSubjects.map((s) => ({ value: s.name, label: s.name }))}
                      value={teacher.subject}
                      onChange={(val) => handleTeacherChange(index, { target: { name: "subject", value: val } })}
                      placeholder="المادة..."
                      isDisabled={!formData.grade}
                    />
                  </div>

                  {/* المعلم/ة*/}
                  <div className="lg:col-span-1">
                    <label className="text-[10px] font-bold text-slate-400 mb-1 block">المعلم/ة</label>
                    <RS
                      options={availableTeachers.map((t) => ({ value: t.name, label: t.name }))}
                      value={teacher.teacherName}
                      onChange={(val) => handleTeacherChange(index, { target: { name: "teacherName", value: val } })}
                      placeholder="المعلم/ة.."
                    />
                  </div>

                  {/* الساعات */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 mb-1 block">الساعات</label>
                    <input type="number" name="hours" required value={teacher.hours}
                      onChange={(e) => handleTeacherChange(index, e)}
                      className={inputStyle} min="0.5" step="any" placeholder="0" />
                  </div>

                  {/* المبلغ */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 mb-1 block">المبلغ</label>
                    <input type="number" name="amount" required value={teacher.amount}
                      onChange={(e) => handleTeacherChange(index, e)}
                      className={inputStyle} min="0" step="any" placeholder="0" />
                  </div>

                  {/* المدفوع */}
                  <div>
                    <label className="text-[10px] font-black text-green-600 mb-1 block">المدفوع</label>
                    <input type="number" name="paidAmount" required value={teacher.paidAmount}
                      onChange={(e) => handleTeacherChange(index, e)}
                      className={`${inputStyle} !bg-green-50 !border-green-200 !text-green-700 font-bold`}
                      min="0" step="any" placeholder="0" />
                  </div>

                  {/* المتبقي + حذف */}
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] font-black text-red-500 mb-1 block">المتبقي</label>
                      <input type="number" readOnly
                        value={(teacher.amount || 0) - (teacher.paidAmount || 0)}
                        className="w-full bg-slate-200 border border-slate-300 text-slate-500 font-bold rounded-xl p-3 text-sm cursor-not-allowed" />
                    </div>
                    {teachers.length > 1 && (
                      <button type="button" onClick={() => removeTeacher(index)}
                        className="bg-red-50 text-red-500 p-3 rounded-xl border border-red-100 hover:bg-red-500 hover:text-white transition-all">
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ───── 3. الإجماليات وطريقة الدفع ───── */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-green-500"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard label="الإجمالي" value={totalAmount}     color="slate" />
            <SummaryCard label="المدفوع"  value={totalPaidAmount} color="green" />
            <SummaryCard label="المتبقي"  value={totalRemaining}  color={totalRemaining > 0 ? "red" : "slate"} />

            {/* طريقة الدفع */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">طريقة الدفع</label>
              <RS
                options={financialAccounts.map((acc) => ({ value: acc.name, label: acc.name }))}
                value={formData.paymentMethod}
                onChange={(val) => setFormData({ ...formData, paymentMethod: val })}
                placeholder="اختر الحساب..."
                isClearable
              />
            </div>
          </div>
        </div>

        {/* ───── 4. الملاحظات والتواريخ ───── */}
        <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={`block text-sm font-bold mb-2 ${totalRemaining > 0 ? "text-red-600" : "text-slate-400"}`}>
              📅 تاريخ استحقاق المتبقي
            </label>
            <input
              type="date" name="remainingDueDate"
              required={totalRemaining > 0} disabled={totalRemaining <= 0}
              value={formData.remainingDueDate} onChange={handleInputChange}
              className={`w-full rounded-xl p-3 outline-none border transition-all ${
                totalRemaining > 0
                  ? "bg-red-50 border-red-200 text-red-800 font-bold focus:ring-2 focus:ring-red-500"
                  : "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-60"
              }`}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-600 mb-2">📝 ملاحظات إضافية</label>
            <textarea name="notes" rows="2" value={formData.notes} onChange={handleInputChange}
              className={inputStyle} placeholder="اكتب ملاحظاتك هنا..."></textarea>
          </div>
        </div>

        <button type="submit"
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-2xl text-lg font-black shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
          حفظ الاشتراك 🚀
        </button>
      </form>
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  const colors = {
    slate: "bg-slate-50 border-slate-200 text-slate-800",
    green: "bg-green-50 border-green-200 text-green-700",
    red:   "bg-red-50  border-red-200  text-red-700",
  };
  return (
    <div className={`p-4 rounded-xl border text-center ${colors[color]}`}>
      <p className="text-[10px] font-bold opacity-60 uppercase mb-1">{label}</p>
      <p className="text-xl font-black">{value} <span className="text-xs font-normal">ج.م</span></p>
    </div>
  );
}
