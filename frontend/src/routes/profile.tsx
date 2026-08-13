import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getMyMemorials, updateMemorial } from "@/lib/memorial-api";
import type { Memorial } from "@/types/memorial";
import { Loader2, User, Lock, Save, CheckCircle, Globe, Heart, Pencil } from "lucide-react";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

const C = { bg: "#f5f0eb", card: "#fff", border: "#e8e0d6", text: "#1a1a1a", muted: "#6b6560", gold: "#b8962e", goldBg: "#fdf3dc", shadow: "0 1px 4px rgba(0,0,0,0.08)", error: "#e53e3e" };
const serif = "'Playfair Display', Georgia, serif";

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ background: C.card, borderRadius: 14, boxShadow: C.shadow, border: `1px solid ${C.border}`, padding: 24, marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: C.goldBg, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function PrivacyToggle({ isPrivate, busy, onToggle }: { isPrivate: boolean; busy: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      disabled={busy}
      title={isPrivate ? "Private — click to make public" : "Public — click to make private"}
      style={{
        width: 48, height: 26, borderRadius: 13, border: "none",
        background: isPrivate ? "#d1d5db" : C.gold,
        cursor: busy ? "not-allowed" : "pointer",
        position: "relative", transition: "background 0.2s", flexShrink: 0,
        opacity: busy ? 0.6 : 1,
      }}
    >
      <div style={{
        width: 20, height: 20, borderRadius: "50%", background: "#fff",
        position: "absolute", top: 3,
        left: isPrivate ? 3 : 25,
        transition: "left 0.2s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </button>
  );
}

export default function ProfilePage() {
  const { user, loading: authLoading, updateProfile, changePassword } = useAuth();
  const nav = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [nameMsg, setNameMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [nameBusy, setNameBusy] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const [memorialsLoading, setMemorialsLoading] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) nav({ to: "/login" });
    if (user?.display_name) setDisplayName(user.display_name);
  }, [user, authLoading, nav]);

  useEffect(() => {
    if (!user) return;
    setMemorialsLoading(true);
    getMyMemorials().then(m => { setMemorials(m); setMemorialsLoading(false); });
  }, [user]);

  const handleNameSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setNameBusy(true); setNameMsg(null);
    try {
      await updateProfile(displayName.trim());
      setNameMsg({ type: "success", text: "Display name updated!" });
    } catch (err: unknown) {
      setNameMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to update" });
    }
    setNameBusy(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) { setPwMsg({ type: "error", text: "Passwords do not match" }); return; }
    if (newPw.length < 6) { setPwMsg({ type: "error", text: "Password must be at least 6 characters" }); return; }
    setPwBusy(true); setPwMsg(null);
    try {
      await changePassword(currentPw, newPw);
      setPwMsg({ type: "success", text: "Password changed successfully!" });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
    } catch (err: unknown) {
      setPwMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to change password" });
    }
    setPwBusy(false);
  };

  const handlePrivacyToggle = async (m: Memorial) => {
    const currentPrivate = !!Number(m.is_private);
    setPrivacyBusy(m.id);
    try {
      const updated = await updateMemorial(m.id, { is_private: !currentPrivate } as Partial<Memorial>);
      setMemorials(prev => prev.map(x => x.id === m.id ? updated : x));
    } catch {}
    setPrivacyBusy(null);
  };

  if (authLoading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}>
      <Loader2 className="animate-spin" style={{ width: 32, height: 32, color: C.gold }} />
    </div>
  );

  const inp: React.CSSProperties = { width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, outline: "none", boxSizing: "border-box" };
  const btn = (disabled?: boolean): React.CSSProperties => ({ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 20px", background: C.gold, color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1 });

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingTop: 68 }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "40px 24px" }}>
        <h1 style={{ fontFamily: serif, fontSize: 28, fontWeight: 800, color: C.text, marginBottom: 8 }}>Profile Settings</h1>
        <p style={{ fontSize: 14, color: C.muted, marginBottom: 32 }}>Manage your account: {user?.email}</p>

        {/* ── My Memorials (privacy toggles) ── */}
        <Section title="My Memorials" icon={<Heart style={{ width: 18, height: 18, color: C.gold }} />}>
          {memorialsLoading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "20px 0" }}>
              <Loader2 className="animate-spin" style={{ width: 22, height: 22, color: C.gold }} />
            </div>
          ) : memorials.length === 0 ? (
            <p style={{ fontSize: 14, color: C.muted, textAlign: "center", padding: "16px 0" }}>
              No memorials yet.{" "}
              <Link to="/create" style={{ color: C.gold, fontWeight: 600, textDecoration: "none" }}>Create one</Link>
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {memorials.map((m, i) => {
                const isPrivate = !!Number(m.is_private);
                const isBusy = privacyBusy === m.id;
                return (
                  <div key={m.id} style={{
                    display: "flex", alignItems: "center", gap: 14,
                    padding: "14px 0",
                    borderBottom: i < memorials.length - 1 ? `1px solid ${C.border}` : "none",
                  }}>
                    {/* Avatar */}
                    <div style={{
                      width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
                      background: C.goldBg, border: `2px solid ${C.border}`,
                      overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {m.profile_photo
                        ? <img src={m.profile_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <span style={{ fontFamily: serif, fontSize: 18, fontWeight: 700, color: C.gold }}>{m.name.charAt(0)}</span>
                      }
                    </div>

                    {/* Name + status */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 14, fontWeight: 700, color: C.text, margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.name}</p>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                        {isPrivate
                          ? <><Lock style={{ width: 11, height: 11, color: C.muted }} /><span style={{ fontSize: 12, color: C.muted }}>Private — link only</span></>
                          : <><Globe style={{ width: 11, height: 11, color: "#22863a" }} /><span style={{ fontSize: 12, color: "#22863a" }}>Public — visible in Discover</span></>
                        }
                      </div>
                    </div>

                    {/* Privacy toggle */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {isBusy && <Loader2 className="animate-spin" style={{ width: 14, height: 14, color: C.gold }} />}
                      <PrivacyToggle isPrivate={isPrivate} busy={isBusy} onToggle={() => handlePrivacyToggle(m)} />
                    </div>

                    {/* Edit link */}
                    <Link to="/memorial/$slug/edit" params={{ slug: m.slug }} title="Edit memorial" style={{ color: C.muted, display: "flex" }}>
                      <Pencil style={{ width: 15, height: 15 }} />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
          <p style={{ fontSize: 12, color: C.muted, marginTop: 16, lineHeight: 1.6 }}>
            <strong>Private</strong> memorials are only accessible via their share link.<br />
            <strong>Public</strong> memorials appear in Discover and show recent activity in the feed.
          </p>
        </Section>

        {/* ── Display Name ── */}
        <Section title="Display Name" icon={<User style={{ width: 18, height: 18, color: C.gold }} />}>
          <form onSubmit={handleNameSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your display name" style={inp} />
            {nameMsg && (
              <p style={{ fontSize: 13, color: nameMsg.type === "success" ? "#22863a" : C.error, display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
                {nameMsg.type === "success" && <CheckCircle style={{ width: 14, height: 14 }} />} {nameMsg.text}
              </p>
            )}
            <div>
              <button type="submit" disabled={nameBusy || !displayName.trim()} style={btn(nameBusy || !displayName.trim())}>
                {nameBusy ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Save style={{ width: 14, height: 14 }} />} Save Name
              </button>
            </div>
          </form>
        </Section>

        {/* ── Change Password ── */}
        <Section title="Change Password" icon={<Lock style={{ width: 18, height: 18, color: C.gold }} />}>
          <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="Current password" required style={inp} />
            <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="New password (min 6 chars)" required style={inp} />
            <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Confirm new password" required style={inp} />
            {pwMsg && (
              <p style={{ fontSize: 13, color: pwMsg.type === "success" ? "#22863a" : C.error, display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
                {pwMsg.type === "success" && <CheckCircle style={{ width: 14, height: 14 }} />} {pwMsg.text}
              </p>
            )}
            <div>
              <button type="submit" disabled={pwBusy || !currentPw || !newPw || !confirmPw} style={btn(pwBusy)}>
                {pwBusy ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Lock style={{ width: 14, height: 14 }} />} Change Password
              </button>
            </div>
          </form>
        </Section>
      </div>
    </div>
  );
}
