import { useState, useEffect } from "react";

export default function Dashboard({ setActiveTab }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => {
        if (!r.ok) throw new Error(`Server error: ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (!data || !data.counts) throw new Error("Invalid data structure");
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Dashboard fetch error:", err);
        setError(true);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40" style={{direction:"rtl"}}>
        <div style={{width:52,height:52,border:"3px solid #e2e8f0",borderTop:"3px solid #6366f1",borderRadius:"50%",animation:"spin 0.8s linear infinite",marginBottom:16}}></div>
        <p style={{color:"#64748b",fontWeight:700}}>جاري تحميل لوحة التحكم...</p>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-40" style={{direction:"rtl", fontFamily:"'Cairo', sans-serif"}}>
        <div style={{fontSize: 40, marginBottom: 16}}>⚠️</div>
        <p style={{color:"#ef4444",fontWeight:700, fontSize: 18}}>عذراً، حدث خطأ في الخادم ولم نتمكن من جلب البيانات.</p>
        <p style={{color:"#64748b",fontWeight:600, fontSize: 14, marginTop: 8}}>يرجى التحقق من الخادم (Server) والمحاولة مرة أخرى.</p>
        <button onClick={() => window.location.reload()} style={{marginTop: 24, padding: "10px 24px", background: "#ef4444", color: "#fff", borderRadius: 12, fontWeight: 700, border: "none", cursor: "pointer"}}>
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const today = new Date().toLocaleDateString("ar-EG", { weekday:"long", day:"numeric", month:"long", year:"numeric" });

  return (
    <div style={{direction:"rtl", fontFamily:"'Cairo', sans-serif", minHeight:"100%"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulseDot{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,0.4)}50%{box-shadow:0 0 0 8px rgba(34,197,94,0)}}
        .du{animation:fadeUp .45s ease both}
        .du:nth-child(1){animation-delay:.05s}.du:nth-child(2){animation-delay:.1s}.du:nth-child(3){animation-delay:.15s}.du:nth-child(4){animation-delay:.2s}
        .qbtn:hover{transform:translateY(-4px);box-shadow:0 20px 40px -10px rgba(0,0,0,0.12)!important}
        .qbtn{transition:all .25s cubic-bezier(.34,1.56,.64,1)}
        .qbtn:hover .qi{transform:scale(1.12) rotate(-4deg)}
        .qi{transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
        .fc:hover{transform:translateY(-2px);box-shadow:0 12px 30px -8px rgba(0,0,0,0.1)!important}
        .fc{transition:all .2s ease}
      `}</style>

      {/* HERO */}
      <div style={{background:"linear-gradient(135deg,#0f172a 0%,#1e1b4b 45%,#0f172a 100%)",borderRadius:24,padding:"28px 36px",marginBottom:24,position:"relative",overflow:"hidden",boxShadow:"0 25px 50px -12px rgba(15,23,42,0.45)"}} className="du">
        <div style={{position:"absolute",top:-60,left:-60,width:220,height:220,background:"radial-gradient(circle,rgba(99,102,241,0.3) 0%,transparent 70%)",pointerEvents:"none"}}></div>
        <div style={{position:"absolute",bottom:-80,right:80,width:260,height:260,background:"radial-gradient(circle,rgba(139,92,246,0.2) 0%,transparent 70%)",pointerEvents:"none"}}></div>
        <div style={{position:"absolute",inset:0,backgroundImage:"linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px)",backgroundSize:"36px 36px",pointerEvents:"none"}}></div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:16,position:"relative",zIndex:1}}>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
              <div style={{width:9,height:9,background:"#22c55e",borderRadius:"50%",animation:"pulseDot 2s ease infinite"}}></div>
              <span style={{color:"rgba(255,255,255,0.45)",fontSize:11,fontWeight:700,letterSpacing:2,textTransform:"uppercase"}}>النظام يعمل</span>
            </div>
            <h1 style={{color:"#fff",fontSize:26,fontWeight:900,margin:0,lineHeight:1.2}}>معهد المتفوقين التعليمي 🎓</h1>
            <p style={{color:"rgba(255,255,255,0.45)",margin:"6px 0 0",fontSize:13,fontWeight:600}}>لوحة التحكم الرئيسية — نظرة شاملة على أداء المعهد</p>
          </div>
          <div style={{background:"rgba(255,255,255,0.06)",backdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:14,padding:"12px 20px",textAlign:"center"}}>
            <p style={{color:"rgba(255,255,255,0.35)",fontSize:10,fontWeight:700,letterSpacing:1.5,textTransform:"uppercase",margin:"0 0 3px"}}>اليوم</p>
            <p style={{color:"#a5b4fc",fontSize:13,fontWeight:800,margin:0}}>{today}</p>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div style={{marginBottom:24}} className="du">
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
          <div style={{width:4,height:18,background:"linear-gradient(#6366f1,#8b5cf6)",borderRadius:4}}></div>
          <h2 style={{margin:0,fontSize:14,fontWeight:800,color:"#1e293b"}}>إجراءات سريعة</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
          {[
            {tab:"form",    icon:"➕",label:"اشتراك جديد",   sub:"تسجيل طالب جديد",   from:"#6366f1",to:"#4f46e5"},
            {tab:"list",    icon:"📄",label:"سجل الاشتراكات",sub:"عرض كل الاشتراكات", from:"#64748b",to:"#475569"},
            {tab:"receipts",icon:"💰",label:"سندات القبض",   sub:"متابعة التحصيل",    from:"#10b981",to:"#059669"},
            {tab:"refunds", icon:"🔄",label:"سندات المرتجع", sub:"المبالغ المستردة",   from:"#ef4444",to:"#dc2626"},
            {tab:"sessions",icon:"📝",label:"تسجيل حصة",    sub:"تتبع الحضور",        from:"#f59e0b",to:"#d97706"},
            {tab:"teacher-schedules",icon:"👨‍🏫",label:"جداول المدرسين",sub:"ساعات وجداول",from:"#8b5cf6",to:"#7c3aed"},
            {tab:"teacher-salaries",icon:"💸",label:"رواتب المدرسين",sub:"إدارة المستحقات",from:"#0ea5e9",to:"#0284c7"},
            {tab:"customers",icon:"👤",label:"كشف حساب عميل",sub:"بيانات وحصص العميل",from:"#14b8a6",to:"#0d9488"},
            {tab:"dues",icon:"📅",label:"رواتب الشهور",sub:"مستحقات الطلاب",from:"#f97316",to:"#ea580c"},
            {tab:"trash",icon:"🗑️",label:"سلة المهملات",sub:"استعادة المحذوفات",from:"#64748b",to:"#475569"},
          ].map((btn,i)=>(
            <button key={i} className="qbtn du" onClick={()=>setActiveTab(btn.tab)} style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:20,padding:"26px 22px",textAlign:"right",cursor:"pointer",boxShadow:"0 4px 18px -4px rgba(0,0,0,0.07)",display:"flex",flexDirection:"column",gap:14,alignItems:"flex-start",animationDelay:`${0.05*(i+1)}s`}}>
              <div className="qi" style={{width:56,height:56,background:`linear-gradient(135deg,${btn.from},${btn.to})`,borderRadius:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,boxShadow:`0 6px 16px -4px ${btn.from}55`}}>{btn.icon}</div>
              <div><p style={{margin:0,fontWeight:800,fontSize:16,color:"#1e293b"}}>{btn.label}</p><p style={{margin:"4px 0 0",fontSize:13,color:"#94a3b8",fontWeight:600}}>{btn.sub}</p></div>
            </button>
          ))}
        </div>
      </div>

      {/* COUNT CARDS */}
      <div style={{marginBottom:24}} className="du">
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
          <div style={{width:4,height:18,background:"linear-gradient(#06b6d4,#0891b2)",borderRadius:4}}></div>
          <h2 style={{margin:0,fontSize:14,fontWeight:800,color:"#1e293b"}}>إحصائيات عامة</h2>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
          {[
            {label:"إجمالي الاشتراكات",val:stats.counts.totalSubscriptions,icon:"📋",color:"#6366f1",bg:"#eef2ff"},
            {label:"الاشتراكات النشطة",val:stats.counts.activeSubscriptions,icon:"✅",color:"#10b981",bg:"#f0fdf4"},
            {label:"اشتراكات ملغاة",val:stats.counts.cancelledSubscriptions,icon:"❌",color:"#ef4444",bg:"#fef2f2"},
            {label:"اشتراكات هذا الشهر",val:stats.counts.newSubsThisMonth,icon:"📅",color:"#f59e0b",bg:"#fffbeb"},
            {label:"المعلم/ةن النشطون",val:stats.counts.activeTeachers,icon:"👨‍🏫",color:"#8b5cf6",bg:"#f5f3ff"},
            {label:"إجمالي الطلاب",val:stats.academic.activeStudents,icon:"👨‍🎓",color:"#0ea5e9",bg:"#f0f9ff"},
            {label:"متأخرو السداد",val:stats.counts.overdueSubscriptions,icon:"⏰",color:"#dc2626",bg:"#fff1f2"},
            {label:"جلسات مسجلة",val:stats.counts.totalSessions,icon:"🏫",color:"#64748b",bg:"#f8fafc"},
          ].map((c,i)=>(
            <div key={i} className="fc du" style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:16,padding:"16px 18px",boxShadow:"0 2px 12px -4px rgba(0,0,0,0.06)",display:"flex",alignItems:"center",gap:12,animationDelay:`${0.04*(i+1)}s`}}>
              <div style={{width:40,height:40,background:c.bg,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{c.icon}</div>
              <div><p style={{margin:0,fontSize:11,color:"#64748b",fontWeight:700}}>{c.label}</p><p style={{margin:"2px 0 0",fontSize:22,fontWeight:900,color:c.color,lineHeight:1}}>{(c.val||0).toLocaleString("en-US")}</p></div>
            </div>
          ))}
        </div>
      </div>

      {/* FINANCIAL + PROGRESS ROW */}
      <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:14,marginBottom:24}} className="du">
        {/* Financial Cards */}
        <div>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
            <div style={{width:4,height:18,background:"linear-gradient(#10b981,#059669)",borderRadius:4}}></div>
            <h2 style={{margin:0,fontSize:14,fontWeight:800,color:"#1e293b"}}>الملخص المالي</h2>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {[
              {title:"إجمالي الإيرادات",val:stats.financial.revenues,unit:"د.ك",accent:"#10b981",bg:"linear-gradient(135deg,#f0fdf4,#dcfce7)",icon:"📈",iconBg:"#d1fae5"},
              {title:"صافي الأرباح",val:stats.financial.netProfit,unit:"د.ك",accent:"#6366f1",bg:"linear-gradient(135deg,#eef2ff,#e0e7ff)",icon:"💹",iconBg:"#c7d2fe",sub:"الإيرادات - المنصرف"},
              {title:"إيرادات الشهر",val:stats.financial.revenuesThisMonth,unit:"د.ك",accent:"#0ea5e9",bg:"linear-gradient(135deg,#f0f9ff,#e0f2fe)",icon:"📆",iconBg:"#bae6fd"},
              {title:"مديونيات العملاء",val:stats.financial.clientDebts,unit:"د.ك",accent:"#ef4444",bg:"linear-gradient(135deg,#fef2f2,#fee2e2)",icon:"⚠️",iconBg:"#fecaca"},
              {title:"إجمالي المنصرف",val:stats.financial.expenses,unit:"د.ك",accent:"#f59e0b",bg:"linear-gradient(135deg,#fffbeb,#fef3c7)",icon:"💳",iconBg:"#fde68a",sub:`رواتب: ${(stats.financial.teacherSalaries||0).toLocaleString()} | مرتجعات: ${(stats.financial.refunds||0).toLocaleString()}`},
              {title:"رواتب المدرسين",val:stats.financial.teacherSalaries,unit:"د.ك",accent:"#8b5cf6",bg:"linear-gradient(135deg,#f5f3ff,#ede9fe)",icon:"👨‍🏫",iconBg:"#ddd6fe"},
            ].map((c,i)=>(
              <div key={i} className="fc" style={{background:c.bg,borderRadius:16,padding:"16px 18px",border:`1px solid ${c.accent}20`,boxShadow:`0 3px 16px -4px ${c.accent}20`,position:"relative",overflow:"hidden"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <p style={{margin:0,fontSize:11,fontWeight:700,color:"#475569",lineHeight:1.4}}>{c.title}</p>
                  <div style={{width:34,height:34,background:c.iconBg,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>{c.icon}</div>
                </div>
                <p style={{margin:0,fontSize:24,fontWeight:900,color:"#0f172a",lineHeight:1}}>{(c.val||0).toLocaleString("en-US")}<span style={{fontSize:12,fontWeight:600,color:"#94a3b8",marginRight:3}}>{c.unit}</span></p>
                {c.sub && <p style={{margin:"6px 0 0",fontSize:10,color:"#64748b",fontWeight:700,borderTop:"1px solid rgba(0,0,0,0.05)",paddingTop:6}}>{c.sub}</p>}
                <div style={{position:"absolute",bottom:0,left:0,right:0,height:3,background:`linear-gradient(to right,${c.accent},${c.accent}55)`}}></div>
              </div>
            ))}
          </div>
        </div>

        {/* Progress + Academic */}
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {/* Academic */}
          <div style={{background:"#fff",borderRadius:18,border:"1px solid #e2e8f0",boxShadow:"0 3px 16px -4px rgba(0,0,0,0.05)",overflow:"hidden"}}>
            <div style={{padding:"14px 18px 10px",borderBottom:"1px solid #f1f5f9",display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:4,height:16,background:"linear-gradient(#8b5cf6,#6366f1)",borderRadius:4}}></div>
              <h3 style={{margin:0,fontSize:13,fontWeight:800,color:"#1e293b"}}>الساعات الأكاديمية</h3>
            </div>
            <div style={{padding:"14px 18px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {label:"المحجوزة",val:stats.academic.bookedHours,color:"#6366f1",bg:"#eef2ff"},
                {label:"تم تنفيذها",val:stats.academic.completedHours,color:"#10b981",bg:"#f0fdf4"},
                {label:"المتبقية",val:stats.academic.remainingHours,color:"#f59e0b",bg:"#fffbeb"},
                {label:"الطلاب",val:stats.academic.activeStudents,color:"#0ea5e9",bg:"#f0f9ff"},
              ].map((a,i)=>(
                <div key={i} style={{background:a.bg,borderRadius:12,padding:"12px 14px",display:"flex",alignItems:"center",gap:10}}>
                  <div><p style={{margin:0,fontSize:10,color:"#64748b",fontWeight:700}}>{a.label}</p><p style={{margin:"2px 0 0",fontSize:20,fontWeight:900,color:a.color,lineHeight:1}}>{(a.val||0).toLocaleString("en-US")}</p></div>
                </div>
              ))}
            </div>
          </div>

          {/* Progress Bars */}
          <div style={{background:"#0f172a",borderRadius:18,padding:"18px 20px",flex:1,position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",top:-30,left:-30,width:150,height:150,background:"radial-gradient(circle,rgba(99,102,241,0.2) 0%,transparent 70%)",pointerEvents:"none"}}></div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,position:"relative",zIndex:1}}>
              <div style={{width:4,height:16,background:"linear-gradient(#a5b4fc,#818cf8)",borderRadius:4}}></div>
              <h3 style={{margin:0,fontSize:13,fontWeight:800,color:"#fff"}}>نسب الإنجاز</h3>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:16,position:"relative",zIndex:1}}>
              {[
                {label:"نسبة التحصيل",val:stats.financial.revenues>0?Math.min(100,Math.round((stats.financial.revenues/(stats.financial.revenues+stats.financial.clientDebts))*100)):0,color:"#34d399",track:"#064e3b"},
                {label:"نسبة الربحية",val:stats.financial.revenues>0?Math.min(100,Math.max(0,Math.round((stats.financial.netProfit/stats.financial.revenues)*100))):0,color:"#818cf8",track:"#1e1b4b"},
                {label:"إنجاز الساعات",val:stats.academic.bookedHours>0?Math.min(100,Math.round((stats.academic.completedHours/stats.academic.bookedHours)*100)):0,color:"#fb923c",track:"#431407"},
                {label:"نسبة النشطين",val:stats.counts.totalSubscriptions>0?Math.min(100,Math.round((stats.counts.activeSubscriptions/stats.counts.totalSubscriptions)*100)):0,color:"#38bdf8",track:"#0c4a6e"},
              ].map((bar,i)=>(
                <div key={i}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                    <span style={{color:"rgba(255,255,255,0.55)",fontSize:11,fontWeight:700}}>{bar.label}</span>
                    <span style={{color:bar.color,fontSize:13,fontWeight:900}}>{bar.val}%</span>
                  </div>
                  <div style={{background:bar.track,borderRadius:99,height:7,overflow:"hidden"}}>
                    <div style={{width:`${bar.val}%`,height:"100%",background:`linear-gradient(to left,${bar.color},${bar.color}88)`,borderRadius:99,boxShadow:`0 0 10px ${bar.color}66`}}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}