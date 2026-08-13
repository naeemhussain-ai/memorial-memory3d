import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getAdminStats, adminGetMemorials, adminGetUsers, adminDeleteMemorial } from "@/lib/memorial-api";
import type { AdminStats, Memorial, AuthUser } from "@/types/memorial";
import { Loader2, Users, Heart, Image, Eye, Trash2, ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const C = { bg: "#f5f0eb", card: "#fff", border: "#e8e0d6", text: "#1a1a1a", muted: "#6b6560", gold: "#b8962e", goldBg: "#fdf3dc", shadow: "0 1px 4px rgba(0,0,0,0.08)", error: "#e53e3e" };
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div style={{ background: C.card, borderRadius: 12, padding: 20, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ width: 44, height: 44, borderRadius: 10, background: C.goldBg, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
      <div>
        <p style={{ fontSize: 24, fontWeight: 800, color: C.text, margin: 0 }}>{value.toLocaleString()}</p>
        <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{label}</p>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [memorials, setMemorials] = useState<(Memorial & { owner_email: string })[]>([]);
  const [users, setUsers] = useState<(AuthUser & { memorial_count: number })[]>([]);
  const [tab, setTab] = useState<"overview" | "memorials" | "users">("overview");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { nav({ to: "/login" }); return; }
    if (ADMIN_EMAIL && user.email !== ADMIN_EMAIL) { setError("Access denied. Admin only."); setLoading(false); return; }
    getAdminStats().then(s => { setStats(s); setLoading(false); }).catch(() => { setError("Access denied."); setLoading(false); });
  }, [user, authLoading, nav]);

  useEffect(() => {
    if (tab === "memorials") {
      adminGetMemorials(page).then(r => { setMemorials(r.memorials); setTotalPages(r.pages); });
    } else if (tab === "users") {
      adminGetUsers(page).then(r => { setUsers(r.users); setTotalPages(r.pages); });
    }
  }, [tab, page]);

  const handleDeleteMemorial = async (id: string, name: string) => {
    if (!confirm(`Delete memorial "${name}"? This cannot be undone.`)) return;
    setDeleting(id);
    await adminDeleteMemorial(id);
    setMemorials(p => p.filter(m => m.id !== id));
    if (stats) setStats({ ...stats, memorials: stats.memorials - 1 });
    setDeleting(null);
  };

  if (authLoading || loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}>
      <Loader2 className="animate-spin" style={{ width: 32, height: 32, color: C.gold }} />
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}>
      <div style={{ background: C.card, borderRadius: 14, padding: 40, textAlign: "center", border: `1px solid ${C.border}` }}>
        <p style={{ fontSize: 18, fontWeight: 700, color: C.error }}>{error}</p>
        <Link to="/" style={{ display: "inline-block", marginTop: 16, color: C.gold, fontSize: 14, fontWeight: 600 }}>← Back home</Link>
      </div>
    </div>
  );

  const tabStyle = (t: string): React.CSSProperties => ({
    padding: "10px 20px", fontSize: 14, fontWeight: 600, border: "none", background: "none", cursor: "pointer",
    color: tab === t ? C.gold : C.muted, borderBottom: tab === t ? `3px solid ${C.gold}` : "3px solid transparent",
  });

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingTop: 68 }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 24px" }}>
        <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 30, fontWeight: 800, color: C.text, marginBottom: 8 }}>Admin Panel</h1>
        <p style={{ fontSize: 14, color: C.muted, marginBottom: 32 }}>Platform management</p>

        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 28 }}>
          <button style={tabStyle("overview")} onClick={() => setTab("overview")}>Overview</button>
          <button style={tabStyle("memorials")} onClick={() => { setTab("memorials"); setPage(1); }}>Memorials</button>
          <button style={tabStyle("users")} onClick={() => { setTab("users"); setPage(1); }}>Users</button>
        </div>

        {tab === "overview" && stats && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
            <StatCard label="Total Users" value={stats.users} icon={<Users style={{ width: 20, height: 20, color: C.gold }} />} />
            <StatCard label="Memorials" value={stats.memorials} icon={<Heart style={{ width: 20, height: 20, color: C.gold }} />} />
            <StatCard label="Tributes" value={stats.stories} icon={<Image style={{ width: 20, height: 20, color: C.gold }} />} />
            <StatCard label="Media Files" value={stats.media} icon={<Image style={{ width: 20, height: 20, color: C.gold }} />} />
            <StatCard label="Total Views" value={stats.total_views} icon={<Eye style={{ width: 20, height: 20, color: C.gold }} />} />
          </div>
        )}

        {tab === "memorials" && (
          <div>
            <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: C.bg }}>
                    {["Name", "Owner", "Privacy", "Created", ""].map(h => (
                      <th key={h} style={{ padding: "12px 16px", fontSize: 12, fontWeight: 700, color: C.muted, textAlign: "left", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {memorials.map(m => (
                    <tr key={m.id} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ padding: "12px 16px" }}>
                        <Link to="/memorial/$slug" params={{ slug: m.slug }} style={{ fontSize: 14, fontWeight: 600, color: C.text, textDecoration: "none" }}>{m.name}</Link>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 13, color: C.muted }}>{m.owner_email}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 8px", borderRadius: 20, background: !!Number(m.is_private) ? "#fff5f5" : "#f0fff4", color: !!Number(m.is_private) ? "#e53e3e" : "#22863a" }}>
                          {!!Number(m.is_private) ? "Private" : "Public"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 13, color: C.muted }}>{new Date(m.created_at).toLocaleDateString()}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <button onClick={() => handleDeleteMemorial(m.id, m.name)} disabled={deleting === m.id} style={{ background: "#fff5f5", border: "1px solid #fed7d7", borderRadius: 6, padding: "6px 10px", cursor: "pointer", color: C.error }}>
                          {deleting === m.id ? <Loader2 style={{ width: 13, height: 13 }} className="animate-spin" /> : <Trash2 style={{ width: 13, height: 13 }} />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {memorials.length === 0 && <p style={{ padding: "24px", textAlign: "center", color: C.muted, fontSize: 14 }}>No memorials found.</p>}
            </div>
            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", color: C.text }}>
                  <ChevronLeft style={{ width: 16, height: 16 }} />
                </button>
                <span style={{ padding: "8px 14px", fontSize: 14, color: C.muted }}>Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", color: C.text }}>
                  <ChevronRight style={{ width: 16, height: 16 }} />
                </button>
              </div>
            )}
          </div>
        )}

        {tab === "users" && (
          <div>
            <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: C.bg }}>
                    {["Email", "Display Name", "Memorials", "Joined"].map(h => (
                      <th key={h} style={{ padding: "12px 16px", fontSize: 12, fontWeight: 700, color: C.muted, textAlign: "left", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ padding: "12px 16px", fontSize: 14, color: C.text }}>{u.email}</td>
                      <td style={{ padding: "12px 16px", fontSize: 14, color: C.muted }}>{u.display_name ?? "—"}</td>
                      <td style={{ padding: "12px 16px", fontSize: 14, fontWeight: 600, color: C.text }}>{u.memorial_count}</td>
                      <td style={{ padding: "12px 16px", fontSize: 13, color: C.muted }}>{new Date(u.created_at ?? "").toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <p style={{ padding: "24px", textAlign: "center", color: C.muted, fontSize: 14 }}>No users found.</p>}
            </div>
            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", color: C.text }}>
                  <ChevronLeft style={{ width: 16, height: 16 }} />
                </button>
                <span style={{ padding: "8px 14px", fontSize: 14, color: C.muted }}>Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, cursor: "pointer", color: C.text }}>
                  <ChevronRight style={{ width: 16, height: 16 }} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
