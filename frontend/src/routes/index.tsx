import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, QrCode, Share2, Camera, Star, ArrowRight, Check } from "lucide-react";

export const Route = createFileRoute("/")({ component: LandingPage });

const G    = "#b8962e";
const N    = "#111111";
const serif = "'Playfair Display', Georgia, serif";
const sans  = "'Inter', system-ui, sans-serif";

const steps = [
  {
    num: "01",
    icon: <Camera style={{ width: 28, height: 28, color: G }} />,
    title: "Create",
    desc: "Upload a photo and fill in their name, dates, and biography to build a beautiful memorial page.",
  },
  {
    num: "02",
    icon: <QrCode style={{ width: 28, height: 28, color: G }} />,
    title: "Get a QR Code",
    desc: "Each memorial gets a unique QR code you can print on cards, flowers, or gravestone plaques.",
  },
  {
    num: "03",
    icon: <Share2 style={{ width: 28, height: 28, color: G }} />,
    title: "Share & Remember",
    desc: "Share the memorial link with family worldwide. Add photos, videos, and tributes together.",
  },
];

const features = [
  "Beautiful memorial page with cover photo & biography",
  "Unlimited photos & video links",
  "Unique QR code for physical memorials",
  "Private or public sharing options",
  "Family tributes & comments",
  "Accessible from any device, anywhere",
];

const testimonials = [
  {
    name: "Sarah M.",
    role: "Daughter",
    stars: 5,
    text: "This platform gave our family a beautiful way to remember our mother. Friends from around the world left tributes that brought us to tears.",
  },
  {
    name: "Nicole W.",
    role: "Granddaughter",
    stars: 5,
    text: "Touching tribute to my grandfather. The QR code on the headstone means anyone visiting can scan and see his whole life story.",
  },
  {
    name: "Kenneth A.",
    role: "A Grieving Father",
    stars: 5,
    text: "A beautiful way to preserve the memory of my son. Simple to use and incredibly meaningful. I am so grateful for this platform.",
  },
];

function StarRow({ count }: { count: number }) {
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} style={{ width: 15, height: 15, fill: G, color: G }} />
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div style={{ paddingTop: 68, fontFamily: sans }}>

      {/* ── HERO ── */}
      <section style={{
        background: N,
        minHeight: "calc(100vh - 68px)",
        display: "flex", alignItems: "center",
        padding: "60px 40px",
        position: "relative", overflow: "hidden",
      }}>
        {/* ambient glow */}
        <div style={{
          position: "absolute", top: "-20%", right: "-10%",
          width: 600, height: 600,
          background: "radial-gradient(circle, rgba(184,150,46,0.12) 0%, transparent 65%)",
          pointerEvents: "none",
        }} />

        <div style={{ maxWidth: 1200, margin: "0 auto", width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 80, alignItems: "center" }}>

          {/* Left — text */}
          <div>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "rgba(184,150,46,0.12)",
              border: "1px solid rgba(184,150,46,0.28)",
              borderRadius: 100, padding: "6px 16px", marginBottom: 32,
            }}>
              <Heart style={{ width: 13, height: 13, color: G, fill: G }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: G, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Digital Memorials
              </span>
            </div>

            <h1 style={{
              fontFamily: serif,
              fontSize: "clamp(36px, 5vw, 60px)",
              fontWeight: 800, color: "#fff",
              lineHeight: 1.1, marginBottom: 24,
            }}>
              No life should<br />
              ever be <span style={{ color: G, fontStyle: "italic" }}>forgotten.</span>
            </h1>

            <p style={{
              fontSize: 16, color: "rgba(255,255,255,0.55)",
              lineHeight: 1.8, marginBottom: 40, maxWidth: 460,
            }}>
              Create a beautiful digital memorial for your loved one. Share memories, photos, and tributes — and keep their story alive for generations to come.
            </p>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/signup" style={{
                padding: "14px 32px", background: G, color: "#111",
                borderRadius: 10, fontSize: 15, fontWeight: 700,
                textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8,
              }}>
                Create a Memorial <ArrowRight style={{ width: 16, height: 16 }} />
              </Link>
              <a href="#how-it-works" style={{
                padding: "14px 28px",
                background: "rgba(255,255,255,0.06)",
                color: "rgba(255,255,255,0.8)",
                borderRadius: 10, fontSize: 15, fontWeight: 500,
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.12)",
              }}>
                How It Works
              </a>
            </div>
          </div>

          {/* Right — visual card */}
          <div style={{ position: "relative" }}>
            <div style={{
              borderRadius: 24,
              overflow: "hidden",
              background: "linear-gradient(145deg, #1e1e1e, #2a2a2a)",
              border: "1px solid rgba(255,255,255,0.08)",
              boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
              padding: 0,
            }}>
              {/* mock memorial card */}
              <div style={{ height: 220, background: "linear-gradient(135deg,#1a1a1a,#2d2d2d)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{
                    width: 90, height: 90, borderRadius: "50%",
                    background: "linear-gradient(135deg, #b8962e, #d4af5a)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto 16px",
                    boxShadow: "0 8px 24px rgba(184,150,46,0.35)",
                  }}>
                    <Heart style={{ width: 40, height: 40, color: "#fff", fill: "#fff" }} />
                  </div>
                  <p style={{ fontFamily: serif, fontSize: 22, fontWeight: 700, color: "#fff", margin: 0 }}>Eleanor Rose</p>
                  <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 4 }}>1942 – 2024</p>
                </div>
                <div style={{
                  position: "absolute", top: 14, right: 14,
                  background: G, color: "#111",
                  borderRadius: 20, padding: "4px 12px",
                  fontSize: 11, fontWeight: 700, letterSpacing: "0.05em",
                }}>
                  LIVE
                </div>
              </div>
              <div style={{ padding: "24px 28px 28px" }}>
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", lineHeight: 1.7, marginBottom: 20 }}>
                  "She was the light of our family — a devoted mother, a fierce gardener, and the best storyteller we knew."
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ flex: 1, background: "rgba(184,150,46,0.12)", border: "1px solid rgba(184,150,46,0.2)", borderRadius: 10, padding: "10px", textAlign: "center" }}>
                    <div style={{ fontFamily: serif, fontSize: 20, fontWeight: 800, color: G }}>48</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>Photos</div>
                  </div>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px", textAlign: "center" }}>
                    <div style={{ fontFamily: serif, fontSize: 20, fontWeight: 800, color: "#fff" }}>127</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>Tributes</div>
                  </div>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px", textAlign: "center" }}>
                    <QrCode style={{ width: 20, height: 20, color: G, margin: "0 auto 2px" }} />
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>QR Code</div>
                  </div>
                </div>
              </div>
            </div>

            {/* floating badge */}
            <div style={{
              position: "absolute", bottom: -16, left: -20,
              background: "#fff",
              borderRadius: 14, padding: "12px 16px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
              display: "flex", alignItems: "center", gap: 10,
            }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#b8962e,#d4af5a)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Heart style={{ width: 18, height: 18, color: "#fff", fill: "#fff" }} />
              </div>
              <div>
                <p style={{ fontSize: 12, fontWeight: 700, color: N, margin: 0 }}>10,000+ Memorials</p>
                <p style={{ fontSize: 11, color: "#6b6560", margin: 0 }}>Created this year</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3 STEPS ── */}
      <section id="how-it-works" style={{ background: "#fff", padding: "96px 40px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 60 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: G, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>Simple process</p>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(26px, 3.5vw, 40px)", fontWeight: 800, color: N, marginBottom: 14 }}>
              Preserve Memories in 3 Simple Steps
            </h2>
            <p style={{ fontSize: 15, color: "#6b6560", maxWidth: 460, margin: "0 auto", lineHeight: 1.7 }}>
              Getting started takes just a few minutes. No technical knowledge needed.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
            {steps.map((s, i) => (
              <div key={s.num} style={{
                background: "#fafafa",
                border: "1px solid #e8e0d6",
                borderRadius: 20, padding: "36px 32px",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: 24, right: 24,
                  fontFamily: serif, fontSize: 48, fontWeight: 900,
                  color: i === 0 ? "rgba(184,150,46,0.12)" : "rgba(0,0,0,0.05)",
                  lineHeight: 1,
                }}>
                  {s.num}
                </div>
                <div style={{
                  width: 58, height: 58, borderRadius: 16,
                  background: "linear-gradient(135deg, #fdf3dc, #fae7b5)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 22,
                }}>
                  {s.icon}
                </div>
                <h3 style={{ fontFamily: serif, fontSize: 21, fontWeight: 700, color: N, marginBottom: 12 }}>{s.title}</h3>
                <p style={{ fontSize: 14, color: "#6b6560", lineHeight: 1.75 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TELL YOUR STORY ── */}
      <section id="features" style={{ background: "#f5f0eb", padding: "96px 40px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 80, alignItems: "center" }}>

          {/* Left image panel */}
          <div style={{ position: "relative" }}>
            <div style={{
              borderRadius: 20, overflow: "hidden",
              background: "linear-gradient(145deg, #111, #1e1e1e)",
              padding: "40px",
              border: "1px solid rgba(255,255,255,0.06)",
              boxShadow: "0 24px 60px rgba(0,0,0,0.2)",
            }}>
              <div style={{ textAlign: "center", marginBottom: 28 }}>
                <div style={{ width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#b8962e,#d4af5a)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", boxShadow: "0 6px 20px rgba(184,150,46,0.3)" }}>
                  <Heart style={{ width: 32, height: 32, color: "#fff", fill: "#fff" }} />
                </div>
                <p style={{ fontFamily: serif, fontSize: 18, fontWeight: 700, color: "#fff" }}>James Arthur</p>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>1955 – 2023</p>
              </div>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", lineHeight: 1.8, textAlign: "center", fontStyle: "italic" }}>
                "A loving father, grandfather, and friend to everyone he met."
              </p>
              <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, textAlign: "center" }}>
                {[["Photos","32"],["Tributes","89"],["Years","68"]].map(([l,v]) => (
                  <div key={l} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: "10px 6px" }}>
                    <div style={{ fontFamily: serif, fontSize: 18, fontWeight: 800, color: G }}>{v}</div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* decorative dot */}
            <div style={{ position: "absolute", top: -12, left: -12, width: 28, height: 28, borderRadius: "50%", background: G }} />
            <div style={{ position: "absolute", bottom: -8, right: -8, width: 18, height: 18, borderRadius: "50%", background: G, opacity: 0.4 }} />
          </div>

          {/* Right text */}
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: G, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Tell Your Story</p>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(26px, 3.5vw, 40px)", fontWeight: 800, color: N, marginBottom: 20, lineHeight: 1.2 }}>
              A keepsake every family deserves
            </h2>
            <p style={{ fontSize: 15, color: "#6b6560", lineHeight: 1.8, marginBottom: 32 }}>
              Every person has a story worth telling. Our platform gives you the tools to capture it beautifully — their photos, their words, their legacy — in one place that lasts forever.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 36px", display: "flex", flexDirection: "column", gap: 14 }}>
              {features.map(f => (
                <li key={f} style={{ display: "flex", alignItems: "flex-start", gap: 12, fontSize: 14, color: "#3a3530" }}>
                  <div style={{ width: 22, height: 22, borderRadius: "50%", background: "linear-gradient(135deg,#b8962e,#d4af5a)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                    <Check style={{ width: 12, height: 12, color: "#fff" }} />
                  </div>
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/signup" style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "13px 28px", background: G, color: "#111",
              borderRadius: 10, fontSize: 15, fontWeight: 700,
              textDecoration: "none",
            }}>
              Start for Free <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── JOIN US TODAY ── */}
      <section style={{ background: N, padding: "100px 40px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 80, alignItems: "center" }}>

          {/* Left text */}
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: G, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Get started today</p>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(28px, 3.5vw, 44px)", fontWeight: 800, color: "#fff", lineHeight: 1.18, marginBottom: 20 }}>
              Join us today, and begin<br />
              <span style={{ color: G, fontStyle: "italic" }}>celebrating their life.</span>
            </h2>
            <p style={{ fontSize: 15, color: "rgba(255,255,255,0.5)", lineHeight: 1.8, marginBottom: 36 }}>
              Thousands of families have already created beautiful memorials. It takes less than 5 minutes to get started — and it is completely free.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 40 }}>
              {["Free forever — no hidden costs","QR code included with every memorial","Share with family around the world"].map(t => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: G, flexShrink: 0 }} />
                  {t}
                </div>
              ))}
            </div>
            <Link to="/signup" style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "14px 32px", background: G, color: "#111",
              borderRadius: 10, fontSize: 15, fontWeight: 700,
              textDecoration: "none",
            }}>
              Create a Memorial <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>

          {/* Right — phone mockup style card */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <div style={{
              width: 280, background: "#1a1a1a",
              borderRadius: 36, padding: "20px 16px",
              border: "1px solid rgba(255,255,255,0.08)",
              boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
              position: "relative",
            }}>
              {/* phone notch */}
              <div style={{ width: 80, height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 10, margin: "0 auto 20px" }} />

              <div style={{ background: "#111", borderRadius: 20, overflow: "hidden" }}>
                <div style={{ height: 100, background: "linear-gradient(135deg,#1a1a1a,#2a2a2a)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,#b8962e,#d4af5a)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px" }}>
                      <Heart style={{ width: 22, height: 22, color: "#fff", fill: "#fff" }} />
                    </div>
                    <p style={{ fontFamily: serif, fontSize: 13, color: "#fff", fontWeight: 700, margin: 0 }}>Margaret J.</p>
                    <p style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", margin: 0 }}>1938 – 2025</p>
                  </div>
                </div>
                <div style={{ padding: "14px" }}>
                  <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.6, marginBottom: 12 }}>"Forever in our hearts…"</p>
                  <div style={{ display: "flex", gap: 6 }}>
                    <div style={{ flex: 1, background: "rgba(184,150,46,0.1)", borderRadius: 8, padding: "8px 4px", textAlign: "center" }}>
                      <div style={{ fontFamily: serif, fontSize: 14, fontWeight: 800, color: G }}>24</div>
                      <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>Photos</div>
                    </div>
                    <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "8px 4px", textAlign: "center" }}>
                      <div style={{ fontFamily: serif, fontSize: 14, fontWeight: 800, color: "#fff" }}>63</div>
                      <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)" }}>Tributes</div>
                    </div>
                    <div style={{ flex: 1, background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "8px 4px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <QrCode style={{ width: 14, height: 14, color: G }} />
                      <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>QR</div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 14, padding: "12px", background: "rgba(184,150,46,0.1)", borderRadius: 14, border: "1px solid rgba(184,150,46,0.2)", textAlign: "center" }}>
                <p style={{ fontFamily: serif, fontSize: 13, color: G, fontWeight: 700, margin: 0 }}>QR Memorial Plaque</p>
                <p style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", margin: "4px 0 0" }}>Scan to view the memorial</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" style={{ background: "#f5f0eb", padding: "96px 40px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: G, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>Reviews</p>
            <h2 style={{ fontFamily: serif, fontSize: "clamp(26px, 3.5vw, 40px)", fontWeight: 800, color: N }}>
              Words from the keepers
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {testimonials.map(t => (
              <div key={t.name} style={{
                background: "#fff", borderRadius: 18, padding: "28px 26px",
                boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
                border: "1px solid #e8e0d6",
              }}>
                <StarRow count={t.stars} />
                <p style={{
                  fontFamily: serif, fontSize: 15, color: "#3a3530",
                  lineHeight: 1.8, fontStyle: "italic",
                  margin: "16px 0 20px",
                }}>"{t.text}"</p>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: N, margin: 0 }}>{t.name}</p>
                  <p style={{ fontSize: 12, color: "#6b6560", margin: "3px 0 0" }}>{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section style={{
        background: N, padding: "100px 40px", textAlign: "center",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "radial-gradient(ellipse 60% 80% at 50% 100%, rgba(184,150,46,0.1) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div style={{ maxWidth: 620, margin: "0 auto", position: "relative" }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(184,150,46,0.15)", border: "1px solid rgba(184,150,46,0.3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 28px" }}>
            <Heart style={{ width: 26, height: 26, color: G, fill: G }} />
          </div>
          <h2 style={{
            fontFamily: serif,
            fontSize: "clamp(30px, 4vw, 52px)",
            fontWeight: 800, color: "#fff",
            lineHeight: 1.15, marginBottom: 18,
            fontStyle: "italic",
          }}>
            Some memories deserve forever
          </h2>
          <p style={{ fontSize: 16, color: "rgba(255,255,255,0.45)", lineHeight: 1.75, marginBottom: 42 }}>
            Create a free memorial page in minutes and keep their story alive forever.
          </p>
          <Link to="/signup" style={{
            display: "inline-flex", alignItems: "center", gap: 10,
            padding: "15px 40px", background: G, color: "#111",
            borderRadius: 10, fontSize: 15, fontWeight: 700,
            textDecoration: "none",
          }}>
            Create a Memorial — Free <ArrowRight style={{ width: 16, height: 16 }} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ background: "#0a0a0a", padding: "48px 40px 32px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40, marginBottom: 48 }}>
            {/* Brand */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: G, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Heart style={{ width: 16, height: 16, color: "#fff", fill: "#fff" }} />
                </div>
                <span style={{ fontFamily: serif, fontSize: 18, fontWeight: 700, color: "#fff" }}>Memorial<span style={{ color: G }}>.</span></span>
              </div>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", lineHeight: 1.8, maxWidth: 260 }}>
                Helping families preserve and share precious memories with the world.
              </p>
            </div>

            {/* Links */}
            {[
              { heading: "Platform", links: ["How It Works", "Features", "Pricing", "QR Codes"] },
              { heading: "Company",  links: ["About", "Contact", "Blog", "Support"] },
              { heading: "Legal",    links: ["Privacy Policy", "Terms of Service", "Cookie Policy"] },
            ].map(col => (
              <div key={col.heading}>
                <p style={{ fontFamily: serif, fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 16 }}>{col.heading}</p>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                  {col.links.map(l => (
                    <li key={l}>
                      <a href="#" style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", textDecoration: "none" }}
                        onMouseEnter={e => (e.currentTarget.style.color = G)}
                        onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.35)")}
                      >{l}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 24, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.25)" }}>© 2026 Memorial Platform. All rights reserved.</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Heart style={{ width: 12, height: 12, color: G, fill: G }} />
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.25)" }}>Made with love</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
