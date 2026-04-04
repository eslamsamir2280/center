import { useState, useEffect } from "react";

// ============================================================
// تسجيل الـ Service Worker
// ============================================================
export function registerSW() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => console.log("✅ SW registered:", reg.scope))
        .catch((err) => console.error("❌ SW error:", err));
    });
  }
}

// ============================================================
// مكوّن شريط التنبيه (يظهر في الأعلى)
// ============================================================
export default function PWAManager() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [showNotifBanner, setShowNotifBanner] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );

  // ---- اصطياد حدث beforeinstallprompt ----
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      // إظهار بانر التنزيل فقط لو ما وافقناش قبل كده
      const dismissed = localStorage.getItem("pwa_install_dismissed");
      if (!dismissed) setShowInstallBanner(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // ---- طلب إذن الإشعارات عند أول تشغيل ----
  useEffect(() => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default" &&
      !localStorage.getItem("pwa_notif_asked")
    ) {
      // نأخر الطلب 3 ثواني عشان ما يجيش مباشرة
      const timer = setTimeout(() => setShowNotifBanner(true), 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  // ---- تنزيل التطبيق ----
  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setShowInstallBanner(false);
      setInstallPrompt(null);
    }
  };

  const dismissInstall = () => {
    setShowInstallBanner(false);
    localStorage.setItem("pwa_install_dismissed", "1");
  };

  // ---- طلب إذن الإشعارات ----
  const handleRequestNotif = async () => {
    localStorage.setItem("pwa_notif_asked", "1");
    const permission = await Notification.requestPermission();
    setNotifPermission(permission);
    setShowNotifBanner(false);
    if (permission === "granted") {
      // إشعار ترحيبي
      new Notification("معهد المتفوقين 🎓", {
        body: "تم تفعيل الإشعارات بنجاح!",
        icon: "/icons/icon-192.png",
        dir: "rtl",
      });
    }
  };

  const dismissNotif = () => {
    setShowNotifBanner(false);
    localStorage.setItem("pwa_notif_asked", "1");
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        left: 16,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxWidth: 340,
        fontFamily: "'Cairo', sans-serif",
      }}
      dir="rtl"
    >
      {/* ===== بانر تنزيل التطبيق ===== */}
      {showInstallBanner && (
        <div
          style={{
            background: "linear-gradient(135deg, #1e1b4b, #0f172a)",
            border: "1px solid rgba(99,102,241,0.4)",
            borderRadius: 16,
            padding: "14px 16px",
            boxShadow: "0 20px 50px -10px rgba(0,0,0,0.5)",
            animation: "slideUp .35s ease",
          }}
        >
          <style>{`@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}`}</style>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              📲
            </div>
            <div>
              <p style={{ margin: 0, color: "#fff", fontWeight: 800, fontSize: 13 }}>
                نزّل التطبيق!
              </p>
              <p style={{ margin: "2px 0 0", color: "rgba(255,255,255,0.5)", fontSize: 11 }}>
                وصول سريع بدون متصفح
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handleInstall}
              style={{
                flex: 1,
                background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                color: "#fff",
                border: "none",
                borderRadius: 10,
                padding: "9px 0",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              تنزيل ⬇️
            </button>
            <button
              onClick={dismissInstall}
              style={{
                background: "rgba(255,255,255,0.08)",
                color: "rgba(255,255,255,0.5)",
                border: "none",
                borderRadius: 10,
                padding: "9px 14px",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              لاحقاً
            </button>
          </div>
        </div>
      )}

      {/* ===== بانر الإشعارات ===== */}
      {showNotifBanner && notifPermission === "default" && (
        <div
          style={{
            background: "linear-gradient(135deg, #064e3b, #0f172a)",
            border: "1px solid rgba(16,185,129,0.4)",
            borderRadius: 16,
            padding: "14px 16px",
            boxShadow: "0 20px 50px -10px rgba(0,0,0,0.5)",
            animation: "slideUp .35s ease",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                background: "linear-gradient(135deg, #10b981, #059669)",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              🔔
            </div>
            <div>
              <p style={{ margin: 0, color: "#fff", fontWeight: 800, fontSize: 13 }}>
                فعّل الإشعارات
              </p>
              <p style={{ margin: "2px 0 0", color: "rgba(255,255,255,0.5)", fontSize: 11 }}>
                اشتراكات / سندات / تنبيهات فورية
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handleRequestNotif}
              style={{
                flex: 1,
                background: "linear-gradient(135deg, #10b981, #059669)",
                color: "#fff",
                border: "none",
                borderRadius: 10,
                padding: "9px 0",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              تفعيل 🔔
            </button>
            <button
              onClick={dismissNotif}
              style={{
                background: "rgba(255,255,255,0.08)",
                color: "rgba(255,255,255,0.5)",
                border: "none",
                borderRadius: 10,
                padding: "9px 14px",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              لا شكراً
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
