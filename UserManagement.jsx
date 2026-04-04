import { useState, useEffect, useRef } from "react";

// ComboBox مشترك
function ComboBox({ options=[], value, onChange, placeholder="اختر...", disabled=false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);
  const inputRef = useRef(null);
  const selected = options.find((o) => o.value === value);
  const filtered = query ? options.filter((o) => o.label.includes(query)) : options;
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setQuery(""); } };
    document.addEventListener("mousedown", h);
    document.addEventListener("touchstart", h);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("touchstart", h); };
  }, []);
  const handleOpen = () => { if (disabled) return; setOpen(true); setQuery(""); setTimeout(() => inputRef.current?.focus(), 60); };
  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none";
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div onMouseDown={handleOpen} onTouchEnd={(e)=>{e.preventDefault();handleOpen();}} style={{ width:"100%",background:disabled?"#f1f5f9":"#f8fafc",border:`1.5px solid ${open?"#6366f1":"#e2e8f0"}`,borderRadius:12,padding:"10px 14px",fontSize:14,display:"flex",justifyContent:"space-between",alignItems:"center",cursor:disabled?"not-allowed":"pointer",opacity:disabled?.6:1,userSelect:"none",direction:"rtl",minHeight:44 }}>
        <span style={{ color:selected?"#1e293b":"#94a3b8",fontWeight:selected?600:400 }}>{selected?selected.label:placeholder}</span>
        <span style={{ color:"#94a3b8",fontSize:10 }}>{open?"▲":"▼"}</span>
      </div>
      {open&&(
        <div style={{ position:"absolute",top:"calc(100% + 6px)",right:0,left:0,zIndex:9999,background:"#fff",border:"1.5px solid #e2e8f0",borderRadius:14,boxShadow:"0 20px 50px -10px rgba(15,23,42,0.18)",overflow:"hidden" }}>
          <div style={{ padding:"8px 10px",borderBottom:"1px solid #f1f5f9" }}><input ref={inputRef} type="text" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="🔍 بحث..." style={{ width:"100%",background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:10,padding:"8px 12px",fontSize:13,outline:"none",direction:"rtl",fontFamily:"inherit",boxSizing:"border-box" }}/></div>
          <div style={{ maxHeight:200,overflowY:"auto" }}>{filtered.length===0?<div style={{padding:14,textAlign:"center",color:"#94a3b8",fontSize:13}}>لا توجد نتائج</div>:filtered.map((o)=><div key={o.value} onMouseDown={(e)=>{e.preventDefault();onChange(o.value);setOpen(false);setQuery("");}} onTouchEnd={(e)=>{e.preventDefault();onChange(o.value);setOpen(false);setQuery("");}} style={{ padding:"11px 14px",cursor:"pointer",fontSize:13,direction:"rtl",background:o.value===value?"#eef2ff":"transparent",color:o.value===value?"#4338ca":"#334155",fontWeight:o.value===value?700:500,borderBottom:"1px solid #f8fafc" }}>{o.label}</div>)}</div>
        </div>
      )}
    </div>
  );
}

const ROLES = [
  { value: "admin",        label: "🔴 مدير عام",       color: "red" },
  { value: "supervisor",   label: "🟠 مشرف",           color: "orange" },
  { value: "receptionist", label: "🟢 موظف استقبال",   color: "green" },
  { value: "viewer",       label: "🔵 مشاهد فقط",      color: "blue" },
];

const PERM_LABELS = {
  dashboard:     { label: "📊 لوحة التحكم",        keys: ["view"] },
  subscriptions: { label: "📋 الاشتراكات",          keys: ["view","add","edit"] },
  receipts:      { label: "💰 سندات القبض والسلف",  keys: ["view","add"] },
  refunds:       { label: "📉 المرتجعات",           keys: ["view","add"] },
  customers:     { label: "👥 إدارة العملاء",       keys: ["view"] },
  reports:       { label: "📈 التقارير والجداول",   keys: ["view"] },
  dues:          { label: "📅 رواتب الشهور",        keys: ["view","edit"] },
  settings:      { label: "⚙️ الإعدادات",          keys: ["view","edit"] },
  users:         { label: "🔐 المستخدمين",         keys: ["view","edit"] },
};
const ACTION_LABELS = { view: "عرض", add: "إضافة", edit: "تعديل", delete: "حذف" };

const emptyForm = { name:"", username:"", password:"", role:"receptionist", permissions:{}, notes:"", isActive:true };

export default function UserManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const isAdmin = currentUser?.role === "admin";
  const inputStyle = "w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none";

  const fetchUsers = async () => {
    try { const data = await fetch("/api/users").then((r)=>r.json()); setUsers(data||[]); } catch {}
    setLoading(false);
  };
  useEffect(() => { fetchUsers(); }, []);

  const loadDefaultPermissions = async (role) => {
    try { const data = await fetch(`/api/users/default-permissions/${role}`).then((r)=>r.json()); return data; } catch { return {}; }
  };

  const openCreate = async () => {
    const perms = await loadDefaultPermissions("receptionist");
    setForm({ ...emptyForm, permissions: perms });
    setEditingUser(null);
    setShowModal(true);
  };

  const openEdit = (u) => {
    setForm({ name:u.name, username:u.username, password:"", role:u.role, permissions:JSON.parse(JSON.stringify(u.permissions||{})), notes:u.notes||"", isActive:u.isActive });
    setEditingUser(u);
    setShowModal(true);
  };

  const handleRoleChange = async (role) => {
    const perms = await loadDefaultPermissions(role);
    setForm((f) => ({ ...f, role, permissions: perms }));
  };

  const togglePerm = (section, key) => {
    setForm((f) => ({
      ...f,
      permissions: {
        ...f.permissions,
        [section]: { ...(f.permissions[section]||{}), [key]: !(f.permissions[section]?.[key]) }
      }
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingUser ? `/api/users/${editingUser._id}` : "/api/users";
      const method = editingUser ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type":"application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (res.ok) { alert(editingUser?"تم التعديل بنجاح":"تم الإنشاء بنجاح"); setShowModal(false); fetchUsers(); }
      else alert(data.message || "خطأ");
    } catch { alert("خطأ في الاتصال"); }
    setSaving(false);
  };

  const handleDelete = async (u) => {
    if (!confirm(`حذف المستخدم "${u.name}"؟`)) return;
    await fetch(`/api/users/${u._id}`, { method:"DELETE" });
    fetchUsers();
  };

  const toggleActive = async (u) => {
    await fetch(`/api/users/${u._id}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ isActive:!u.isActive }) });
    fetchUsers();
  };

  const roleInfo = (role) => ROLES.find((r)=>r.value===role) || ROLES[2];

  if (!isAdmin) return (
    <div className="flex flex-col items-center justify-center py-40 gap-4 text-center">
      <div className="text-6xl">🔒</div>
      <h2 className="text-xl font-black text-slate-700">صلاحية غير كافية</h2>
      <p className="text-slate-400">هذه الصفحة متاحة للمدير العام فقط</p>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800">إدارة المستخدمين والصلاحيات</h2>
          <p className="text-slate-500 text-sm mt-0.5">{users.length} مستخدم مسجل</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white font-bold py-2.5 px-5 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 text-sm">+ مستخدم جديد</button>
      </div>

      {/* Users Grid */}
      {loading ? (
        <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((u) => {
            const ri = roleInfo(u.role);
            const roleColors = { red:"bg-red-100 text-red-700 border-red-200", orange:"bg-orange-100 text-orange-700 border-orange-200", green:"bg-green-100 text-green-700 border-green-200", blue:"bg-blue-100 text-blue-700 border-blue-200" };
            return (
              <div key={u._id} className={`bg-white rounded-2xl border p-5 shadow-sm ${u.isActive?"border-slate-100":"border-red-100 opacity-70"}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-md">
                      {u.name?.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-black text-slate-800">{u.name}</h3>
                      <p className="text-xs text-slate-400 font-mono">@{u.username}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${roleColors[ri.color]||roleColors.blue}`}>{ri.label}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${u.isActive?"bg-green-50 text-green-600":"bg-red-50 text-red-500"}`}>{u.isActive?"نشط":"موقوف"}</span>
                  </div>
                </div>

                {/* Permissions preview */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {Object.entries(PERM_LABELS).map(([sec, { label }]) => {
                    const hasAny = Object.values(u.permissions?.[sec]||{}).some(Boolean);
                    if (!hasAny) return null;
                    return <span key={sec} className="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded-md">{label}</span>;
                  })}
                </div>

                {u.notes && <p className="text-xs text-slate-400 mb-3 bg-slate-50 p-2 rounded-lg">{u.notes}</p>}

                {u.lastLogin && <p className="text-[10px] text-slate-300 mb-3">آخر دخول: {new Date(u.lastLogin).toLocaleDateString("ar-EG")}</p>}

                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  <button onClick={()=>openEdit(u)} className="flex-1 bg-purple-50 text-purple-600 border border-purple-200 rounded-xl py-2 text-xs font-bold hover:bg-purple-600 hover:text-white transition-all">تعديل</button>
                  <button onClick={()=>toggleActive(u)} className={`flex-1 border rounded-xl py-2 text-xs font-bold transition-all ${u.isActive?"bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-500 hover:text-white":"bg-green-50 text-green-600 border-green-200 hover:bg-green-600 hover:text-white"}`}>
                    {u.isActive?"إيقاف":"تفعيل"}
                  </button>
                  <button onClick={()=>handleDelete(u)} className="bg-red-50 text-red-500 border border-red-200 rounded-xl py-2 px-3 text-xs font-bold hover:bg-red-600 hover:text-white transition-all">🗑</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b bg-slate-50 flex justify-between items-center flex-shrink-0">
              <h3 className="font-black text-slate-800 text-lg">{editingUser?"✏️ تعديل المستخدم":"👤 مستخدم جديد"}</h3>
              <button onClick={()=>setShowModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-sm text-slate-400 font-bold hover:bg-slate-200">✕</button>
            </div>
            <div className="overflow-y-auto flex-1 p-6">
              <form onSubmit={handleSave} className="space-y-5">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="block text-[10px] font-bold text-slate-400 mb-1">الاسم الكامل *</label><input required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} className={inputStyle} placeholder="مثال: أحمد محمد"/></div>
                  <div><label className="block text-[10px] font-bold text-slate-400 mb-1">اسم المستخدم *</label><input required value={form.username} onChange={(e)=>setForm({...form,username:e.target.value})} className={inputStyle} placeholder="مثال: ahmed" dir="ltr"/></div>
                  <div><label className="block text-[10px] font-bold text-slate-400 mb-1">كلمة المرور {editingUser?"(اتركها فارغة لعدم التغيير)":"*"}</label><input type="password" required={!editingUser} value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} className={inputStyle} placeholder="••••••••" dir="ltr"/></div>
                  <div><label className="block text-[10px] font-bold text-slate-400 mb-1">الدور الوظيفي *</label>
                    <ComboBox options={ROLES} value={form.role} onChange={handleRoleChange} placeholder="اختر الدور..."/>
                  </div>
                </div>
                <div><label className="block text-[10px] font-bold text-slate-400 mb-1">ملاحظات</label><textarea rows="2" value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})} className={inputStyle} placeholder="ملاحظات اختيارية..."/></div>

                {/* Permissions */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-5 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
                    <h4 className="font-black text-slate-700">الصلاحيات التفصيلية</h4>
                  </div>
                  <div className="space-y-2">
                    {Object.entries(PERM_LABELS).map(([sec, { label, keys }]) => (
                      <div key={sec} className="bg-slate-50 rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-sm font-bold text-slate-700">{label}</span>
                          <div className="flex gap-2 flex-wrap">
                            {keys.map((k) => {
                              const checked = !!form.permissions?.[sec]?.[k];
                              return (
                                <label key={k} className={`flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${checked?"bg-blue-600 text-white border-blue-600":"bg-white text-slate-500 border-slate-200 hover:border-blue-300"}`}>
                                  <input type="checkbox" checked={checked} onChange={()=>togglePerm(sec,k)} className="hidden"/>
                                  {checked?"✓":""} {ACTION_LABELS[k]}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <label className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={()=>setForm({...form,isActive:!form.isActive})} className="w-5 h-5 rounded text-blue-600"/>
                  <div>
                    <p className="text-sm font-bold text-slate-700">الحساب نشط</p>
                    <p className="text-xs text-slate-400">إلغاء التحديد يمنع المستخدم من تسجيل الدخول</p>
                  </div>
                </label>

                <button type="submit" disabled={saving} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg disabled:opacity-50">
                  {saving?"جاري الحفظ...":"حفظ المستخدم ✓"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
