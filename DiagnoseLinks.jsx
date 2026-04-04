import { useState } from "react";

export default function DiagnoseLinks() {
  const [activeTab, setActiveTab] = useState("unlinked");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [unlinkResult, setUnlinkResult] = useState(null);
  const [fixing, setFixing] = useState({});
  const [fixLog, setFixLog] = useState([]);

  const runDiagnosis = async () => {
    setLoading(true); setResult(null); setFixLog([]);
    try {
      const data = await fetch("/api/teacher-reports/diagnose-links").then(r => r.json());
      setResult(data);
    } catch (e) { alert("خطأ: " + e.message); }
    setLoading(false);
  };

  const runUnlinked = async () => {
    setLoading(true); setUnlinkResult(null);
    try {
      const data = await fetch("/api/teacher-reports/unlinked-subscriptions").then(r => r.json());
      setUnlinkResult(data);
    } catch (e) { alert("خطأ: " + e.message); }
    setLoading(false);
  };

  const fixLink = async (issue) => {
    if (!issue.suggestion) { alert("لا يوجد اقتراح إصلاح تلقائي — يرجى التعديل يدوياً."); return; }
    if (!window.confirm(`تغيير اسم المعلم في الاشتراك:\n"${issue.subscriptionTeacher}" → "${issue.suggestion}"\nللطالب: ${issue.phone}؟`)) return;
    const key = issue.subscriptionId + issue.subscriptionTeacher;
    setFixing(f => ({ ...f, [key]: true }));
    try {
      const subData = await fetch("/api/subscriptions").then(r => r.json());
      const sub = subData.find(s => String(s._id) === String(issue.subscriptionId));
      if (!sub) { alert("لم يتم العثور على الاشتراك"); return; }
      const newTeachersDetails = sub.teachersDetails.map(t =>
        (t.teacherName || "").trim() === issue.subscriptionTeacher
          ? { ...t, teacherName: issue.suggestion } : t
      );
      const res = await fetch("/api/subscriptions/" + issue.subscriptionId, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teachersDetails: newTeachersDetails }),
      });
      if (res.ok) {
        setFixLog(l => [...l, issue.phone + " — \"" + issue.subscriptionTeacher + "\" → \"" + issue.suggestion + "\"" ]);
        setResult(r => ({
          ...r,
          issues: r.issues.filter(i => !(String(i.subscriptionId) === String(issue.subscriptionId) && i.subscriptionTeacher === issue.subscriptionTeacher)),
          totalIssues: r.totalIssues - 1,
        }));
      } else { const d = await res.json(); alert("خطأ: " + (d.message || d.error)); }
    } catch (e) { alert("خطأ: " + e.message); }
    setFixing(f => ({ ...f, [key]: false }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 p-2 sm:p-0" dir="rtl">
      <div className="bg-white p-6 rounded-2xl shadow-sm border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-2 h-full bg-orange-500"></div>
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">🔍 تشخيص الربط</h2>
        <p className="text-slate-500 text-sm mt-1">اكتشاف الاشتراكات غير المرتبطة بحصص المعلم</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white p-2 rounded-2xl shadow-sm border">
        <button onClick={() => { setActiveTab("unlinked"); setUnlinkResult(null); }}
          className={"flex-1 py-3 rounded-xl font-bold text-sm transition-all " + (activeTab==="unlinked" ? "bg-orange-500 text-white shadow" : "text-slate-500 hover:bg-slate-50")}>
          📋 مسجلين بدون حصص
        </button>
        <button onClick={() => { setActiveTab("mismatch"); setResult(null); setFixLog([]); }}
          className={"flex-1 py-3 rounded-xl font-bold text-sm transition-all " + (activeTab==="mismatch" ? "bg-orange-500 text-white shadow" : "text-slate-500 hover:bg-slate-50")}>
          🔗 اسم مختلف
        </button>
      </div>

      {/* Tab 1: Unlinked (no sessions at all) */}
      {activeTab === "unlinked" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3 items-start">
            <span className="text-2xl">💡</span>
            <div className="text-sm text-blue-800">
              <p className="font-black mb-1">اشتراكات مسجل فيها معلم لكن الطالب ليس له أي حصة مسجلة</p>
              <p>يعني الطالب موجود في قاعدة البيانات لكن مفيش حصة واحدة نازلة له — ده بيخلي الساعات المحجوزة مش بتظهر في جداول المدرسين.</p>
            </div>
          </div>
          <button onClick={runUnlinked} disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-black py-3 px-6 rounded-xl shadow-md w-full">
            {loading ? "جارٍ الفحص..." : "فحص الاشتراكات بدون حصص 🔍"}
          </button>
          {unlinkResult && (
            <>
              <div className={"rounded-2xl border p-4 flex items-center gap-4 " + (unlinkResult.total === 0 ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200")}>
                <span className="text-3xl">{unlinkResult.total === 0 ? "✅" : "⚠️"}</span>
                <div>
                  <p className={"font-black text-lg " + (unlinkResult.total === 0 ? "text-green-800" : "text-orange-800")}>
                    {unlinkResult.total === 0 ? "كل الطلاب لديهم حصص مسجلة!" : unlinkResult.total + " اشتراك بدون أي حصة مسجلة"}
                  </p>
                  {unlinkResult.total > 0 && <p className="text-sm text-orange-600">هؤلاء الطلاب لا يظهرون في جداول المدرسين لأنه لم يتم تسجيل أي حصة لهم</p>}
                </div>
              </div>
              {unlinkResult.items && unlinkResult.items.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-center">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
                        <tr>
                          <th className="p-4">رقم الهاتف</th>
                          <th className="p-4">المنطقة / الصف</th>
                          <th className="p-4 text-blue-600">المعلم/ة في الاشتراك</th>
                          <th className="p-4">المادة</th>
                          <th className="p-4 text-amber-600">ساعات محجوزة</th>
                          <th className="p-4">تاريخ الاشتراك</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {unlinkResult.items.map((item, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-4 font-bold text-slate-800" dir="ltr">{item.phone}</td>
                            <td className="p-4 text-xs text-slate-500"><p>{item.region}</p><p className="font-bold">{item.grade}</p></td>
                            <td className="p-4"><span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-lg text-xs font-bold">{item.teacherName}</span></td>
                            <td className="p-4 text-xs text-slate-600">{item.subject}</td>
                            <td className="p-4 font-black text-amber-600">{item.bookedHours} ساعة</td>
                            <td className="p-4 text-xs text-slate-500">{item.subscriptionDate ? new Date(item.subscriptionDate).toLocaleDateString("en-US") : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2: Name mismatch */}
      {activeTab === "mismatch" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3 items-start">
            <span className="text-2xl">💡</span>
            <div className="text-sm text-blue-800">
              <p className="font-black mb-1">اشتراكات بها ساعات لكن اسم المعلم مختلف عن اسمه في الحصص</p>
              <p>يحدث بسبب فرق في المسافات أو طريقة كتابة الاسم. الإصلاح التلقائي يوحّد الاسمين.</p>
            </div>
          </div>
          {fixLog.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 space-y-1">
              <p className="font-black text-green-800 mb-2">تم إصلاح {fixLog.length} اشتراك</p>
              {fixLog.map((l, i) => <p key={i} className="text-xs text-green-700 font-bold">{l}</p>)}
            </div>
          )}
          <button onClick={runDiagnosis} disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-black py-3 px-6 rounded-xl shadow-md w-full">
            {loading ? "جارٍ الفحص..." : "فحص عدم التطابق 🔍"}
          </button>
          {result && (
            <>
              <div className={"rounded-2xl border p-4 flex items-center gap-4 " + (result.totalIssues === 0 ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200")}>
                <span className="text-3xl">{result.totalIssues === 0 ? "✅" : "⚠️"}</span>
                <p className={"font-black text-lg " + (result.totalIssues === 0 ? "text-green-800" : "text-orange-800")}>
                  {result.totalIssues === 0 ? "لا يوجد تعارض في الأسماء!" : result.totalIssues + " اشتراك يحتاج مراجعة"}
                </p>
              </div>
              {result.issues && result.issues.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-center">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b-2 border-slate-300">
                        <tr>
                          <th className="p-4">هاتف</th>
                          <th className="p-4 text-orange-600">اسم في الاشتراك</th>
                          <th className="p-4 text-slate-500">أسماء في الحصص</th>
                          <th className="p-4 text-green-600">اقتراح</th>
                          <th className="p-4">إجراء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {result.issues.map((issue, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-4 font-bold" dir="ltr">{issue.phone}</td>
                            <td className="p-4"><span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs font-bold">{issue.subscriptionTeacher}</span></td>
                            <td className="p-4">
                              <div className="flex flex-wrap gap-1 justify-center">
                                {(issue.sessionTeachersForPhone||[]).map((t,j)=>(
                                  <span key={j} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">{t}</span>
                                ))}
                              </div>
                            </td>
                            <td className="p-4">{issue.suggestion ? <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">{issue.suggestion}</span> : <span className="text-slate-300 text-xs">يدوي</span>}</td>
                            <td className="p-4">
                              {issue.suggestion ? (
                                <button onClick={() => fixLink(issue)} disabled={fixing[issue.subscriptionId + issue.subscriptionTeacher]}
                                  className="bg-green-50 text-green-700 hover:bg-green-600 hover:text-white px-3 py-2 rounded-xl text-xs font-bold border border-green-200 transition-all disabled:opacity-50">
                                  {fixing[issue.subscriptionId + issue.subscriptionTeacher] ? "..." : "إصلاح ✅"}
                                </button>
                              ) : <span className="text-slate-400 text-xs">يدوي</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
