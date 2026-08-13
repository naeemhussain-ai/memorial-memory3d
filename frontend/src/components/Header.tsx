import { Link, useRouter } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getNotifications, markNotificationsRead } from "@/lib/memorial-api";
import type { Notification } from "@/types/memorial";
import { Heart, ChevronDown, LayoutDashboard, Plus, LogOut, User, Menu, X, Bell, ShieldCheck } from "lucide-react";

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;

const NAV_LINKS = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Features",     href: "/#features" },
  { label: "Testimonials", href: "/#testimonials" },
  { label: "Discover",     href: "/discover" },
];

const navLinkStyle = {
  padding: "6px 14px",
  fontSize: 14, fontWeight: 500,
  color: "rgba(255,255,255,0.65)",
  textDecoration: "none",
  borderRadius: 6,
  transition: "color 0.15s",
} as const;

export function Header() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [open,    setOpen]    = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!user) return;
    const load = () => getNotifications().then(r => { setNotifs(r.notifications); setUnreadCount(r.unread_count); });
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [user]);

  const handleSignOut = () => {
    signOut();
    router.navigate({ to: "/" });
    setOpen(false);
    setMobileOpen(false);
  };

  return (
    <>
      <header style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: "#111111",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        height: 68,
        display: "flex", alignItems: "center",
        padding: "0 40px",
      }}>
        {/* Logo */}
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", flexShrink: 0 }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "#b8962e",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Heart style={{ width: 18, height: 18, color: "#fff", fill: "#fff" }} />
          </div>
          <span style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 20, fontWeight: 700, color: "#fff",
            letterSpacing: "-0.01em",
          }}>
            Memorial<span style={{ color: "#b8962e" }}>.</span>
          </span>
        </Link>

        {/* Desktop nav links */}
        <nav style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 48, flex: 1 }}>
          {NAV_LINKS.map(l =>
            l.href.startsWith("/") && !l.href.includes("#") ? (
              <Link key={l.label} to={l.href} style={navLinkStyle}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.65)")}
              >
                {l.label}
              </Link>
            ) : (
              <a key={l.label} href={l.href} style={navLinkStyle}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.65)")}
              >
                {l.label}
              </a>
            )
          )}
        </nav>

        {/* Right side */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {user && (
            <div ref={notifRef} style={{ position: "relative" }}>
              <button onClick={() => { setNotifOpen(v => !v); if (!notifOpen && unreadCount > 0) markNotificationsRead().then(() => setUnreadCount(0)); }} style={{ position: "relative", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 8, padding: "8px 10px", cursor: "pointer", color: "#fff", display: "flex", alignItems: "center" }}>
                <Bell style={{ width: 17, height: 17 }} />
                {unreadCount > 0 && <span style={{ position: "absolute", top: 4, right: 4, background: "#e53e3e", borderRadius: "50%", width: 16, height: 16, fontSize: 10, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </button>
              {notifOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, background: "#1a1a1a", borderRadius: 12, boxShadow: "0 16px 48px rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.1)", width: 300, maxHeight: 380, overflowY: "auto", zIndex: 200 }}>
                  <div style={{ padding: "14px 18px 10px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <p style={{ fontSize: 14, fontWeight: 700, color: "#fff", margin: 0 }}>Notifications</p>
                  </div>
                  {notifs.length === 0 ? (
                    <p style={{ padding: "20px 18px", fontSize: 13, color: "rgba(255,255,255,0.45)", textAlign: "center" }}>No notifications yet</p>
                  ) : notifs.map(n => (
                    <div key={n.id} onClick={() => { setNotifOpen(false); if (n.link) window.location.href = n.link; }} style={{ padding: "12px 18px", borderBottom: "1px solid rgba(255,255,255,0.06)", cursor: n.link ? "pointer" : "default", background: !!Number(n.is_read) ? "transparent" : "rgba(184,150,46,0.08)" }}>
                      <p style={{ fontSize: 13, color: !!Number(n.is_read) ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.9)", margin: 0, lineHeight: 1.4 }}>{n.message}</p>
                      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: "4px 0 0" }}>{new Date(n.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {user ? (
            <div ref={ref} style={{ position: "relative" }}>
              <button onClick={() => setOpen(v => !v)} style={{
                display: "flex", alignItems: "center", gap: 8,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 8, padding: "8px 16px",
                cursor: "pointer", color: "#fff", fontSize: 14, fontWeight: 500,
              }}>
                <User style={{ width: 15, height: 15 }} />
                {user.display_name || user.email.split("@")[0]}
                <ChevronDown style={{ width: 13, height: 13, opacity: 0.6 }} />
              </button>
              {open && (
                <div style={{
                  position: "absolute", top: "calc(100% + 10px)", right: 0,
                  background: "#1a1a1a",
                  borderRadius: 12,
                  boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  minWidth: 210, overflow: "hidden", zIndex: 200,
                }}>
                  <Link to="/dashboard" onClick={() => setOpen(false)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 18px", color: "rgba(255,255,255,0.85)",
                    textDecoration: "none", fontSize: 14, fontWeight: 500,
                  }}>
                    <LayoutDashboard style={{ width: 15, height: 15, color: "#b8962e" }} /> Dashboard
                  </Link>
                  <Link to="/create" onClick={() => setOpen(false)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 18px", color: "rgba(255,255,255,0.85)",
                    textDecoration: "none", fontSize: 14, fontWeight: 500,
                  }}>
                    <Plus style={{ width: 15, height: 15, color: "#b8962e" }} /> Create Memorial
                  </Link>
                  <Link to="/profile" onClick={() => setOpen(false)} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 18px", color: "rgba(255,255,255,0.85)",
                    textDecoration: "none", fontSize: 14, fontWeight: 500,
                  }}>
                    <User style={{ width: 15, height: 15, color: "#b8962e" }} /> Profile
                  </Link>
                  {ADMIN_EMAIL && user.email === ADMIN_EMAIL && (
                    <Link to="/admin" onClick={() => setOpen(false)} style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "12px 18px", color: "rgba(255,255,255,0.85)",
                      textDecoration: "none", fontSize: 14, fontWeight: 500,
                    }}>
                      <ShieldCheck style={{ width: 15, height: 15, color: "#b8962e" }} /> Admin
                    </Link>
                  )}
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />
                  <button onClick={handleSignOut} style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 18px", color: "#e06c6c",
                    fontSize: 14, fontWeight: 500,
                    background: "none", border: "none", width: "100%", cursor: "pointer",
                  }}>
                    <LogOut style={{ width: 15, height: 15 }} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" style={{
                padding: "8px 18px", borderRadius: 8,
                fontSize: 14, fontWeight: 500,
                color: "rgba(255,255,255,0.75)",
                textDecoration: "none",
              }}>
                Sign In
              </Link>
              <Link to="/signup" style={{
                padding: "9px 20px", borderRadius: 8,
                fontSize: 14, fontWeight: 600,
                color: "#111111", textDecoration: "none",
                background: "#b8962e",
                letterSpacing: "0.01em",
              }}>
                Get Started
              </Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(v => !v)}
            style={{
              display: "none",
              background: "none", border: "none", cursor: "pointer",
              color: "#fff", padding: 4,
            }}
            className="mobile-menu-btn"
          >
            {mobileOpen ? <X style={{ width: 22, height: 22 }} /> : <Menu style={{ width: 22, height: 22 }} />}
          </button>
        </div>
      </header>

      {/* Mobile nav overlay */}
      {mobileOpen && (
        <div style={{
          position: "fixed", top: 68, left: 0, right: 0, bottom: 0,
          background: "#111111", zIndex: 99,
          padding: "24px 24px",
          display: "flex", flexDirection: "column", gap: 4,
          overflowY: "auto",
        }}>
          {NAV_LINKS.map(l =>
            l.href.startsWith("/") && !l.href.includes("#") ? (
              <Link key={l.label} to={l.href} onClick={() => setMobileOpen(false)} style={{
                padding: "14px 16px", fontSize: 16, fontWeight: 500,
                color: "rgba(255,255,255,0.8)", textDecoration: "none",
                borderRadius: 8, borderBottom: "1px solid rgba(255,255,255,0.06)",
              }}>
                {l.label}
              </Link>
            ) : (
              <a key={l.label} href={l.href} onClick={() => setMobileOpen(false)} style={{
                padding: "14px 16px", fontSize: 16, fontWeight: 500,
                color: "rgba(255,255,255,0.8)", textDecoration: "none",
                borderRadius: 8, borderBottom: "1px solid rgba(255,255,255,0.06)",
              }}>
                {l.label}
              </a>
            )
          )}
          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} style={{
                  padding: "13px", textAlign: "center", borderRadius: 10,
                  fontSize: 15, fontWeight: 600, color: "#fff",
                  border: "1px solid rgba(255,255,255,0.2)", textDecoration: "none",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  <LayoutDashboard style={{ width: 16, height: 16 }} /> Dashboard
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} style={{
                  padding: "13px", textAlign: "center", borderRadius: 10,
                  fontSize: 15, fontWeight: 600, color: "#fff",
                  border: "1px solid rgba(255,255,255,0.2)", textDecoration: "none",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  <User style={{ width: 16, height: 16 }} /> Profile
                </Link>
                <Link to="/create" onClick={() => setMobileOpen(false)} style={{
                  padding: "13px", textAlign: "center", borderRadius: 10,
                  fontSize: 15, fontWeight: 600, color: "#111", background: "#b8962e", textDecoration: "none",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  <Plus style={{ width: 16, height: 16 }} /> Create Memorial
                </Link>
                <button onClick={handleSignOut} style={{
                  padding: "13px", borderRadius: 10, fontSize: 15, fontWeight: 600,
                  color: "#e06c6c", border: "1px solid rgba(224,108,108,0.3)",
                  background: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                  <LogOut style={{ width: 16, height: 16 }} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} style={{
                  padding: "13px", textAlign: "center", borderRadius: 10,
                  fontSize: 15, fontWeight: 600, color: "#fff",
                  border: "1px solid rgba(255,255,255,0.2)", textDecoration: "none",
                }}>
                  Sign In
                </Link>
                <Link to="/signup" onClick={() => setMobileOpen(false)} style={{
                  padding: "13px", textAlign: "center", borderRadius: 10,
                  fontSize: 15, fontWeight: 600, color: "#111", background: "#b8962e", textDecoration: "none",
                }}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
