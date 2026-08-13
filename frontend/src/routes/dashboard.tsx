import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getMyMemorials, deleteMemorial } from "@/lib/memorial-api";
import type { Memorial } from "@/types/memorial";
import { Loader2, Plus, Heart, Eye, Pencil, Trash2, Lock, Image } from "lucide-react";

export const Route = createFileRoute("/dashboard")({ component: DashboardPage });

const N = "#111111", G = "#b8962e", BG = "#f5f0eb", BD = "#e8e0d6";
const serif = "'Playfair Display', Georgia, serif";
const sans  = "'Inter', system-ui, sans-serif";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const [loading, setLoading]     = useState(true);
  const [deleting, setDeleting]   = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) { nav({ to: "/login" }); return; }
    if (!user) return;
    getMyMemorials().then(m => { setMemorials(m); setLoading(false); });
  }, [user, authLoading, nav]);

  const handleDelete = async (m: Memorial) => {
    if (!confirm(`Delete memorial for "${m.name}"? This cannot be undone.`)) return;
    setDeleting(m.id);
    await deleteMemorial(m.id);
    setMemorials(p => p.filter(x => x.id !== m.id));
    setDeleting(null);
  };

  const fmtYear = (d: string | null) => d ? new Date(d).getFullYear() : null;

  if (authLoading || loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: BG, paddingTop: 68 }}>
      <Loader2 style={{ width: 32, height: 32, color: G }} className="animate-spin" />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: BG, paddingTop: 68, fontFamily: sans }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 24px" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 36 }}>
          <div>
            <h1 style={{ fontFamily: serif, fontSize: 30, fontWeight: 800, color: N, margin: 0 }}>My Memorials</h1>
            <p style={{ fontFamily: sans, color: "#6b6560", fontSize: 14, marginTop: 5 }}>Logged in as {user?.email}</p>
          </div>
          <Link to="/create"
            style={{ display: "inline-flex", alignItems: "center", gap: 8, background: G, color: "#111", padding: "11px 22px", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", fontFamily: sans }}>
            <Plus style={{ width: 17, height: 17 }} /> Create Memorial
          </Link>
        </div>

        {/* Grid */}
        {memorials.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 24px", background: "#fff", borderRadius: 20, border: `1px solid ${BD}`, boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
            <Heart style={{ width: 52, height: 52, color: G, opacity: 0.25, margin: "0 auto 16px" }} />
            <h2 style={{ fontFamily: serif, fontSize: 22, fontWeight: 800, color: N, marginBottom: 10 }}>No memorials yet</h2>
            <p style={{ fontFamily: sans, color: "#6b6560", fontSize: 15, marginBottom: 28 }}>Create your first memorial to honor someone special.</p>
            <Link to="/create" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: G, color: "#111", padding: "12px 28px", borderRadius: 10, fontSize: 15, fontWeight: 700, textDecoration: "none", fontFamily: sans }}>
              <Plus style={{ width: 18, height: 18 }} /> Create Memorial
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
            {memorials.map(m => {
              const by = fmtYear(m.birth_date), dy = fmtYear(m.death_date);
              return (
                <div key={m.id} style={{ background: "#fff", borderRadius: 18, overflow: "hidden", boxShadow: "0 2px 16px rgba(0,0,0,0.08)", border: `1px solid ${BD}` }}>
                  {/* Cover */}
                  <div style={{ height: 148, background: "linear-gradient(135deg,#111111,#1c1c1c)", position: "relative", overflow: "hidden" }}>
                    {m.cover_photo
                      ? <img src={m.cover_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Heart style={{ width: 36, height: 36, color: "rgba(184,150,46,0.3)", fill: "rgba(184,150,46,0.3)" }} />
                        </div>
                    }
                    {!!Number(m.is_private) && (
                      <div style={{ position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,0.65)", borderRadius: 20, padding: "4px 10px", display: "flex", alignItems: "center", gap: 4 }}>
                        <Lock style={{ width: 10, height: 10, color: "#fff" }} />
                        <span style={{ fontFamily: sans, fontSize: 11, color: "#fff", fontWeight: 600 }}>Private</span>
                      </div>
                    )}
                  </div>
                  {/* Avatar + Info */}
                  <div style={{ padding: "0 18px 18px", marginTop: -26, position: "relative" }}>
                    <div style={{ width: 58, height: 58, borderRadius: "50%", background: "#fdf3dc", border: "3px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: serif, fontSize: 22, fontWeight: 800, color: G, boxShadow: "0 2px 10px rgba(0,0,0,0.15)", overflow: "hidden" }}>
                      {m.profile_photo
                        ? <img src={m.profile_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : m.name.charAt(0)
                      }
                    </div>
                    <h3 style={{ fontFamily: serif, fontSize: 18, fontWeight: 700, color: N, margin: "10px 0 3px" }}>{m.name}</h3>
                    {(by || dy) && <p style={{ fontFamily: sans, fontSize: 13, color: "#6b6560", margin: 0 }}>{by && dy ? `${by} – ${dy}` : by || dy}</p>}
                    {m.bio && <p style={{ fontFamily: sans, fontSize: 13, color: "#6b6560", marginTop: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{m.bio}</p>}
                    <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                      <Link to="/memorial/$slug" params={{ slug: m.slug }}
                        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px", background: BG, borderRadius: 8, fontSize: 13, fontWeight: 600, color: N, textDecoration: "none", border: `1px solid ${BD}`, fontFamily: sans }}>
                        <Eye style={{ width: 14, height: 14 }} /> View
                      </Link>
                      <Link to="/memorial/$slug/edit" params={{ slug: m.slug }}
                        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px", background: BG, borderRadius: 8, fontSize: 13, fontWeight: 600, color: N, textDecoration: "none", border: `1px solid ${BD}`, fontFamily: sans }}>
                        <Pencil style={{ width: 14, height: 14 }} /> Edit
                      </Link>
                      <button onClick={() => handleDelete(m)} disabled={deleting === m.id}
                        style={{ padding: "9px 12px", background: "#fff5f5", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#e53e3e", border: "1px solid #fed7d7", cursor: "pointer" }}>
                        {deleting === m.id ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Trash2 style={{ width: 14, height: 14 }} />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
