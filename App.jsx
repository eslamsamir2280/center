import { useState, useEffect } from "react";
import Login from "./Login";
import TeacherPortal from "./TeacherPortal";
import SubscriptionForm from "./SubscriptionForm";
import SubscriptionsList from "./SubscriptionsList";
import Settings from "./Settings";
import TeachersData from "./TeachersData";
import ReceiptsList from "./ReceiptsList";
import RefundsList from "./RefundsList";
import CustomersDashboard from "./CustomersDashboard";
import TeacherSchedules from "./TeacherSchedules";
import Dashboard from "./Dashboard";
import RenewedSubscriptions from "./RenewedSubscriptions";
import RenewalsLog from "./RenewalsLog";
import TeachersReport from "./TeachersReport";
import TeacherSalaries from "./TeacherSalaries";
import UserManagement from "./UserManagement";
import SubscriptionsReport from "./SubscriptionsReport";
import PWAManager, { registerSW } from "./PWAManager";
import Trash from "./Trash";
import DiagnoseLinks from "./DiagnoseLinks";
import TeacherAdvances from "./TeacherAdvances";

function App() {
  registerSW();
  const [user, setUser] = useState(null);
  const [activeTab, _setTab] = useState(() => sessionStorage.getItem("activeTab") || "dashboard");
  const [renewalsPhone, setRenewalsPhone] = useState("");

  const setActiveTab = (tab, phone = "") => {
    sessionStorage.setItem("activeTab", tab);
    _setTab(tab);
    if (phone) setRenewalsPhone(phone);
  };
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("systemUser");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  useEffect(() => { setIsMobileMenuOpen(false); }, [activeTab]);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("systemUser", JSON.stringify(userData));
  };

  const handleLogout = () => { setUser(null); localStorage.removeItem("systemUser"); };

  if (!user) return <Login onLogin={handleLogin} />;
  if (user.role === "teacher") return <TeacherPortal user={user} onLogout={handleLogout} />;

  const can = (section, action = "view") => {
    if (user.role === "admin") return true;
    return !!user.permissions?.[section]?.[action];
  };

  const NavButton = ({ tab, icon, label, reqPerm }) => {
    if (reqPerm && !can(reqPerm)) return null;
    return (
      <button onClick={() => setActiveTab(tab)} className={`w-full flex items-center gap-3 text-right px-4 py-3.5 rounded-xl font-bold transition-all duration-200 ${activeTab === tab ? "bg-gradient-to-l from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-900/50" : "text-slate-300 hover:bg-slate-800/80 hover:text-white"}`}>
        <span className="text-3xl w-8 text-center">{icon}</span>
        <span className="text-lg">{label}</span>
      </button>
    );
  };

  const roleLabel = { admin: "مدير عام", supervisor: "مشرف", receptionist: "موظف استقبال", viewer: "مشاهد" };

  return (
    <div className="flex h-screen bg-[#f4f7fb] font-sans overflow-hidden" dir="rtl">
      {/* Mobile menu button */}
      <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="lg:hidden fixed top-4 right-4 z-50 p-3 bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-700">
        {isMobileMenuOpen ? "✕" : "☰"}
      </button>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 right-0 z-40 w-72 bg-[#0f172a] text-white flex flex-col shadow-2xl transition-transform duration-300 transform ${isMobileMenuOpen ? "translate-x-0" : "translate-x-full"} lg:translate-x-0 lg:static lg:inset-auto`}>
        {/* Header */}
        <div className="p-6 border-b border-slate-800/60 bg-[#1e293b]/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg font-black">م</div>
            <div>
              <h1 className="text-lg font-black text-white">معهد المتفوقين التعليمي</h1>
              <p className="text-xs text-blue-400 font-bold tracking-wider uppercase mt-0.5">إدارة الاشتراكات 🎓</p>
            </div>
          </div>
          {/* User badge */}
          <div className="bg-slate-800/50 rounded-xl p-2.5 flex items-center gap-3 mt-4 border border-slate-700/50">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-base font-black">{user.name?.charAt(0)}</div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">{roleLabel[user.role] || user.role}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-4 overflow-y-auto scrollbar-hide">
          <div className="mb-6">
            <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">الرئيسية</p>
            <NavButton tab="dashboard" icon="📊" label="لوحة القيادة" reqPerm="dashboard" />
          </div>

          {(can("subscriptions", "view") || can("subscriptions", "add")) && (
            <div className="mb-6">
              <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">الاشتراكات</p>
              <div className="space-y-1.5">
                {can("subscriptions", "add") && <NavButton tab="form" icon="➕" label="تسجيل جديد" />}
                {can("subscriptions", "view") && <NavButton tab="list" icon="📄" label="سجل الاشتراكات" />}
                {can("subscriptions", "view") && <NavButton tab="renewals-log" icon="🔄" label="سجل التجديدات" />}
              </div>
            </div>
          )}

          {(can("receipts", "view") || can("refunds", "view")) && (
            <div className="mb-6">
              <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">الماليات</p>
              <div className="space-y-1.5">
                {can("receipts", "view") && <NavButton tab="receipts" icon="💰" label="سندات القبض" />}
                {can("refunds", "view") && <NavButton tab="refunds" icon="📉" label="سندات المرتجعات" />}
                {can("receipts", "view") && <NavButton tab="teacher-advances" icon="💸" label="سلف المدرسين" />}
              </div>
            </div>
          )}

          {can("customers", "view") && (
            <div className="mb-6">
              <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">الإدارة</p>
              <div className="bg-slate-800/30 rounded-xl border border-slate-800/50 py-2">
                <div className="flex items-center gap-3 px-4 py-2 mb-1 text-slate-300 select-none">
                  <span className="text-3xl w-8 text-center">👥</span>
                  <span className="text-lg font-bold">إدارة العملاء</span>
                </div>
                <div className="pr-14 pb-2 flex flex-col space-y-1.5">
                  {["customers", "sessions", "dues"].map((t, i) => (
                    <button key={t} onClick={() => setActiveTab(t)} className={`text-right py-2.5 px-4 rounded-xl text-base font-bold transition-all ${activeTab === t ? "text-blue-400 bg-slate-800/80 shadow-sm" : "text-slate-400 hover:text-white hover:bg-slate-800/50"}`}>
                      {["قائمة العملاء", "الحصص", "رواتب الشهور"][i]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {can("reports", "view") && (
            <div className="mb-6">
              <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">المعلمون والتقارير</p>
              <div className="bg-slate-800/30 rounded-xl border border-slate-800/50 py-2">
                <div className="flex items-center gap-3 px-4 py-2 mb-1 text-slate-300 select-none">
                  <span className="text-3xl w-8 text-center">👨‍🏫</span>
                  <span className="text-lg font-bold">إدارة المدرسين</span>
                </div>
                <div className="pr-14 pb-2 flex flex-col space-y-1.5">
                  {[["teachers-data", "بيانات المدرسين"], ["teacher-schedules", "الجداول"], ["renewed-subscriptions", "المجددة"], ["teachers-report", "تقرير أداء المدرسين"], ["subscriptions-report", "تقرير الاشتراكات النهائي"], ["teacher-salaries", "التصفية والرواتب"]].map(([t, l]) => (
                    <button key={t} onClick={() => setActiveTab(t)} className={`text-right py-2.5 px-4 rounded-xl text-base font-bold transition-all ${activeTab === t ? "text-blue-400 bg-slate-800/80 shadow-sm" : "text-slate-400 hover:text-white hover:bg-slate-800/50"}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {user.role === "admin" && (
             <div className="mb-6">
              <p className="px-4 text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">أدوات الإدارة العليا</p>
               <div className="space-y-1.5">
                 <NavButton tab="trash" icon="🗑️" label="سلة المهملات" />
                 <NavButton tab="diagnose" icon="🛠️" label="التشخيص" />
               </div>
             </div>
          )}
        </nav>

        {/* Bottom buttons */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          {can("settings", "view") && (
            <button onClick={() => setActiveTab("settings")} className={`w-full flex items-center gap-3 text-right px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === "settings" ? "bg-slate-800 text-white border-r-4 border-blue-500" : "text-slate-400 hover:text-white hover:bg-slate-800/50"}`}>
              <span className="text-3xl w-8 text-center">⚙️</span><span className="text-lg">إعدادات النظام</span>
            </button>
          )}
          {can("users", "view") && (
            <button onClick={() => setActiveTab("users")} className={`w-full flex items-center gap-3 text-right px-4 py-3.5 rounded-xl font-bold transition-all ${activeTab === "users" ? "bg-slate-800 text-white border-r-4 border-purple-500" : "text-slate-400 hover:text-white hover:bg-slate-800/50"}`}>
              <span className="text-3xl w-8 text-center">🔐</span><span className="text-lg">المستخدمين والصلاحيات</span>
            </button>
          )}
          <button onClick={handleLogout} className="w-full flex items-center gap-3 text-right px-4 py-3.5 rounded-xl font-bold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all mt-2">
            <span className="text-3xl w-8 text-center">🚪</span><span className="text-lg">تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {isMobileMenuOpen && <div onClick={() => setIsMobileMenuOpen(false)} className="fixed inset-0 bg-black/50 z-30 lg:hidden"></div>}

      {/* Main content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative scroll-smooth">
        <div className="max-w-7xl mx-auto pb-20 lg:pb-10">
          {activeTab === "dashboard" && can("dashboard") && <Dashboard setActiveTab={setActiveTab} />}
          {activeTab === "form" && can("subscriptions", "add") && <SubscriptionForm />}
          {activeTab === "list" && can("subscriptions", "view") && <SubscriptionsList setActiveTab={setActiveTab} />}
          {activeTab === "renewals-log" && can("subscriptions", "view") && <RenewalsLog phoneFilter={renewalsPhone} onClear={() => setRenewalsPhone("")} />}
          {activeTab === "settings" && can("settings", "view") && <Settings />}
          {activeTab === "teachers-data" && can("reports", "view") && <TeachersData />}
          {activeTab === "receipts" && can("receipts", "view") && <ReceiptsList />}
          {activeTab === "refunds" && can("refunds", "view") && <RefundsList />}

          {["customers", "sessions", "dues"].includes(activeTab) && can("customers", "view") && (
            <CustomersDashboard activeTab={activeTab} user={user} />
          )}

          {activeTab === "teacher-schedules" && can("reports", "view") && <TeacherSchedules />}
          {activeTab === "renewed-subscriptions" && can("reports", "view") && <RenewedSubscriptions />}
          {activeTab === "teachers-report" && can("reports", "view") && <TeachersReport />}
          {activeTab === "teacher-salaries" && can("reports", "view") && <TeacherSalaries />}
          {activeTab === "subscriptions-report" && can("reports", "view") && <SubscriptionsReport />}
          {activeTab === "users" && <UserManagement currentUser={user} />}
          {activeTab === "trash" && user.role === "admin" && <Trash />}
          {activeTab === "diagnose" && user.role === "admin" && <DiagnoseLinks />}
          {activeTab === "teacher-advances" && can("receipts", "view") && <TeacherAdvances />}
        </div>
      </main>
      <PWAManager />
    </div>
  );
}

export default App;