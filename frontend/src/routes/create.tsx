import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { createMemorial } from "@/lib/memorial-api";
import { Loader2, Heart, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/create")({ component: CreatePage });

const inp: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #e4e6ea", fontSize: 15, color: "#1c1e21", outline: "none", boxSizing: "border-box", fontFamily: "inherit" };
const lbl: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "#65676b", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" };

export default function CreatePage() {
  const { user, loading } = useAuth();
  const nav = useNavigate();

  const [name,      setName]      = useState("");
  const [bio,       setBio]       = useState("");
  const [birth,     setBirth]     = useState("");
  const [death,     setDeath]     = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [busy,      setBusy]      = useState(false);
  const [error,     setError]     = useState("");

  useEffect(() => {
    if (!loading && !user) nav({ to: "/login" });
  }, [user, loading, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Name is required"); return; }
    setBusy(true); setError("");
    try {
      const m = await createMemorial({ name: name.trim(), bio: bio || undefined, birth_date: birth || undefined, death_date: death || undefined, is_private: isPrivate });
      nav({ to: "/memorial/$slug", params: { slug: m.slug } });
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to create memorial"); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f5f0eb", paddingTop: 68, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "40px 24px" }}>
        <Link to="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#6b6560", fontSize: 14, fontWeight: 500, textDecoration: "none", marginBottom: 24 }}>
          <ArrowLeft style={{ width: 16, height: 16 }} /> Back to Dashboard
        </Link>

        <div style={{ background: "#fff", borderRadius: 20, padding: 40, boxShadow: "0 2px 16px rgba(0,0,0,0.08)", border: "1px solid #e8e0d6" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#b8962e", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Heart style={{ width: 20, height: 20, color: "#fff", fill: "#fff" }} />
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 26, fontWeight: 800, color: "#111111", margin: 0 }}>Create a Memorial</h1>
          </div>

          {error && <div style={{ background: "#fff5f5", border: "1px solid #feb2b2", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#c53030", fontSize: 14 }}>{error}</div>}

          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <label style={lbl}>Full Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Jane Smith" required style={inp} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label style={lbl}>Date of Birth</label>
                <input type="date" value={birth} onChange={e => setBirth(e.target.value)} style={inp} />
              </div>
              <div>
                <label style={lbl}>Date of Passing</label>
                <input type="date" value={death} onChange={e => setDeath(e.target.value)} style={inp} />
              </div>
            </div>

            <div>
              <label style={lbl}>Biography</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Write a brief biography..." rows={5}
                style={{ ...inp, resize: "vertical" }} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "#f0f2f5", borderRadius: 10 }}>
              <input type="checkbox" id="private" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)}
                style={{ width: 18, height: 18, cursor: "pointer", accentColor: "#b8962e" }} />
              <label htmlFor="private" style={{ cursor: "pointer", fontSize: 15, color: "#1c1e21", fontWeight: 500 }}>
                Make this memorial private
                <span style={{ display: "block", fontSize: 12, color: "#65676b", fontWeight: 400 }}>Only accessible with a share link</span>
              </label>
            </div>

            <button type="submit" disabled={busy}
              style={{ padding: "14px", background: "#b8962e", color: "#fff", borderRadius: 10, fontSize: 16, fontWeight: 700, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.7 : 1, marginTop: 4 }}>
              {busy ? <><Loader2 style={{ width: 18, height: 18 }} className="animate-spin" /> Creating...</> : <><Heart style={{ width: 18, height: 18 }} /> Create Memorial</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
