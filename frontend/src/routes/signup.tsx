import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Mail, Lock, Heart, Loader2 } from "lucide-react";

export const Route = createFileRoute("/signup")({ component: SignupPage });

export default function SignupPage() {
  const { signUp, user } = useAuth();
  const nav = useNavigate();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [error, setError]       = useState("");
  const [busy, setBusy]         = useState(false);

  if (user) { nav({ to: "/dashboard" }); return null; }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setBusy(true); setError("");
    try { await signUp(email, password); nav({ to: "/dashboard" }); }
    catch (err) { setError(err instanceof Error ? err.message : "Sign up failed"); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", paddingTop: 68 }}>
      <div style={{ flex: 1, background: "#111111", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", padding: 48, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(184,150,46,0.1) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "relative", textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#b8962e", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
            <Heart style={{ width: 28, height: 28, color: "#fff", fill: "#fff" }} />
          </div>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 30, fontWeight: 800, color: "#fff", marginBottom: 14 }}>Memorial Platform</h2>
          <p style={{ fontFamily: "'Inter', system-ui, sans-serif", color: "rgba(255,255,255,0.5)", fontSize: 15, textAlign: "center", maxWidth: 300, lineHeight: 1.8, fontStyle: "italic" }}>
            "In the end, it's not the years in your life that count. It's the life in your years."
          </p>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 48, background: "#f5f0eb" }}>
        <div style={{ width: "100%", maxWidth: 380 }}>
          <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 30, fontWeight: 800, color: "#111", marginBottom: 6 }}>Create an account</h1>
          <p style={{ fontFamily: "'Inter', system-ui, sans-serif", color: "#6b6560", fontSize: 14, marginBottom: 32 }}>Free forever — no credit card required</p>

          {error && (
            <div style={{ background: "#fff5f5", border: "1px solid #feb2b2", borderRadius: 8, padding: "12px 16px", marginBottom: 20, color: "#c53030", fontSize: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ position: "relative" }}>
              <Mail style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: "#65676b" }} />
              <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email address" required
                style={{ width: "100%", padding: "13px 14px 13px 44px", borderRadius: 10, border: "1px solid #e4e6ea", fontSize: 15, outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ position: "relative" }}>
              <Lock style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: "#65676b" }} />
              <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="Password (min 6 chars)" required minLength={6}
                style={{ width: "100%", padding: "13px 14px 13px 44px", borderRadius: 10, border: "1px solid #e4e6ea", fontSize: 15, outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ position: "relative" }}>
              <Lock style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: "#65676b" }} />
              <input value={confirm} onChange={e => setConfirm(e.target.value)} type="password" placeholder="Confirm password" required
                style={{ width: "100%", padding: "13px 14px 13px 44px", borderRadius: 10, border: "1px solid #e4e6ea", fontSize: 15, outline: "none", boxSizing: "border-box" }} />
            </div>
            <button type="submit" disabled={busy}
              style={{ padding: "13px", background: "#b8962e", color: "#fff", borderRadius: 10, fontSize: 16, fontWeight: 700, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.7 : 1 }}>
              {busy && <Loader2 style={{ width: 18, height: 18 }} className="animate-spin" />}
              Create Account
            </button>
          </form>

          <p style={{ textAlign: "center", color: "#65676b", fontSize: 14, marginTop: 24 }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "#b8962e", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
