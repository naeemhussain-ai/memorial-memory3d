import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getMemorialBySlug, updateMemorial, addMemorialDate, deleteMemorialDate, getMemorialDates } from "@/lib/memorial-api";
import type { Memorial, MemorialDate } from "@/types/memorial";
import { Loader2, ArrowLeft, Heart, Plus, Trash2, Save } from "lucide-react";

export const Route = createFileRoute("/memorial/$slug/edit")({ component: EditPage });

const inp: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #e4e6ea", fontSize: 15, color: "#1c1e21", outline: "none", boxSizing: "border-box", fontFamily: "inherit" };
const lbl: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: "#65676b", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" };

export default function EditPage() {
  const { slug }        = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const nav             = useNavigate();

  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [dates,    setDates]    = useState<MemorialDate[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");
  const [saved,    setSaved]    = useState(false);

  const [name,      setName]      = useState("");
  const [bio,       setBio]       = useState("");
  const [birth,     setBirth]     = useState("");
  const [death,     setDeath]     = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  const [newDateLabel, setNewDateLabel] = useState("");
  const [newDateVal,   setNewDateVal]   = useState("");
  const [addingDate,   setAddingDate]   = useState(false);
  const [deletingDate, setDeletingDate] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) { nav({ to: "/login" }); return; }
    if (!user) return;
    async function load() {
      const m = await getMemorialBySlug(slug);
      if (!m || m.owner_id !== user!.id) { nav({ to: "/dashboard" }); return; }
      setMemorial(m);
      setName(m.name); setBio(m.bio ?? ""); setBirth(m.birth_date ?? ""); setDeath(m.death_date ?? ""); setIsPrivate(!!Number(m.is_private));
      const d = await getMemorialDates(m.id);
      setDates(d); setLoading(false);
    }
    load();
  }, [user, authLoading, slug, nav]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memorial || !name.trim()) { setError("Name is required"); return; }
    setSaving(true); setError("");
    try {
      const updated = await updateMemorial(memorial.id, { name: name.trim(), bio: bio || null, birth_date: birth || null, death_date: death || null, is_private: isPrivate });
      setMemorial(updated); setSaved(true); setTimeout(() => setSaved(false), 2500);
    } catch (err) { setError(err instanceof Error ? err.message : "Save failed"); }
    finally { setSaving(false); }
  };

  const handleAddDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memorial || !newDateLabel.trim() || !newDateVal) return;
    setAddingDate(true);
    try {
      const d = await addMemorialDate({ memorial_id: memorial.id, label: newDateLabel.trim(), date: newDateVal });
      setDates(p => [...p, d]); setNewDateLabel(""); setNewDateVal("");
    } finally { setAddingDate(false); }
  };

  const handleDeleteDate = async (id: string) => {
    setDeletingDate(id);
    await deleteMemorialDate(id);
    setDates(p => p.filter(d => d.id !== id));
    setDeletingDate(null);
  };

  if (loading || authLoading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f0eb", paddingTop: 68 }}>
      <Loader2 style={{ width: 32, height: 32, color: "#b8962e" }} className="animate-spin" />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f5f0eb", paddingTop: 68, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 24px" }}>

        <Link to="/memorial/$slug" params={{ slug }} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#6b6560", fontSize: 14, fontWeight: 500, textDecoration: "none", marginBottom: 28 }}>
          <ArrowLeft style={{ width: 16, height: 16 }} /> Back to Memorial
        </Link>

        {/* Main form */}
        <div style={{ background: "#fff", borderRadius: 20, padding: 36, boxShadow: "0 2px 16px rgba(0,0,0,0.08)", border: "1px solid #e8e0d6", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
            <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#b8962e", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Heart style={{ width: 18, height: 18, color: "#fff", fill: "#fff" }} />
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 24, fontWeight: 800, color: "#111111", margin: 0 }}>Edit Memorial</h1>
          </div>

          {error && <div style={{ background: "#fff5f5", border: "1px solid #feb2b2", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#c53030", fontSize: 14 }}>{error}</div>}
          {saved && <div style={{ background: "#f0fff4", border: "1px solid #9ae6b4", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#276749", fontSize: 14, fontWeight: 600 }}>Saved successfully!</div>}

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <label style={lbl}>Full Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} required style={inp} />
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
              <textarea value={bio} onChange={e => setBio(e.target.value)} rows={5} style={{ ...inp, resize: "vertical" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "#f0f2f5", borderRadius: 10 }}>
              <input type="checkbox" id="priv" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} style={{ width: 18, height: 18, cursor: "pointer", accentColor: "#b8962e" }} />
              <label htmlFor="priv" style={{ cursor: "pointer", fontSize: 14, color: "#1c1e21", fontWeight: 500 }}>
                Private memorial
                <span style={{ display: "block", fontSize: 12, color: "#65676b", fontWeight: 400 }}>Only accessible with a share link</span>
              </label>
            </div>
            <button type="submit" disabled={saving} style={{ padding: "13px", background: "#b8962e", color: "#fff", borderRadius: 10, fontSize: 15, fontWeight: 700, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: saving ? 0.7 : 1 }}>
              {saving ? <><Loader2 style={{ width: 16, height: 16 }} className="animate-spin" /> Saving...</> : <><Save style={{ width: 16, height: 16 }} /> Save Changes</>}
            </button>
          </form>
        </div>

        {/* Dates section */}
        <div style={{ background: "#fff", borderRadius: 20, padding: 36, boxShadow: "0 2px 16px rgba(0,0,0,0.08)", border: "1px solid #e8e0d6" }}>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 20, fontWeight: 700, color: "#111111", marginBottom: 22 }}>Important Dates</h2>

          {dates.map(d => (
            <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #e4e6ea" }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: "#1c1e21", margin: 0 }}>{d.label}</p>
                <p style={{ fontSize: 12, color: "#65676b", margin: 0 }}>{new Date(d.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
              </div>
              <button onClick={() => handleDeleteDate(d.id)} disabled={deletingDate === d.id} style={{ padding: "6px 10px", background: "#fff5f5", borderRadius: 8, border: "1px solid #fed7d7", cursor: "pointer", color: "#e53e3e" }}>
                {deletingDate === d.id ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Trash2 style={{ width: 14, height: 14 }} />}
              </button>
            </div>
          ))}

          <form onSubmit={handleAddDate} style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input value={newDateLabel} onChange={e => setNewDateLabel(e.target.value)} placeholder="Label (e.g. Birthday)" required style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #e4e6ea", fontSize: 14, outline: "none" }} />
              <input type="date" value={newDateVal} onChange={e => setNewDateVal(e.target.value)} required style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #e4e6ea", fontSize: 14, outline: "none" }} />
            </div>
            <button type="submit" disabled={addingDate} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 18px", background: "#111111", color: "#fff", borderRadius: 8, fontSize: 14, fontWeight: 600, border: "none", cursor: "pointer", width: "fit-content" }}>
              {addingDate ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Plus style={{ width: 14, height: 14 }} />} Add Date
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
