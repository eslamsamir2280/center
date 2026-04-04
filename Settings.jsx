import { useState, useEffect } from "react";

export default function Settings() {
  const [activeTab, setActiveTab] = useState("governorates");
  const [data, setData] = useState({
    governorates: [],
    regions: [],
    stages: [],
    years: [],
    subjects: [],
    "financial-accounts": [],
  });
  const [form, setForm] = useState({});

  const fetchData = async () => {
    try {
      const [govs, regs, stgs, yrs, subs, accounts] = await Promise.all([
        fetch("/api/settings/governorates").then((r) => r.json()),
        fetch("/api/settings/regions").then((r) => r.json()),
        fetch("/api/settings/stages").then((r) => r.json()),
        fetch("/api/settings/academic-years").then((r) => r.json()),
        fetch("/api/settings/subjects").then((r) => r.json()),
        fetch("/api/settings/financial-accounts").then((r) => r.json()),
      ]);
      setData({
        governorates: govs,
        regions: regs,
        stages: stgs,
        years: yrs,
        subjects: subs,
        "financial-accounts": accounts,
      });
    } catch (error) {
      console.error("خطأ في جلب البيانات", error);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e, endpoint) => {
    e.preventDefault();
    try {
      await fetch(`/api/settings/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm({});
      fetchData();
    } catch (error) {
      alert("حدث خطأ أثناء الحفظ");
    }
  };

  const handleDelete = async (id, endpoint) => {
    if (!window.confirm("هل أنت متأكد من الحذف؟")) return;
    try {
      await fetch(`/api/settings/${endpoint}/${id}`, { method: "DELETE" });
      fetchData();
    } catch (error) {
      alert("حدث خطأ أثناء الحذف");
    }
  };

  const tabs = [
    { id: "governorates", label: "المحافظات", icon: "🗺️" },
    { id: "regions", label: "المناطق", icon: "📍" },
    { id: "stages", label: "المراحل", icon: "🎓" },
    { id: "years", label: "الصفوف", icon: "🏫" },
    { id: "subjects", label: "المواد", icon: "📚" },
    { id: "financial-accounts", label: "الحسابات المالية", icon: "🏦" },
  ];

  const inputStyle =
    "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all";

  const isFinancialTab = activeTab === "financial-accounts";
  const activeAccounts = data["financial-accounts"] || [];

  return (
    <div className="max-w-6xl mx-auto animate-fade-in p-2 sm:p-0 space-y-4 sm:space-y-6">
      <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
            <span>⚙️</span> إعدادات النظام
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">إدارة قوائم النظام الأساسية</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 sm:gap-6">
        <div className="w-full md:w-64 flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setForm({}); }}
              className={`whitespace-nowrap px-4 py-3 rounded-xl transition-all flex items-center gap-2 font-bold text-sm sm:text-base border ${
                activeTab === tab.id
                  ? tab.id === "financial-accounts"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                    : "bg-blue-600 text-white border-blue-600 shadow-md"
                  : "bg-white text-slate-600 border-transparent hover:bg-slate-50"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-5 sm:p-8 relative">
          <div className={`absolute top-0 right-0 w-1.5 h-full rounded-r-2xl ${isFinancialTab ? "bg-emerald-500" : "bg-blue-500"}`}></div>

          <div className="mb-8">
            <h3 className="text-lg font-black text-slate-800 mb-6 border-b pb-4">
              إدارة {tabs.find((t) => t.id === activeTab).label}
            </h3>

            {isFinancialTab ? (
              <>
                <form onSubmit={(e) => handleSubmit(e, "financial-accounts")} className="mb-6">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      required
                      value={form.name || ""}
                      onChange={(e) => setForm({ name: e.target.value })}
                      className={inputStyle}
                      placeholder="مثال: كاش، بنك الأهلي، فودافون كاش..."
                    />
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-6 rounded-xl shadow-lg transition-all whitespace-nowrap"
                    >
                      إضافة
                    </button>
                  </div>
                </form>

                {activeAccounts.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-sm text-center">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
                        <tr>
                          <th className="p-4 text-right">اسم الحساب</th>
                          <th className="p-4 text-green-700">إجمالي الوارد</th>
                          <th className="p-4 text-red-600">إجمالي الصادر</th>
                          <th className="p-4 text-blue-700">الرصيد الحالي</th>
                          <th className="p-4"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300">
                        {activeAccounts.map((acc) => (
                          <tr key={acc._id} className="hover:bg-slate-50">
                            <td className="p-4 font-black text-slate-800 text-right">
                              <span className="flex items-center gap-2">
                                <span>🏦</span>{acc.name}
                              </span>
                            </td>
                            <td className="p-4 font-bold text-green-600">
                              {(acc.totalIn || 0).toLocaleString("en-US")} د.ك
                            </td>
                            <td className="p-4 font-bold text-red-500">
                              {(acc.totalOut || 0).toLocaleString("en-US")} د.ك
                            </td>
                            <td className="p-4">
                              <span className={`font-black px-3 py-1 rounded-full text-sm ${
                                (acc.balance || 0) >= 0 ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700"
                              }`}>
                                {(acc.balance || 0).toLocaleString("en-US")} د.ك
                              </span>
                            </td>
                            <td className="p-4">
                              <button
                                onClick={() => handleDelete(acc._id, "financial-accounts")}
                                className="text-red-400 hover:text-red-600 transition-colors"
                              >
                                🗑️
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-emerald-50 border-t-2 border-emerald-100">
                        <tr>
                          <td className="p-3 font-black text-emerald-800 text-right">الإجمالي</td>
                          <td className="p-3 font-black text-green-700">
                            {activeAccounts.reduce((s, a) => s + (a.totalIn || 0), 0).toLocaleString("en-US")} د.ك
                          </td>
                          <td className="p-3 font-black text-red-600">
                            {activeAccounts.reduce((s, a) => s + (a.totalOut || 0), 0).toLocaleString("en-US")} د.ك
                          </td>
                          <td className="p-3 font-black text-blue-700">
                            {activeAccounts.reduce((s, a) => s + (a.balance || 0), 0).toLocaleString("en-US")} د.ك
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 text-sm bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-4xl mb-3 opacity-30">🏦</div>
                    لا توجد حسابات مالية مسجلة. أضف حساباً للبدء.
                  </div>
                )}
              </>
            ) : (
              <>
                <form
                  onSubmit={(e) => handleSubmit(e, activeTab === "years" ? "academic-years" : activeTab)}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                        الاسم
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name || ""}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={inputStyle}
                        placeholder={`اسم ال${tabs.find((t) => t.id === activeTab).label.slice(0, -1)}...`}
                      />
                    </div>

                    {activeTab === "regions" && (
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">المحافظة</label>
                        <select
                          required
                          value={form.governorate || ""}
                          onChange={(e) => setForm({ ...form, governorate: e.target.value })}
                          className={inputStyle}
                        >
                          <option value="">-- اختر --</option>
                          {data.governorates.map((g) => (
                            <option key={g._id} value={g._id}>{g.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {activeTab === "years" && (
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">المرحلة</label>
                        <select
                          required
                          value={form.stage || ""}
                          onChange={(e) => setForm({ ...form, stage: e.target.value })}
                          className={inputStyle}
                        >
                          <option value="">-- اختر --</option>
                          {data.stages.map((s) => (
                            <option key={s._id} value={s._id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {activeTab === "subjects" && (
                      <>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">المرحلة</label>
                          <select
                            required
                            value={form.stage || ""}
                            onChange={(e) => setForm({ ...form, stage: e.target.value, academicYear: "" })}
                            className={inputStyle}
                          >
                            <option value="">-- اختر --</option>
                            {data.stages.map((s) => (
                              <option key={s._id} value={s._id}>{s.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">الصف</label>
                          <select
                            required
                            value={form.academicYear || ""}
                            onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                            disabled={!form.stage}
                            className={inputStyle}
                          >
                            <option value="">-- اختر --</option>
                            {data.years
                              .filter((y) => y.stage?._id === form.stage)
                              .map((y) => (
                                <option key={y._id} value={y._id}>{y.name}</option>
                              ))}
                          </select>
                        </div>
                      </>
                    )}

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-3 rounded-xl shadow-lg transition-all"
                    >
                      إضافة
                    </button>
                  </div>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
                  {(data[activeTab] || []).map((item) => (
                    <div
                      key={item._id}
                      className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100 hover:border-blue-200 transition-all group"
                    >
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 text-sm">{item.name}</span>
                        {(activeTab === "regions" || activeTab === "years" || activeTab === "subjects") && (
                          <span className="text-[10px] text-blue-500 font-bold mt-0.5">
                            {item.governorate?.name || item.stage?.name || item.academicYear?.name}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleDelete(item._id, activeTab === "years" ? "academic-years" : activeTab)}
                        className="text-red-400 hover:text-red-600 transition-colors p-1"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                  {(data[activeTab] || []).length === 0 && (
                    <div className="col-span-full py-10 text-center text-slate-400 text-sm">
                      لا توجد بيانات مسجلة.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
