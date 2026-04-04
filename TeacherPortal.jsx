import { useState, useEffect } from "react";

// بطاقة بيانات الطالب
function StudentInfoCard({ phone, myStudents, mySessions }) {
  if (!phone) return null;

  const student = myStudents.find(s => s.phone === phone);
  if (!student) return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-amber-700 font-bold text-sm">
      ⚠️ هذا الطالب غير مسجل معك
    </div>
  );

  const consumed = mySessions
    .filter(s => s.phone === phone)
    .reduce((sum, s) => sum + Number(s.hours), 0);
  const booked = Number(student.bookedHours || 0);
  const remaining = booked - consumed;
  const pct = booked > 0 ? Math.round((consumed / booked) * 100) : 0;

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-2xl overflow-hidden">
      <div className="bg-blue-600 px-4 py-2.5 flex items-center justify-between">
        <p className="text-white font-black text-sm">📋 بيانات الطالب</p>
        <p className="text-blue-200 font-mono text-sm" dir="ltr">{phone}</p>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <InfoBox label="المنطقة"       value={student.region || "—"} />
          <InfoBox label="الصف"          value={student.grade || "—"} />
          <InfoBox label="المادة"        value={student.subject || "—"} />
          <InfoBox label="تاريخ الاشتراك" value={student.subscriptionDate ? new Date(student.subscriptionDate).toLocaleDateString("en-US") : "—"} />
          <InfoBox label="ساعات محجوزة"  value={`${booked} ساعة`}  color="blue" />
          <InfoBox label="ساعات تمت"     value={`${consumed} ساعة`} color="indigo" />
          <InfoBox label="الباقي"        value={`${remaining} ساعة`} color={remaining <= 0 ? "red" : "green"} />
          <InfoBox label="تم تدريسه"     value={`${consumed} ساعة`} color="indigo" />
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-blue-600 mb-1">
            <span>نسبة الإنجاز</span>
            <span>{pct}%</span>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-2.5">
            <div className="bg-blue-500 h-2.5 rounded-full transition-all" style={{ width: `${Math.min(100, pct)}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoBox({ label, value, color = "slate" }) {
  const colors = {
    slate:  "bg-white border-blue-100 text-slate-700",
    blue:   "bg-blue-50 border-blue-200 text-blue-700",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-700",
    green:  "bg-green-50 border-green-200 text-green-700",
    red:    "bg-red-50 border-red-200 text-red-600",
  };
  return (
    <div className={`rounded-xl p-2.5 border ${colors[color]}`}>
      <p className="text-[9px] font-bold uppercase text-slate-400 mb-0.5">{label}</p>
      <p className="font-black text-sm">{value}</p>
    </div>
  );
}

export default function TeacherPortal({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("sessions");
  const [students, setStudents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [mySpecialty, setMySpecialty] = useState("");
  const [loading, setLoading] = useState(true);

  const [sessionForm, setSessionForm] = useState({
    phone: "",
    teacherName: user.name,
    date: new Date().toISOString().split("T")[0],
    hours: "",
    notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [stuRes, sessRes, techRes] = await Promise.all([
        fetch(`/api/portal/students/${encodeURIComponent(user.name)}`),
        fetch(`/api/portal/sessions/${encodeURIComponent(user.name)}`),
        fetch("/api/settings/teachers"),
      ]);
      const stuData = await stuRes.json();
      setStudents(Array.isArray(stuData) ? stuData : []);
      const sessData = await sessRes.json();
      setSessions(Array.isArray(sessData) ? sessData : []);
      const allTeachers = await techRes.json();
      const me = allTeachers.find(t => t.name === user.name);
      if (me) setMySpecialty(me.specialty || "");
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user.name]);

  const handleSessionSubmit = async (e) => {
    e.preventDefault();
    // التحقق أن الطالب مسجل مع هذا المعلم
    const studentOk = students.find(s => s.phone === sessionForm.phone);
    if (!studentOk) { alert("⚠️ هذا الطالب غير مسجل معك!"); return; }
    try {
      const res = await fetch("/api/customers/sessions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sessionForm),
      });
      const data = await res.json();
      if (res.ok) {
        alert("✅ تم تسجيل الحصة بنجاح!");
        setSessionForm({ ...sessionForm, phone: "", hours: "", notes: "" });
        fetchData();
      } else alert(data.message || "❌ حدث خطأ");
    } catch { alert("خطأ في الاتصال"); }
  };

  // حساب الساعات المنجزة لكل طالب
  const getConsumed = (phone) => sessions.filter(s => s.phone === phone).reduce((sum, s) => sum + Number(s.hours), 0);

  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all";

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-10" dir="rtl">
      <header className="bg-slate-900 text-white p-4 sm:p-6 shadow-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-xl font-black text-blue-400">بوابة المدرسين</h1>
            <p className="text-sm text-slate-300 mt-1 flex items-center gap-2">
              <span>👨‍🏫</span> أ. {user.name} {mySpecialty && <span className="text-slate-400">({mySpecialty})</span>}
            </p>
          </div>
          <button onClick={onLogout} className="w-full sm:w-auto bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-xl text-sm font-bold">تسجيل الخروج</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-3 sm:p-6 space-y-6 mt-4">
        {/* التنقل */}
        <div className="flex gap-2 bg-white p-2 rounded-2xl shadow-sm border">
          <button onClick={() => setActiveTab("sessions")}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${activeTab === "sessions" ? "bg-blue-600 text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}>
            📝 تسجيل حصة
          </button>
          <button onClick={() => setActiveTab("students")}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${activeTab === "students" ? "bg-indigo-600 text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}>
            👥 جدول طلابي ({students.length})
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            {/* تسجيل حصة */}
            {activeTab === "sessions" && (
              <div className="space-y-5">
                <div className="bg-white p-5 sm:p-8 rounded-2xl shadow-sm border">
                  <h2 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-2"><span>📝</span> تسجيل حصة</h2>
                  <form onSubmit={handleSessionSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">رقم الطالب</label>
                        <select required value={sessionForm.phone}
                          onChange={e => setSessionForm({ ...sessionForm, phone: e.target.value })}
                          className={inputStyle}>
                          <option value="">-- اختر الطالب --</option>
                          {students.map((s, i) => <option key={i} value={s.phone}>{s.phone}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">تاريخ الحصة</label>
                        <input type="date" required value={sessionForm.date}
                          onChange={e => setSessionForm({ ...sessionForm, date: e.target.value })}
                          className={inputStyle} />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">ما تم تدريسه (ساعات)</label>
                        <input type="number" required min="0.5" step="0.5" value={sessionForm.hours}
                          onChange={e => setSessionForm({ ...sessionForm, hours: e.target.value })}
                          className={`${inputStyle} !border-blue-300 !bg-blue-50 !text-blue-700 font-black`} />
                      </div>
                    </div>

                    {/* بطاقة بيانات الطالب */}
                    {sessionForm.phone && (
                      <StudentInfoCard
                        phone={sessionForm.phone}
                        myStudents={students}
                        mySessions={sessions}
                      />
                    )}

                    <button type="submit" className="w-full bg-blue-600 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-200">حفظ الحصة ✓</button>
                  </form>
                </div>

                {/* سجل الحصص */}
                <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b font-bold text-slate-700">سجل حصصك ({sessions.length})</div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center text-sm">
                      <thead className="bg-white text-slate-500 border-b"><tr><th className="p-4">التاريخ</th><th className="p-4">الهاتف</th><th className="p-4">الساعات</th></tr></thead>
                      <tbody className="divide-y divide-slate-50">
                        {sessions.map(s => (
                          <tr key={s._id} className="hover:bg-slate-50">
                            <td className="p-4 text-slate-500">{new Date(s.date).toLocaleDateString("en-US")}</td>
                            <td className="p-4 font-black text-slate-800" dir="ltr">{s.phone}</td>
                            <td className="p-4 font-black text-blue-600">{s.hours} ساعة</td>
                          </tr>
                        ))}
                        {sessions.length === 0 && <tr><td colSpan="3" className="p-10 text-slate-400">لا توجد حصص.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* جدول الطلاب */}
            {activeTab === "students" && (
              <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                <div className="p-4 bg-indigo-50 border-b flex items-center justify-between">
                  <h3 className="font-black text-indigo-800">👥 جدول طلابي</h3>
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full">{students.length} طالب • {mySpecialty}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-center text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                      <tr>
                        <th className="p-4">رقم الهاتف</th>
                        <th className="p-4">المنطقة</th>
                        <th className="p-4">الصف</th>
                        <th className="p-4">المادة</th>
                        <th className="p-4">تاريخ الاشتراك</th>
                        <th className="p-4 text-blue-700">محجوزة</th>
                        <th className="p-4 text-indigo-700">تمت / المستحق</th>
                        <th className="p-4 text-green-700">الباقي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map((s, idx) => {
                        const consumed = getConsumed(s.phone);
                        const booked = Number(s.bookedHours || 0);
                        const remaining = booked - consumed;
                        return (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-4 font-black text-slate-800" dir="ltr">{s.phone}</td>
                            <td className="p-4 text-slate-500 text-xs font-bold">{s.region || "—"}</td>
                            <td className="p-4 text-slate-600 text-xs font-bold">{s.grade || "—"}</td>
                            <td className="p-4"><span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2 py-1 rounded">{s.subject || "—"}</span></td>
                            <td className="p-4 text-slate-500 text-sm">{s.subscriptionDate ? new Date(s.subscriptionDate).toLocaleDateString("en-US") : "—"}</td>
                            <td className="p-4 font-black text-blue-600 bg-blue-50/30">{booked} <span className="text-[10px] font-normal text-slate-400">ساعة</span></td>
                            <td className="p-4 font-black text-indigo-600 bg-indigo-50/30">{consumed} <span className="text-[10px] font-normal text-slate-400">ساعة</span></td>
                            <td className={`p-4 font-black ${remaining <= 0 ? "text-red-600 bg-red-50/30" : "text-green-600 bg-green-50/30"}`}>
                              {remaining} <span className="text-[10px] font-normal text-slate-400">ساعة</span>
                            </td>
                          </tr>
                        );
                      })}
                      {students.length === 0 && (
                        <tr><td colSpan="8" className="p-16 text-center"><div className="text-5xl mb-4 opacity-10">👥</div><p className="text-slate-400 font-bold">لا يوجد طلاب مسجلون بعد.</p></td></tr>
                      )}
                    </tbody>
                    {students.length > 0 && (
                      <tfoot className="bg-slate-50 border-t">
                        <tr>
                          <td colSpan="5" className="p-4 font-bold text-slate-600 text-right">الإجمالي</td>
                          <td className="p-4 font-black text-blue-700">{students.reduce((s, st) => s + Number(st.bookedHours||0), 0)} ساعة</td>
                          <td className="p-4 font-black text-indigo-700">{students.reduce((s, st) => s + getConsumed(st.phone), 0)} ساعة</td>
                          <td className="p-4 font-black text-green-700">{students.reduce((s, st) => s + (Number(st.bookedHours||0) - getConsumed(st.phone)), 0)} ساعة</td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
