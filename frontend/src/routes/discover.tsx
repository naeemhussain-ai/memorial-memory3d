import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { searchMemorials, getDiscoverActivity } from "@/lib/memorial-api";
import type { Memorial, ActivityItem } from "@/types/memorial";
import { Search, Heart, Loader2, Camera, Video, BookOpen, Globe, Clock } from "lucide-react";

export const Route = createFileRoute("/discover")({ component: DiscoverPage });

const C = { bg: "#f5f0eb", card: "#fff", border: "#e8e0d6", text: "#1a1a1a", muted: "#6b6560", gold: "#b8962e", shadow: "0 1px 4px rgba(0,0,0,0.08)" };
const serif = "'Playfair Display', Georgia, serif";

type Tab = "memorials" | "activity";

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function ActivityRow({ item, isLast }: { item: ActivityItem; isLast: boolean }) {
  const isStory = item.activity_type === "story";
  const isPhoto = item.activity_type === "photo";
  const isVideo = item.activity_type === "video";

  const typeLabel = isStory ? "shared a tribute" : isPhoto ? "added a photo" : "added a video";
  const typeColor = isStory ? "#7c3aed" : isPhoto ? "#0369a1" : "#be185d";

  // Deep link: stories go to stories tab + anchor; media goes to respective tab
  const tabParam = isStory ? "stories" : isPhoto ? "photos" : "videos";
  const hash = isStory ? `#story-${item.id}` : "";
  const href = `/memorial/${item.memorial_slug}?tab=${tabParam}${hash}`;

  const IconComp = isPhoto ? Camera : isVideo ? Video : BookOpen;

  return (
    <a
      href={href}
      style={{ textDecoration: "none", display: "block", borderBottom: isLast ? "none" : `1px solid ${C.border}` }}
      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = C.bg; }}
      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = ""; }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px" }}>

        {/* Memorial avatar */}
        <div style={{
          width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
          background: "#fdf3dc", border: `2px solid ${C.border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          overflow: "hidden",
        }}>
          {item.memorial_photo
            ? <img src={item.memorial_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <span style={{ fontFamily: serif, fontSize: 15, fontWeight: 700, color: C.gold }}>{item.memorial_name.charAt(0)}</span>
          }
        </div>

        {/* Text content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* First line: memorial name + action + time */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>
              {item.memorial_name}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: typeColor, display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }}>
              <IconComp style={{ width: 12, height: 12 }} /> {typeLabel}
            </span>
            <span style={{ fontSize: 11, color: C.muted, marginLeft: "auto", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }}>
              <Clock style={{ width: 10, height: 10 }} /> {timeAgo(item.activity_date)}
            </span>
          </div>

          {/* Author line for stories */}
          {isStory && item.author_name && (
            <p style={{ fontSize: 12, color: C.muted, margin: "0 0 3px", fontWeight: 500 }}>
              by {item.author_name}{item.relationship ? ` · ${item.relationship}` : ""}
            </p>
          )}

          {/* Content preview */}
          {isStory && item.content && (
            <p style={{
              fontSize: 13, color: "#3a3530", margin: 0, lineHeight: 1.5, fontStyle: "italic",
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
            }}>
              "{item.content}"
            </p>
          )}

          {isVideo && item.media_url && (
            <p style={{ fontSize: 12, color: C.muted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {item.content || item.media_url}
            </p>
          )}

          {isPhoto && item.content && (
            <p style={{ fontSize: 12, color: C.muted, margin: 0, fontStyle: "italic" }}>"{item.content}"</p>
          )}
        </div>

        {/* Photo thumbnail */}
        {isPhoto && item.media_url && (
          <img
            src={item.media_url} alt=""
            style={{ width: 58, height: 58, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: `1px solid ${C.border}` }}
          />
        )}

        {/* Video indicator */}
        {isVideo && (
          <div style={{ width: 58, height: 58, borderRadius: 8, background: "#1a1a1a", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${C.border}` }}>
            <Video style={{ width: 20, height: 20, color: C.gold }} />
          </div>
        )}
      </div>
    </a>
  );
}

export default function DiscoverPage() {
  const [tab, setTab] = useState<Tab>("memorials");
  const [query, setQuery] = useState("");
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [activityError, setActivityError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const debounce = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    searchMemorials().then(m => { setMemorials(m); setLoading(false); });
    getDiscoverActivity()
      .then(a => { setActivity(a); setActivityLoading(false); })
      .catch(e => { setActivityError(e instanceof Error ? e.message : "Failed to load"); setActivityLoading(false); });
  }, []);

  const handleSearch = (q: string) => {
    setQuery(q);
    clearTimeout(debounce.current);
    setLoading(true);
    debounce.current = setTimeout(async () => {
      const results = await searchMemorials(q || undefined);
      setMemorials(results);
      setLoading(false);
    }, 400);
  };

  const fmtYear = (d: string | null) => d ? new Date(d).getFullYear() : null;

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "9px 22px", borderRadius: 8, fontSize: 14, fontWeight: 600,
    border: "none", cursor: "pointer",
    background: active ? C.gold : "transparent",
    color: active ? "#fff" : C.muted,
    transition: "background 0.15s, color 0.15s",
  });

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingTop: 68 }}>
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 24px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: serif, fontSize: 36, fontWeight: 800, color: C.text, margin: "0 0 10px" }}>Discover</h1>
          <p style={{ fontSize: 16, color: C.muted }}>Browse public memorials and recent activity.</p>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 32, background: C.card, borderRadius: 12, padding: 6, border: `1px solid ${C.border}`, width: "fit-content", margin: "0 auto 32px" }}>
          <button style={tabStyle(tab === "memorials")} onClick={() => setTab("memorials")}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Globe style={{ width: 14, height: 14 }} /> Memorials
            </span>
          </button>
          <button style={tabStyle(tab === "activity")} onClick={() => setTab("activity")}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Clock style={{ width: 14, height: 14 }} /> Recent Activity
            </span>
          </button>
        </div>

        {/* Memorials tab */}
        {tab === "memorials" && (
          <>
            <div style={{ position: "relative", maxWidth: 500, margin: "0 auto 36px" }}>
              <Search style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, color: C.muted }} />
              <input
                value={query}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Search by name..."
                style={{ width: "100%", padding: "12px 14px 12px 44px", borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 15, background: C.card, outline: "none", boxSizing: "border-box" as const }}
              />
            </div>

            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
                <Loader2 className="animate-spin" style={{ width: 32, height: 32, color: C.gold }} />
              </div>
            ) : memorials.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 24px", background: C.card, borderRadius: 16, border: `1px solid ${C.border}` }}>
                <Heart style={{ width: 44, height: 44, color: C.gold, opacity: 0.3, margin: "0 auto 16px" }} />
                <p style={{ fontSize: 16, color: C.muted }}>{query ? "No memorials found for your search." : "No public memorials yet."}</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
                {memorials.map(m => {
                  const by = fmtYear(m.birth_date), dy = fmtYear(m.death_date);
                  return (
                    <Link key={m.id} to="/memorial/$slug" params={{ slug: m.slug }} style={{ textDecoration: "none", display: "block" }}>
                      <div
                        style={{ background: C.card, borderRadius: 16, overflow: "hidden", boxShadow: C.shadow, border: `1px solid ${C.border}`, transition: "transform 0.15s", cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
                        onMouseLeave={e => (e.currentTarget.style.transform = "")}
                      >
                        <div style={{ height: 120, background: "linear-gradient(135deg,#111,#1c1c1c)", position: "relative", overflow: "hidden" }}>
                          {m.cover_photo
                            ? <img src={m.cover_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Heart style={{ width: 30, height: 30, color: "rgba(184,150,46,0.3)", fill: "rgba(184,150,46,0.3)" }} />
                              </div>
                          }
                        </div>
                        <div style={{ padding: "14px 16px 16px", marginTop: -20, position: "relative" }}>
                          <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#fdf3dc", border: "3px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, color: C.gold, overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
                            {m.profile_photo
                              ? <img src={m.profile_photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              : m.name.charAt(0)
                            }
                          </div>
                          <h3 style={{ fontFamily: serif, fontSize: 17, fontWeight: 700, color: C.text, margin: "10px 0 3px" }}>{m.name}</h3>
                          {(by || dy) && <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{by && dy ? `${by} – ${dy}` : by || dy}</p>}
                          {m.bio && <p style={{ fontSize: 13, color: C.muted, marginTop: 6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{m.bio}</p>}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Recent Activity tab */}
        {tab === "activity" && (
          <>
            {activityLoading ? (
              <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
                <Loader2 className="animate-spin" style={{ width: 32, height: 32, color: C.gold }} />
              </div>
            ) : activityError ? (
              <div style={{ textAlign: "center", padding: "40px 24px", background: "#fff5f5", borderRadius: 16, border: "1px solid #feb2b2" }}>
                <p style={{ fontSize: 14, color: "#c53030", fontWeight: 600 }}>Error loading activity</p>
                <p style={{ fontSize: 13, color: "#c53030", marginTop: 6 }}>{activityError}</p>
              </div>
            ) : activity.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 24px", background: C.card, borderRadius: 16, border: `1px solid ${C.border}` }}>
                <Clock style={{ width: 44, height: 44, color: C.gold, opacity: 0.3, margin: "0 auto 16px" }} />
                <p style={{ fontSize: 16, color: C.muted }}>No recent activity on public memorials yet.</p>
              </div>
            ) : (
              <div style={{ maxWidth: 680, margin: "0 auto", background: C.card, borderRadius: 16, border: `1px solid ${C.border}`, boxShadow: C.shadow, overflow: "hidden" }}>
                {activity.map((item, idx) => (
                  <ActivityRow key={`${item.activity_type}-${item.id}`} item={item} isLast={idx === activity.length - 1} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
