import { useState, useEffect } from "react";

export default function GroupAttendance() {
  const [activeTab, setActiveTab] = useState("attendance");
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // حالات إدارة المجموعات
  const [groupForm, setGroupForm] = useState({
    name: "",
    teacherName: "",
    subject: "",
  });
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [studentPhoneToAdd, setStudentPhoneToAdd] = useState("");

  const [attendanceForm, setAttendanceForm] = useState({
    groupId: "",
    date: new Date().toISOString().split("T")[0],
    hours: "2",
  });
  const [attendingStudents, setAttendingStudents] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [gRes, tRes, cRes] = await Promise.all([
        fetch("/api/groups"),
        fetch("/api/settings/teachers"),
        fetch("/api/customers/list"),
      ]);
      setGroups(await gRes.json());
      setTeachers(await tRes.json());
      setCustomers(await cRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(groupForm),
      });
      if (res.ok) {
        alert("تم إنشاء المجموعة بنجاح!");
        setGroupForm({ name: "", teacherName: "", subject: "" });
        fetchData();
      }
    } catch (err) {
      alert("خطأ في الاتصال");
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!selectedGroup || !studentPhoneToAdd) return;
    if (selectedGroup.students.some((s) => s.phone === studentPhoneToAdd)) {
      alert("هذا الطالب موجود بالفعل!");
      return;
    }
    const updatedStudents = [
      ...selectedGroup.students,
      { phone: studentPhoneToAdd },
    ];
    try {
      const res = await fetch(
        `/api/groups/${selectedGroup._id}/students`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents }),
        },
      );
      if (res.ok) {
        setStudentPhoneToAdd("");
        fetchData();
        setSelectedGroup({ ...selectedGroup, students: updatedStudents });
      }
    } catch (err) {
      alert("خطأ");
    }
  };

  const handleRemoveStudent = async (phone) => {
    const updatedStudents = selectedGroup.students.filter(
      (s) => s.phone !== phone,
    );
    try {
      await fetch(
        `/api/groups/${selectedGroup._id}/students`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents }),
        },
      );
      fetchData();
      setSelectedGroup({ ...selectedGroup, students: updatedStudents });
    } catch (err) {
      alert("خطأ");
    }
  };

  const handleAttendanceSubmit = async (e) => {
    e.preventDefault();
    if (attendingStudents.length === 0) {
      alert("يرجى تحديد طالب واحد على الأقل!");
      return;
    }
    if (
      !window.confirm(
        `سيتم خصم ${attendanceForm.hours} ساعات من ${attendingStudents.length} طلاب. هل أنت متأكد؟`,
      )
    )
      return;
    try {
      const res = await fetch("/api/groups/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: attendanceForm.groupId,
          date: attendanceForm.date,
          hours: attendanceForm.hours,
          attendingPhones: attendingStudents,
        }),
      });
      const result = await res.json();
      if (res.ok) {
        let msg = `✅ تم تسجيل الحضور لـ ${result.successes.length} طلاب بنجاح.\n`;
        if (result.failures.length > 0) {
          msg += `\n❌ فشل التسجيل لـ ${result.failures.length} طلاب بسبب نفاذ الرصيد:\n`;
          result.failures.forEach(
            (f) => (msg += `- ${f.phone}: ${f.reason}\n`),
          );
        }
        alert(msg);
        setAttendingStudents([]);
      }
    } catch (err) {
      alert("خطأ في الاتصال");
    }
  };

  const inputStyle =
    "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all";

  if (loading)
    return (
      <div className="flex justify-center py-20">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in font-sans p-2 sm:p-0">
      {/* الترويسة - متجاوبة */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-right">
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center justify-center md:justify-start gap-2">
            <span>👨‍👩‍👧‍👦</span> تحضير المجموعات
          </h2>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 w-full md:w-auto">
          <button
            onClick={() => setActiveTab("attendance")}
            className={`flex-1 md:flex-none px-4 sm:px-6 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === "attendance" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
          >
            تسجيل الحضور
          </button>
          <button
            onClick={() => setActiveTab("manage")}
            className={`flex-1 md:flex-none px-4 sm:px-6 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === "manage" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
          >
            إدارة المجموعات
          </button>
        </div>
      </div>

      {/* تبويب تسجيل الحضور */}
      {activeTab === "attendance" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
            <h3 className="text-lg font-black text-slate-800 mb-5 border-b pb-2">
              إعدادات الحصة
            </h3>
            <form onSubmit={handleAttendanceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  اختر المجموعة
                </label>
                <select
                  required
                  value={attendanceForm.groupId}
                  onChange={(e) => {
                    setAttendanceForm({
                      ...attendanceForm,
                      groupId: e.target.value,
                    });
                    setAttendingStudents([]);
                  }}
                  className={inputStyle}
                >
                  <option value="">-- حدد المجموعة --</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.name} (أ. {g.teacherName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  تاريخ الحصة
                </label>
                <input
                  type="date"
                  required
                  value={attendanceForm.date}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      date: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  ساعات الحصة
                </label>
                <input
                  type="number"
                  required
                  min="0.5"
                  step="0.5"
                  value={attendanceForm.hours}
                  onChange={(e) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      hours: e.target.value,
                    })
                  }
                  className={`${inputStyle} !text-indigo-700 !font-black`}
                />
              </div>
              <button
                type="submit"
                disabled={!attendanceForm.groupId}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black py-3.5 rounded-xl shadow-lg transition-all"
              >
                حفظ التحضير
              </button>
            </form>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-5 border-b pb-2 gap-2">
              <h3 className="text-lg font-black text-slate-800">
                كشف أسماء الطلاب
              </h3>
              <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">
                حضور: {attendingStudents.length}
              </span>
            </div>
            {!attendanceForm.groupId ? (
              <div className="text-center py-20 text-slate-400 font-medium">
                يرجى اختيار المجموعة.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {groups
                  .find((g) => g._id === attendanceForm.groupId)
                  ?.students.map((s, i) => {
                    const isAttending = attendingStudents.includes(s.phone);
                    return (
                      <div
                        key={i}
                        onClick={() => {
                          if (isAttending)
                            setAttendingStudents(
                              attendingStudents.filter(
                                (phone) => phone !== s.phone,
                              ),
                            );
                          else
                            setAttendingStudents([
                              ...attendingStudents,
                              s.phone,
                            ]);
                        }}
                        className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${isAttending ? "bg-indigo-50 border-indigo-200 shadow-sm" : "bg-white border-slate-200 hover:border-indigo-300"}`}
                      >
                        <input
                          type="checkbox"
                          checked={isAttending}
                          readOnly
                          className="w-6 h-6 rounded text-indigo-600 pointer-events-none"
                        />
                        <span
                          className={`font-bold text-base tracking-wider ${isAttending ? "text-indigo-800" : "text-slate-600"}`}
                          dir="ltr"
                        >
                          {s.phone}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* تبويب إدارة المجموعات */}
      {activeTab === "manage" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          <div className="md:col-span-1 space-y-6">
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-black text-slate-800 mb-4 border-b pb-2">
                إنشاء مجموعة
              </h3>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    اسم المجموعة
                  </label>
                  <input
                    type="text"
                    required
                    value={groupForm.name}
                    onChange={(e) =>
                      setGroupForm({ ...groupForm, name: e.target.value })
                    }
                    className={inputStyle}
                    placeholder="مثال: مجموعة العربي"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    المعلم/ة
                  </label>
                  <select
                    required
                    value={groupForm.teacherName}
                    onChange={(e) => {
                      const tName = e.target.value;
                      const teacher = teachers.find((t) => t.name === tName);
                      setGroupForm({
                        ...groupForm,
                        teacherName: tName,
                        subject: teacher ? teacher.specialty : "",
                      });
                    }}
                    className={inputStyle}
                  >
                    <option value="">-- اختر المعلم/ة--</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    المادة
                  </label>
                  <input
                    type="text"
                    value={groupForm.subject}
                    readOnly
                    className={`${inputStyle} bg-slate-100 cursor-not-allowed`}
                    placeholder="تُحدد تلقائياً"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-800 text-white font-bold py-3 rounded-xl hover:bg-slate-900 transition-all"
                >
                  إنشاء المجموعة
                </button>
              </form>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-sm font-bold text-slate-500 mb-3 uppercase">
                المجموعات الحالية
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                {groups.map((g) => (
                  <button
                    key={g._id}
                    onClick={() => setSelectedGroup(g)}
                    className={`w-full text-right p-3 rounded-xl border transition-all ${selectedGroup?._id === g._id ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold" : "bg-slate-50 border-slate-100"}`}
                  >
                    <div className="font-bold text-sm">{g.name}</div>
                    <div className="text-[10px] mt-1 opacity-70">
                      أ. {g.teacherName} | {g.students.length} طالب
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            {selectedGroup ? (
              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-indigo-500"></div>
                <h3 className="text-lg sm:text-xl font-black text-slate-800 mb-1">
                  إضافة طلاب لـ: {selectedGroup.name}
                </h3>
                <form
                  onSubmit={handleAddStudent}
                  className="flex flex-col sm:flex-row gap-2 mb-6 bg-slate-50 p-4 rounded-xl mt-4 border"
                >
                  <input
                    type="text"
                    required
                    value={studentPhoneToAdd}
                    onChange={(e) => setStudentPhoneToAdd(e.target.value)}
                    className={inputStyle}
                    placeholder="رقم الطالب..."
                    dir="ltr"
                    list="customersListT"
                  />
                  <datalist id="customersListT">
                    {customers.map((c) => (
                      <option key={c._id} value={c._id} />
                    ))}
                  </datalist>
                  <button
                    type="submit"
                    className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold whitespace-nowrap"
                  >
                    إضافة ➕
                  </button>
                </form>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedGroup.students.map((s, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center bg-white border p-3 rounded-xl shadow-sm"
                    >
                      <span
                        className="font-bold text-slate-700 text-sm"
                        dir="ltr"
                      >
                        {s.phone}
                      </span>
                      <button
                        onClick={() => handleRemoveStudent(s.phone)}
                        className="text-red-400 font-bold p-1 hover:bg-red-50 rounded"
                      >
                        حذف ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center min-h-[300px] text-slate-400 font-bold text-center p-6">
                اختر مجموعة من القائمة اليمنى (أو السفلى في الموبايل) لإدارة
                طلابها
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
