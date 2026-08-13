import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  getMemorialBySlug, getMemorialMedia, getStories, getMemorialDates,
  uploadPhoto, addVideoLink, submitStory, uploadMemorialPhoto,
  likeStory, approveStory, deleteStory, deleteMedia,
  addComment, getComments, logMemorialView, getFollowStatus, toggleFollow,
  shareStoryToDiscover, submitQROrder,
} from "@/lib/memorial-api";
import { apiUpload } from "@/lib/api-client";
import type { Memorial, MemorialMedia, MemorialStory, MemorialDate, StoryComment, FollowStatus } from "@/types/memorial";
import {
  Loader2, Share2, Pencil, Lock, Heart, Camera, Video, BookOpen,
  Calendar, ThumbsUp, MoreHorizontal, Send, Image, Smile, ChevronDown,
  X, Cake, Clock, MessageCircle, Users, Eye, Link2, Globe, QrCode, CheckCircle
} from "lucide-react";

export const Route = createFileRoute("/memorial/$slug")({
  validateSearch: (s: Record<string, unknown>) => ({
    token: typeof s.token === "string" ? s.token : undefined,
    tab: typeof s.tab === "string" ? s.tab as Tab : undefined,
  }),
  component: MemorialPage,
});

type Tab = "timeline" | "photos" | "videos" | "stories" | "dates" | "about";
type Lightbox = { url: string; caption?: string | null } | null;
type Toast = { id: number; message: string; type: "success" | "error" };
let _toastId = 0;

const C = {
  bg: "#f5f0eb", card: "#fff", border: "#e8e0d6", text: "#1a1a1a",
  muted: "#6b6560", gold: "#b8962e", goldBg: "#fdf3dc",
  hover: "#f5f0eb", shadow: "0 1px 4px rgba(0,0,0,0.08)"
};

/* ─── Toast ─────────────────────────────────────────────── */
function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: number) => void }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 2000, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: t.type === "success" ? "#1a3a2a" : "#3a1a1a", color: "#fff", padding: "12px 18px", borderRadius: 10, fontSize: 14, fontWeight: 500, boxShadow: "0 4px 16px rgba(0,0,0,0.3)", display: "flex", alignItems: "center", gap: 10, minWidth: 220 }}>
          <span style={{ flex: 1 }}>{t.message}</span>
          <button onClick={() => onRemove(t.id)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
        </div>
      ))}
    </div>
  );
}

/* ─── Card ───────────────────────────────────────────────── */
function Card({ children, style, id }: { children: React.ReactNode; style?: React.CSSProperties; id?: string }) {
  return <div id={id} style={{ background: C.card, borderRadius: 10, boxShadow: C.shadow, border: `1px solid ${C.border}`, ...style }}>{children}</div>;
}

/* ─── SideRow ────────────────────────────────────────────── */
function SideRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      {icon}
      <div>
        <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted, margin: 0 }}>{label}</p>
        <p style={{ fontSize: 14, color: C.text, margin: 0, fontWeight: 500 }}>{value}</p>
      </div>
    </div>
  );
}

/* ─── PhotoOverlay ───────────────────────────────────────── */
function PhotoOverlay({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div onClick={e => { e.stopPropagation(); onClick(); }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer" }}>
      <Camera style={{ width: 22, height: 22, color: "#fff" }} />
      <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{label}</span>
    </div>
  );
}

/* ─── ImageEditorModal (cover/profile) with drag positioning ─ */
function ImageEditorModal({ label, onClose, onSave }: { label: string; onClose: () => void; onSave: (file: File) => void }) {
  const isProfile = label.toLowerCase().includes("profile");
  const FW = isProfile ? 280 : 460;
  const FH = isProfile ? 280 : 180;

  const [file, setFile]     = useState<File | null>(null);
  const [imgEl, setImgEl]   = useState<HTMLImageElement | null>(null);
  const [rotation, setRot]  = useState(0);
  const [flipH, setFlipH]   = useState(false);
  const [zoom, setZoom]     = useState(1);
  const [pos, setPos]       = useState({ x: 0, y: 0 });
  const [busy, setBusy]     = useState(false);
  const fileRef   = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag      = useRef({ on: false, mx: 0, my: 0, px: 0, py: 0 });

  const swap  = rotation === 90 || rotation === 270;
  const effW  = imgEl ? (swap ? imgEl.naturalHeight : imgEl.naturalWidth)  : 0;
  const effH  = imgEl ? (swap ? imgEl.naturalWidth  : imgEl.naturalHeight) : 0;
  const minZ  = effW && effH ? Math.max(FW / effW, FH / effH) : 1;

  const clamp = (p: { x: number; y: number }, z: number, ew = effW, eh = effH) => ({
    x: Math.min(0, Math.max(FW - ew * z, p.x)),
    y: Math.min(0, Math.max(FH - eh * z, p.y)),
  });

  // Redraw canvas after every render
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !imgEl) return;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, FW, FH);
    ctx.save();
    ctx.translate(pos.x + (effW * zoom) / 2, pos.y + (effH * zoom) / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    if (flipH) ctx.scale(-1, 1);
    ctx.drawImage(imgEl, -(imgEl.naturalWidth * zoom) / 2, -(imgEl.naturalHeight * zoom) / 2,
      imgEl.naturalWidth * zoom, imgEl.naturalHeight * zoom);
    ctx.restore();
  });

  const loadFile = (f: File) => {
    setFile(f); setRot(0); setFlipH(false);
    const reader = new FileReader();
    reader.onload = e => {
      const img = new window.Image();
      img.onload = () => {
        setImgEl(img);
        const ew = img.naturalWidth, eh = img.naturalHeight;
        const z  = Math.max(FW / ew, FH / eh);
        setZoom(z);
        setPos({ x: (FW - ew * z) / 2, y: (FH - eh * z) / 2 });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(f);
  };

  const doRotate = (deg: number) => {
    const nr   = (rotation + deg + 360) % 360;
    const s    = nr === 90 || nr === 270;
    const ew   = s ? (imgEl?.naturalHeight ?? 0) : (imgEl?.naturalWidth ?? 0);
    const eh   = s ? (imgEl?.naturalWidth  ?? 0) : (imgEl?.naturalHeight ?? 0);
    const z    = Math.max(FW / ew, FH / eh);
    setRot(nr); setZoom(z);
    setPos({ x: (FW - ew * z) / 2, y: (FH - eh * z) / 2 });
  };

  const onZoom = (z: number) => { setZoom(z); setPos(p => clamp(p, z)); };

  // Mouse drag
  const mDown = (e: React.MouseEvent) => { drag.current = { on: true, mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y }; };
  const mMove = (e: React.MouseEvent) => {
    if (!drag.current.on) return;
    const { mx, my, px, py } = drag.current;
    setPos(clamp({ x: px + e.clientX - mx, y: py + e.clientY - my }, zoom));
  };
  const mUp = () => { drag.current.on = false; };

  // Touch drag
  const tDown = (e: React.TouchEvent) => { const t = e.touches[0]; drag.current = { on: true, mx: t.clientX, my: t.clientY, px: pos.x, py: pos.y }; };
  const tMove = (e: React.TouchEvent) => {
    if (!drag.current.on) return;
    const t = e.touches[0];
    const { mx, my, px, py } = drag.current;
    setPos(clamp({ x: px + t.clientX - mx, y: py + t.clientY - my }, zoom));
  };

  const handleSave = async () => {
    if (!file || !imgEl) return;
    setBusy(true);
    // Step 1: apply rotation + flip
    const s = rotation === 90 || rotation === 270;
    const tc = document.createElement("canvas");
    tc.width  = s ? imgEl.naturalHeight : imgEl.naturalWidth;
    tc.height = s ? imgEl.naturalWidth  : imgEl.naturalHeight;
    const tCtx = tc.getContext("2d")!;
    tCtx.translate(tc.width / 2, tc.height / 2);
    tCtx.rotate((rotation * Math.PI) / 180);
    if (flipH) tCtx.scale(-1, 1);
    tCtx.drawImage(imgEl, -imgEl.naturalWidth / 2, -imgEl.naturalHeight / 2);
    // Step 2: crop at selected position
    const fc = document.createElement("canvas");
    fc.width = FW; fc.height = FH;
    fc.getContext("2d")!.drawImage(tc, (-pos.x) / zoom, (-pos.y) / zoom, FW / zoom, FH / zoom, 0, 0, FW, FH);
    const blob = await new Promise<Blob>(res => fc.toBlob(b => res(b!), "image/jpeg", 0.92));
    onSave(new File([blob], file.name, { type: "image/jpeg" }));
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: isProfile ? 360 : 540, width: "92%", position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: C.bg, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", fontSize: 18, color: C.muted }}>×</button>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 4 }}>{label}</h3>

        {!imgEl ? (
          <div onClick={() => fileRef.current?.click()} style={{ border: `2px dashed ${C.border}`, borderRadius: 12, padding: 48, textAlign: "center", cursor: "pointer", background: C.bg, marginTop: 16 }}>
            <Camera style={{ width: 32, height: 32, color: C.muted, margin: "0 auto 8px", display: "block" }} />
            <p style={{ fontSize: 14, color: C.muted, margin: 0 }}>Click to select image</p>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files?.[0] && loadFile(e.target.files[0])} />
          </div>
        ) : (
          <>
            <p style={{ fontSize: 12, color: C.muted, textAlign: "center", margin: "8px 0 10px" }}>
              Drag to reposition · Slider to zoom
            </p>

            {/* Canvas preview */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <canvas
                ref={canvasRef} width={FW} height={FH}
                style={{ borderRadius: isProfile ? "50%" : 8, cursor: "grab", display: "block", boxShadow: "0 2px 12px rgba(0,0,0,0.25)", maxWidth: "100%", border: `2px solid ${C.border}` }}
                onMouseDown={mDown} onMouseMove={mMove} onMouseUp={mUp} onMouseLeave={mUp}
                onTouchStart={tDown} onTouchMove={tMove} onTouchEnd={() => { drag.current.on = false; }}
              />
            </div>

            {/* Zoom slider */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "0 4px" }}>
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 700, userSelect: "none" }}>–</span>
              <input type="range" min={minZ} max={Math.max(minZ * 3, 3)} step={0.005} value={zoom}
                onChange={e => onZoom(parseFloat(e.target.value))}
                style={{ flex: 1, accentColor: C.gold, cursor: "pointer" }} />
              <span style={{ fontSize: 14, color: C.muted, fontWeight: 700, userSelect: "none" }}>+</span>
            </div>

            {/* Controls */}
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 14 }}>
              <button onClick={() => doRotate(-90)} style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>↺ Left</button>
              <button onClick={() => doRotate(90)}  style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>↻ Right</button>
              <button onClick={() => setFlipH(v => !v)} style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: flipH ? C.goldBg : C.bg, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>⇄ Flip</button>
              <button onClick={() => { setFile(null); setImgEl(null); setRot(0); setFlipH(false); }}
                style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", color: C.muted }}>Change</button>
            </div>

            <button onClick={handleSave} disabled={busy}
              style={{ width: "100%", padding: "11px", background: C.gold, color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {busy ? <><Loader2 style={{ width: 16, height: 16 }} className="animate-spin" /> Saving...</> : "Save Photo"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── PhotoUploadModal (gallery) ─────────────────────────── */
function PhotoUploadModal({ memorialId, onClose, onUploaded }: { memorialId: string; onClose: () => void; onUploaded: (item: MemorialMedia) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [rotation, setRotation] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    setFile(f);
    const r = new FileReader();
    r.onload = e => setPreview(e.target?.result as string);
    r.readAsDataURL(f);
  };

  const rotate = (deg: number) => setRotation(r => (r + deg + 360) % 360);

  const handleUpload = async () => {
    if (!file || !preview) return;
    setBusy(true);
    try {
      let uploadFile = file;
      if (rotation !== 0) {
        const img = new window.Image();
        await new Promise<void>(res => { img.onload = () => res(); img.src = preview; });
        const canvas = document.createElement("canvas");
        const swap = rotation === 90 || rotation === 270;
        canvas.width  = swap ? img.height : img.width;
        canvas.height = swap ? img.width  : img.height;
        const ctx = canvas.getContext("2d")!;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        const blob = await new Promise<Blob>(res => canvas.toBlob(b => res(b!), "image/jpeg", 0.92));
        uploadFile = new File([blob], file.name, { type: "image/jpeg" });
      }
      const item = await uploadPhoto(memorialId, uploadFile, caption || undefined);
      onUploaded(item);
      onClose();
    } catch {
      setBusy(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1050, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: 24, maxWidth: 480, width: "90%", position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: C.bg, border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", fontSize: 18, color: C.muted }}>×</button>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 16 }}>Add Photo</h3>
        {!preview ? (
          <div onClick={() => fileRef.current?.click()} style={{ border: `2px dashed ${C.border}`, borderRadius: 12, padding: 48, textAlign: "center", cursor: "pointer", background: C.bg }}>
            <Image style={{ width: 32, height: 32, color: C.muted, margin: "0 auto 8px", display: "block" }} />
            <p style={{ fontSize: 14, color: C.muted, margin: 0 }}>Click to select a photo</p>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </div>
        ) : (
          <>
            <div style={{ background: "#000", borderRadius: 10, overflow: "hidden", height: 220, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
              <img src={preview} alt="" style={{ maxHeight: "100%", maxWidth: "100%", objectFit: "contain", transform: `rotate(${rotation}deg)`, transition: "transform 0.2s" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 14 }}>
              <button onClick={() => rotate(-90)} style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>↺ Rotate Left</button>
              <button onClick={() => rotate(90)}  style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>↻ Rotate Right</button>
              <button onClick={() => { setPreview(null); setFile(null); setRotation(0); }} style={{ padding: "6px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, fontSize: 13, cursor: "pointer", color: C.muted }}>Change</button>
            </div>
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a caption or thought... (optional)" style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, outline: "none", marginBottom: 14, boxSizing: "border-box" as const }} />
            <button onClick={handleUpload} disabled={busy} style={{ width: "100%", padding: "11px", background: C.gold, color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {busy ? <><Loader2 style={{ width: 16, height: 16 }} className="animate-spin" /> Uploading...</> : "Upload Photo"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── StoryCard ──────────────────────────────────────────── */
function StoryCard({ story, name, isOwner, isPrivate, memorialSlug, onDelete, onApprove, currentUserId, currentUserName, onLightbox, onToast, cardId }: {
  story: MemorialStory; name: string; isOwner: boolean; isPrivate: boolean; memorialSlug: string;
  onDelete: (id: string) => void;
  onApprove: (id: string, approve: boolean) => void;
  currentUserId?: string;
  currentUserName?: string;
  onLightbox?: (url: string) => void;
  onToast?: (msg: string, type?: "success" | "error") => void;
  cardId?: string;
}) {
  const isApproved = !!Number(story.is_approved);
  const [liked, setLiked] = useState(!!Number(story.liked_by_me));
  const [likeCount, setLikeCount] = useState(Number(story.like_count ?? 0));
  const [likeBusy, setLikeBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const shareRef = useRef<HTMLDivElement>(null);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentCount, setCommentCount] = useState(Number(story.comment_count ?? 0));
  const [commentName, setCommentName] = useState(currentUserName ?? "");
  const [commentText, setCommentText] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState("");

  const handleLike = async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(v => !v);
    setLikeCount(v => v + (liked ? -1 : 1));
    try {
      const res = await likeStory(story.id);
      setLiked(res.liked);
      setLikeCount(res.like_count);
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setLikeBusy(false);
    }
  };

  // close share dropdown on outside click
  useEffect(() => {
    if (!shareOpen) return;
    const handler = (e: MouseEvent) => {
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) setShareOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [shareOpen]);

  const handleShareToDiscover = async () => {
    setShareOpen(false);
    if (isPrivate) {
      onToast?.("Memorial must be Public to share to Discover (Profile → My Memorials)", "error");
      return;
    }
    try {
      await shareStoryToDiscover(story.id, true);
      setShared(true);
      onToast?.("Post is now visible on Discover!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to share";
      onToast?.(msg, "error");
    }
  };

  const handleCopyLink = () => {
    setShareOpen(false);
    const url = `${window.location.origin}/memorial/${memorialSlug}`;
    navigator.clipboard.writeText(url).then(
      () => onToast?.("Link copied!"),
      () => onToast?.("Could not copy link", "error"),
    );
  };

  const loadComments = async () => {
    if (commentsLoaded) return;
    const c = await getComments(story.id);
    setComments(c);
    setCommentCount(c.length);
    setCommentsLoaded(true);
  };

  const handleCommentToggle = () => {
    if (!showComments) loadComments();
    setShowComments(v => !v);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim()) return;
    setCommentBusy(true);
    try {
      const c = await addComment({ story_id: story.id, author_name: commentName.trim(), content: commentText.trim() });
      setComments(prev => [...prev, c]);
      setCommentCount(prev => prev + 1);
      setCommentText("");
      setCommentError("");
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : "Failed to post comment");
    }
    setCommentBusy(false);
  };

  return (
    <Card id={cardId} style={{ padding: 16, opacity: isApproved ? 1 : 0.75 }}>
      {!isApproved && isOwner && (
        <div style={{ background: "#fffbea", border: "1px solid #f6e05e", borderRadius: 6, padding: "6px 10px", marginBottom: 10, fontSize: 12, color: "#744210", fontWeight: 600 }}>
          Pending approval
        </div>
      )}
      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: C.goldBg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: C.gold, flexShrink: 0 }}>
          {story.author_name.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: C.text, margin: 0 }}>
            {story.author_name}
            {story.relationship && <span style={{ fontWeight: 400, color: C.muted }}> · {story.relationship}</span>}
          </p>
          <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>left a tribute for {name}</p>
        </div>
        {isOwner && (
          <div style={{ position: "relative" }}>
            <button onClick={() => setMenuOpen(v => !v)} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 4 }}>
              <MoreHorizontal style={{ width: 16, height: 16 }} />
            </button>
            {menuOpen && (
              <div style={{ position: "absolute", top: "100%", right: 0, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", zIndex: 10, minWidth: 140, overflow: "hidden" }}>
                {!isApproved && (
                  <button onClick={() => { onApprove(story.id, true); setMenuOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 14px", fontSize: 13, fontWeight: 600, color: "#22863a", background: "none", border: "none", cursor: "pointer" }}>
                    Approve
                  </button>
                )}
                {isApproved && (
                  <button onClick={() => { onApprove(story.id, false); setMenuOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 14px", fontSize: 13, fontWeight: 600, color: "#b7791f", background: "none", border: "none", cursor: "pointer" }}>
                    Unapprove
                  </button>
                )}
                <button onClick={() => { onDelete(story.id); setMenuOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 14px", fontSize: 13, fontWeight: 600, color: "#e53e3e", background: "none", border: "none", cursor: "pointer", borderTop: `1px solid ${C.border}` }}>
                  Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p style={{ fontSize: 14, color: C.text, lineHeight: 1.6, margin: "0 0 10px" }}>{story.content}</p>

      {story.photo_url && (
        <img
          src={story.photo_url} alt=""
          onClick={() => onLightbox?.(story.photo_url!)}
          style={{ width: "100%", borderRadius: 8, marginBottom: 10, objectFit: "cover", maxHeight: 480, display: "block", cursor: onLightbox ? "pointer" : "default" }}
        />
      )}

      {(likeCount > 0 || commentCount > 0) && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 2px 8px", fontSize: 13, color: C.muted }}>
          {likeCount > 0 ? (
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 18, height: 18, borderRadius: "50%", background: C.gold, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <ThumbsUp style={{ width: 10, height: 10, color: "#fff" }} />
              </span>
              {likeCount}
            </span>
          ) : <span />}
          {commentCount > 0 && (
            <button onClick={handleCommentToggle} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: C.muted, padding: 0 }}>
              {commentCount} comment{commentCount !== 1 ? "s" : ""}
            </button>
          )}
        </div>
      )}

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8, display: "flex", gap: 4 }}>
        <button onClick={handleLike} disabled={likeBusy} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "6px", borderRadius: 8, background: "none", border: "none", cursor: likeBusy ? "default" : "pointer", fontSize: 14, fontWeight: 600, color: liked ? C.gold : C.muted, opacity: likeBusy ? 0.6 : 1 }}>
          <ThumbsUp style={{ width: 16, height: 16 }} /> {liked ? "Liked" : "Like"}
        </button>
        <button onClick={handleCommentToggle} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "6px", borderRadius: 8, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, color: showComments ? C.gold : C.muted }}>
          <MessageCircle style={{ width: 16, height: 16 }} /> Comment{commentCount > 0 ? ` (${commentCount})` : ""}
        </button>
        <div ref={shareRef} style={{ flex: 1, position: "relative" }}>
          <button
            onClick={() => setShareOpen(v => !v)}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "6px", borderRadius: 8, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, color: shared ? C.gold : C.muted }}
          >
            <Share2 style={{ width: 16, height: 16 }} /> Share
          </button>
          {shareOpen && (
            <div style={{ position: "absolute", bottom: "calc(100% + 6px)", right: 0, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, boxShadow: "0 4px 20px rgba(0,0,0,0.12)", zIndex: 20, minWidth: 200, overflow: "hidden" }}>
              <button
                onClick={handleShareToDiscover}
                disabled={shared}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "11px 16px", fontSize: 13, fontWeight: 600, color: shared ? "#22863a" : C.gold, background: shared ? "#f0fff4" : "none", border: "none", cursor: shared ? "default" : "pointer", textAlign: "left" }}
              >
                <Globe style={{ width: 14, height: 14 }} />
                {shared ? "Shared to Discover ✓" : "Share to Discover"}
              </button>
              <div style={{ height: 1, background: C.border }} />
              <button
                onClick={handleCopyLink}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "11px 16px", fontSize: 13, fontWeight: 600, color: C.text, background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
              >
                <Link2 style={{ width: 14, height: 14 }} /> Copy Link
              </button>
            </div>
          )}
        </div>
      </div>

      {showComments && (
        <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 12 }}>
          {comments.map(c => (
            <div key={c.id} style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: C.goldBg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: C.gold, flexShrink: 0 }}>
                {c.author_name.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, background: C.bg, borderRadius: 8, padding: "8px 10px" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{c.author_name}</span>
                <p style={{ fontSize: 13, color: C.text, margin: "2px 0 0", lineHeight: 1.5 }}>{c.content}</p>
              </div>
            </div>
          ))}
          {comments.length === 0 && commentsLoaded && <p style={{ fontSize: 13, color: C.muted, marginBottom: 10 }}>No comments yet.</p>}
          <form onSubmit={handleCommentSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {!currentUserName && (
              <input value={commentName} onChange={e => setCommentName(e.target.value)} placeholder="Your name" required style={{ padding: "8px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, outline: "none" }} />
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <input value={commentText} onChange={e => { setCommentText(e.target.value); setCommentError(""); }} placeholder="Write a comment..." required style={{ flex: 1, padding: "8px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, outline: "none" }} />
              <button type="submit" disabled={commentBusy || !commentName.trim() || !commentText.trim()} style={{ padding: "8px 14px", background: C.gold, color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                {commentBusy ? "..." : "Post"}
              </button>
            </div>
            {commentError && <p style={{ fontSize: 12, color: "#e53e3e", margin: 0 }}>{commentError}</p>}
          </form>
        </div>
      )}
    </Card>
  );
}

/* ─── QROrderModal ───────────────────────────────────────── */
const QR_PRICE = 24.99;

function QROrderModal({ memorial, onClose }: { memorial: { id: string; name: string; slug: string }; onClose: () => void }) {
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [phone,   setPhone]   = useState("");
  const [address, setAddress] = useState("");
  const [qty,     setQty]     = useState(1);
  const [notes,   setNotes]   = useState("");
  const [photo,   setPhoto]   = useState<File | null>(null);
  const [photoB64, setPhotoB64] = useState("");
  const [busy,    setBusy]    = useState(false);
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const total = `$${(QR_PRICE * qty).toFixed(2)}`;

  const handlePhoto = (f: File) => {
    setPhoto(f);
    // Resize to max 800px before base64 to keep payload small
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new window.Image();
      img.onload = () => {
        const MAX = 800;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width  = img.width  * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoB64(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const orderDetails = [
      `Quantity : ${qty}x QR Code Plaque`,
      `Address  : ${address}`,
      notes ? `Notes    : ${notes}` : null,
    ].filter(Boolean).join("\n");
    try {
      await submitQROrder({
        name, email, phone,
        orderDetails,
        totalPrice: total,
        memorialName: memorial.name,
        memorialSlug: memorial.slug,
        photoBase64: photoB64 || undefined,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed. Please try again.");
    }
    setBusy(false);
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 12px", borderRadius: 8,
    border: `1px solid ${C.border}`, fontSize: 14, outline: "none",
    background: C.bg, boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 12, fontWeight: 700, color: C.muted,
    textTransform: "uppercase", letterSpacing: "0.06em",
    display: "block", marginBottom: 5,
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 18, width: "100%", maxWidth: 500, maxHeight: "90vh", overflowY: "auto", position: "relative", boxShadow: "0 24px 64px rgba(0,0,0,0.3)" }}>

        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, background: "#fff", zIndex: 1, borderRadius: "18px 18px 0 0" }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: C.goldBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <QrCode style={{ width: 20, height: 20, color: C.gold }} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>Order QR Code</h3>
            <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>For {memorial.name}</p>
          </div>
          <button onClick={onClose} style={{ background: C.bg, border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", fontSize: 18, color: C.muted, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        <div style={{ padding: "20px 24px 24px" }}>

          {done ? (
            /* ── Success state ── */
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <CheckCircle style={{ width: 52, height: 52, color: "#22863a", margin: "0 auto 16px", display: "block" }} />
              <h3 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "0 0 8px" }}>Order Received!</h3>
              <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>
                Thank you, <strong>{name}</strong>. Your QR code order for <strong>{memorial.name}</strong> has been submitted.<br />
                We'll contact you at <strong>{email}</strong> to confirm and arrange payment.
              </p>
              <button onClick={onClose} style={{ marginTop: 20, padding: "10px 28px", background: C.gold, color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                Close
              </button>
            </div>
          ) : (
            /* ── Order form ── */
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Memorial URL — auto-filled, read-only */}
              <div>
                <label style={labelStyle}>Memorial URL <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(QR code will link here)</span></label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
                  <QrCode style={{ width: 14, height: 14, color: C.gold, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: C.text, flex: 1, wordBreak: "break-all" }}>
                    {window.location.origin}/memorial/{memorial.slug}
                  </span>
                </div>
              </div>

              {/* Pricing banner */}
              <div style={{ background: C.goldBg, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>${QR_PRICE.toFixed(2)} per QR Code Plaque</span>
                <span style={{ fontSize: 13, color: C.muted }}>Free shipping</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input value={name} onChange={e => setName(e.target.value)} required placeholder="Your full name" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Phone *</label>
                  <input value={phone} onChange={e => setPhone(e.target.value)} required placeholder="+1 (555) 000-0000" style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Email *</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>Shipping Address *</label>
                <textarea value={address} onChange={e => setAddress(e.target.value)} required placeholder="Street, City, State, ZIP, Country" rows={3} style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
              </div>

              <div>
                <label style={labelStyle}>Quantity</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[1, 2, 3, 5, 10].map(n => (
                    <button key={n} type="button" onClick={() => setQty(n)}
                      style={{ flex: 1, padding: "8px 4px", borderRadius: 8, border: `2px solid ${qty === n ? C.gold : C.border}`, background: qty === n ? C.goldBg : "#fff", fontWeight: 700, fontSize: 14, color: qty === n ? C.gold : C.muted, cursor: "pointer" }}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Special Instructions <span style={{ fontWeight: 400, textTransform: "none" }}>(optional)</span></label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any special requests for the plaque design..." rows={2} style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
              </div>

              {/* Photo attachment */}
              <div>
                <label style={labelStyle}>Reference Photo <span style={{ fontWeight: 400, textTransform: "none" }}>(optional)</span></label>
                {!photo ? (
                  <button type="button" onClick={() => fileRef.current?.click()}
                    style={{ width: "100%", padding: "12px", border: `2px dashed ${C.border}`, borderRadius: 10, background: C.bg, fontSize: 13, color: C.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <Image style={{ width: 16, height: 16 }} /> Attach a photo for the plaque
                  </button>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: C.bg, borderRadius: 10, border: `1px solid ${C.border}` }}>
                    <img src={photoB64 || URL.createObjectURL(photo)} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: "cover" }} />
                    <span style={{ flex: 1, fontSize: 13, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{photo.name}</span>
                    <button type="button" onClick={() => { setPhoto(null); setPhotoB64(""); }} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, fontSize: 18, lineHeight: 1 }}>×</button>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files?.[0] && handlePhoto(e.target.files[0])} />
              </div>

              {/* Total + submit */}
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>Order total ({qty}x)</p>
                  <p style={{ fontSize: 22, fontWeight: 800, color: C.text, margin: 0 }}>{total}</p>
                </div>
                <button type="submit" disabled={busy}
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 24px", background: C.gold, color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.7 : 1 }}>
                  {busy ? <><Loader2 style={{ width: 16, height: 16 }} className="animate-spin" /> Placing Order...</> : <><QrCode style={{ width: 16, height: 16 }} /> Place Order</>}
                </button>
              </div>

              {error && (
                <p style={{ fontSize: 13, color: "#e53e3e", fontWeight: 600, margin: 0, padding: "8px 12px", background: "#fff5f5", borderRadius: 8, border: "1px solid #feb2b2" }}>{error}</p>
              )}

              <p style={{ fontSize: 11, color: C.muted, margin: 0, textAlign: "center" }}>
                Payment will be collected after order confirmation. We'll reach out via email.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── MemorialPage ───────────────────────────────────────── */
export default function MemorialPage() {
  const location = useLocation();
  if (location.pathname.endsWith("/edit")) return <Outlet />;
  return <MemorialPageContent />;
}

function MemorialPageContent() {
  const { slug }       = Route.useParams();
  const { token, tab: initialTab } = Route.useSearch();
  const { user, loading: authLoading } = useAuth();

  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [media,    setMedia]    = useState<MemorialMedia[]>([]);
  const [stories,  setStories]  = useState<MemorialStory[]>([]);
  const [dates,    setDates]    = useState<MemorialDate[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab,      setTab]      = useState<Tab>(initialTab ?? "timeline");
  const [copied,   setCopied]   = useState(false);
  const [lightbox, setLightbox] = useState<Lightbox>(null);
  const [hoverCover,    setHoverCover]    = useState(false);
  const [hoverProfile,  setHoverProfile]  = useState(false);
  const [hoverPhoto,    setHoverPhoto]    = useState<string | null>(null);
  const [uploading,     setUploading]     = useState<"cover" | "profile" | null>(null);
  const [showPhotoModal,    setShowPhotoModal]    = useState(false);
  const [showCoverEditor,   setShowCoverEditor]   = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [showQRModal,       setShowQRModal]       = useState(false);

  // Tribute state
  const [tribName,         setTribName]         = useState("");
  const [tribRel,          setTribRel]           = useState("");
  const [tribMsg,          setTribMsg]           = useState("");
  const [tribPhoto,        setTribPhoto]         = useState<File | null>(null);
  const [tribPhotoPreview, setTribPhotoPreview]  = useState<string | null>(null);
  const [tribBusy,         setTribBusy]          = useState(false);

  // Video state
  const [vidUrl,  setVidUrl]  = useState("");
  const [vidCap,  setVidCap]  = useState("");
  const [vidBusy, setVidBusy] = useState(false);

  // Follow / views
  const [followStatus, setFollowStatus] = useState<FollowStatus>({ following: false, followers_count: 0, view_count: 0 });
  const [followBusy,   setFollowBusy]   = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = (message: string, type: "success" | "error" = "success") => {
    const id = ++_toastId;
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  };
  const removeToast = (id: number) => setToasts(p => p.filter(t => t.id !== id));

  useEffect(() => {
    async function load() {
      const m = await getMemorialBySlug(slug);
      if (!m) { setNotFound(true); setLoading(false); return; }
      setMemorial(m);
      const [md, st, dt] = await Promise.all([getMemorialMedia(m.id), getStories(m.id), getMemorialDates(m.id)]);
      setMedia(md); setStories(st); setDates(dt); setLoading(false);
      logMemorialView(m.id).then(r => setFollowStatus(prev => ({ ...prev, view_count: r.view_count })));
      getFollowStatus(m.id).then(setFollowStatus);
      // Scroll to anchor after data loads (for deep links from Discover)
      if (window.location.hash) {
        setTimeout(() => {
          const el = document.querySelector(window.location.hash);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      }
    }
    load();
  }, [slug]);

  const userDisplayName = user ? (user.display_name || user.email.split("@")[0]) : "";

  useEffect(() => {
    if (userDisplayName) setTribName(userDisplayName);
  }, [userDisplayName]);

  const isOwner        = !!(user && memorial && user.id === memorial.owner_id);
  const isPrivate      = !!Number(memorial?.is_private);
  const isPrivateGated = !!(isPrivate && !isOwner && memorial?.share_token !== token);

  const handleShare = async () => {
    let url = `${window.location.origin}/memorial/${memorial!.slug}`;
    if (isPrivate) url += `?token=${memorial!.share_token}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); showToast("Link copied!"); } catch {}
  };

  const handleCoverSave = async (file: File) => {
    setShowCoverEditor(false);
    setUploading("cover");
    try {
      const updated = await uploadMemorialPhoto(memorial!.id, "cover_photo", file);
      setMemorial(updated);
      showToast("Cover photo updated!");
    } catch { showToast("Upload failed", "error"); }
    setUploading(null);
  };

  const handleProfileSave = async (file: File) => {
    setShowProfileEditor(false);
    setUploading("profile");
    try {
      const updated = await uploadMemorialPhoto(memorial!.id, "profile_photo", file);
      setMemorial(updated);
      showToast("Profile photo updated!");
    } catch { showToast("Upload failed", "error"); }
    setUploading(null);
  };

  const handleVideoAdd = async (e: React.FormEvent) => {
    e.preventDefault(); if (!memorial || !vidUrl.trim()) return;
    setVidBusy(true);
    try {
      const item = await addVideoLink(memorial.id, vidUrl.trim(), vidCap || undefined);
      setMedia(p => [...p, item]);
      setVidUrl(""); setVidCap("");
      showToast("Video added!");
      setTab("timeline");
    } catch { showToast("Failed to add video", "error"); }
    setVidBusy(false);
  };

  const handleTribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memorial || !tribMsg.trim() || !tribName.trim()) return;
    setTribBusy(true);
    try {
      let photoUrl: string | undefined;
      if (tribPhoto) {
        const fd = new FormData();
        fd.append("file", tribPhoto);
        const uploaded = await apiUpload<{ url: string }>("/media/upload-tribute-photo.php", fd);
        photoUrl = uploaded.url;
      }
      const s = await submitStory({ memorial_id: memorial.id, author_name: tribName, relationship: tribRel, content: tribMsg, photo_url: photoUrl });
      setStories(p => [s, ...p]);
      setTribName(userDisplayName); setTribRel(""); setTribMsg(""); setTribPhoto(null); setTribPhotoPreview(null);
      showToast("Tribute posted!");
    } catch { showToast("Failed to post tribute", "error"); }
    setTribBusy(false);
  };

  const handleFollow = async () => {
    if (!memorial) return;
    setFollowBusy(true);
    try {
      const status = await toggleFollow(memorial.id);
      setFollowStatus(status);
      showToast(status.following ? "Following memorial!" : "Unfollowed");
    } catch { showToast("Action failed", "error"); }
    setFollowBusy(false);
  };

  const handlePhotoDelete = async (id: string) => {
    try {
      await deleteMedia(id);
      setMedia(prev => prev.filter(m => m.id !== id));
      showToast("Photo deleted");
    } catch { showToast("Failed to delete photo", "error"); }
  };

  const attachTribPhoto = () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*";
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      setTribPhoto(f);
      const r = new FileReader();
      r.onload = ev => setTribPhotoPreview(ev.target?.result as string);
      r.readAsDataURL(f);
    };
    input.click();
  };

  function getEmbedUrl(url: string): string | null {
    try {
      const u = new URL(url);
      if (u.hostname.includes("youtube.com")) {
        // Standard watch URL
        const v = u.searchParams.get("v");
        if (v) return `https://www.youtube.com/embed/${v}`;
        // Shorts URL: /shorts/VIDEO_ID
        const shortsMatch = u.pathname.match(/\/shorts\/([^/?]+)/);
        if (shortsMatch) return `https://www.youtube.com/embed/${shortsMatch[1]}`;
        // Already an embed URL
        if (u.pathname.startsWith("/embed/")) return url;
        return null;
      }
      if (u.hostname === "youtu.be") return `https://www.youtube.com/embed${u.pathname}`;
      if (u.hostname.includes("vimeo.com")) {
        const match = u.pathname.match(/\/(\d+)/);
        return match ? `https://player.vimeo.com/video/${match[1]}` : null;
      }
    } catch {}
    return null;
  }

  const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";

  /* ── Loading / gates ── */
  if (loading || authLoading) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}><Loader2 className="animate-spin" style={{ width: 32, height: 32, color: C.gold }} /></div>;
  if (notFound || !memorial) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}>
      <Card style={{ padding: 40, textAlign: "center", maxWidth: 380 }}>
        <Heart style={{ width: 44, height: 44, color: C.gold, margin: "0 auto 16px" }} />
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text }}>Memorial not found</h2>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>This page may have been removed or made private.</p>
        <Link to="/" style={{ display: "inline-block", marginTop: 16, color: C.gold, fontSize: 14, fontWeight: 600 }}>← Back home</Link>
      </Card>
    </div>
  );
  if (isPrivateGated) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, paddingTop: 68 }}>
      <Card style={{ padding: 40, textAlign: "center", maxWidth: 380 }}>
        <Lock style={{ width: 44, height: 44, color: C.gold, margin: "0 auto 16px" }} />
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text }}>{memorial.name}</h2>
        <p style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>Private memorial. Ask the family for a share link.</p>
        <Link to="/" style={{ display: "inline-block", marginTop: 16, color: C.gold, fontSize: 14, fontWeight: 600 }}>← Back home</Link>
      </Card>
    </div>
  );

  const photos = media.filter(m => m.type === "photo");
  const videos = media.filter(m => m.type === "video");
  const by = memorial.birth_date ? new Date(memorial.birth_date).getFullYear() : null;
  const dy = memorial.death_date ? new Date(memorial.death_date).getFullYear() : null;
  const TABS: { id: Tab; label: string }[] = [
    { id: "timeline", label: "Timeline" },
    { id: "photos",   label: `Photos${photos.length ? ` (${photos.length})` : ""}` },
    { id: "videos",   label: `Videos${videos.length ? ` (${videos.length})` : ""}` },
    { id: "stories",  label: `Tributes${stories.length ? ` (${stories.length})` : ""}` },
    { id: "dates",    label: "Dates" },
    { id: "about",    label: "About" },
  ];

  const storyHandlers = {
    onDelete: async (id: string) => {
      try { await deleteStory(id); setStories(p => p.filter(x => x.id !== id)); showToast("Tribute deleted"); }
      catch { showToast("Failed to delete tribute", "error"); }
    },
    onApprove: async (id: string, approve: boolean) => {
      try { await approveStory(id, approve); setStories(p => p.map(x => x.id === id ? { ...x, is_approved: approve } : x)); showToast(approve ? "Tribute approved" : "Tribute unapproved"); }
      catch { showToast("Action failed", "error"); }
    },
    onLightbox: (url: string) => setLightbox({ url }),
  };

  /* ── Photo grid cell ── */
  const PhotoCell = ({ p }: { p: MemorialMedia }) => (
    <div key={p.id}
      onMouseEnter={() => setHoverPhoto(p.id)}
      onMouseLeave={() => setHoverPhoto(null)}
      style={{ position: "relative", aspectRatio: "1", overflow: "hidden", borderRadius: 8, cursor: "pointer" }}>
      <img src={p.url} alt={p.caption ?? ""} onClick={() => setLightbox({ url: p.url, caption: p.caption })} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      {p.caption && (
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(0,0,0,0.55)", padding: "4px 8px" }}>
          <p style={{ fontSize: 11, color: "#fff", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.caption}</p>
        </div>
      )}
      {(isOwner || (user && p.uploader_id === user.id)) && hoverPhoto === p.id && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <button onClick={e => { e.stopPropagation(); setLightbox({ url: p.url, caption: p.caption }); }} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 8, padding: "6px 12px", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>View</button>
          <button onClick={e => { e.stopPropagation(); handlePhotoDelete(p.id); }} style={{ background: "#e53e3e", border: "none", borderRadius: 8, padding: "6px 12px", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Delete</button>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ background: C.bg, minHeight: "100vh", paddingTop: 68 }}>

      {/* ── COVER ── */}
      <div style={{ background: C.card, boxShadow: C.shadow }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ position: "relative", height: 380, background: "#c8cdd5", overflow: "hidden" }}
            onMouseEnter={() => isOwner && setHoverCover(true)}
            onMouseLeave={() => setHoverCover(false)}>
            {memorial.cover_photo
              ? <img src={memorial.cover_photo} alt="Cover" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#111111,#1c1c1c)" }}>
                  <Heart style={{ width: 64, height: 64, color: C.gold, opacity: 0.4 }} />
                </div>
            }
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top,rgba(0,0,0,0.35),transparent 55%)", pointerEvents: "none" }} />
            {isOwner && hoverCover && !uploading && <PhotoOverlay label={memorial.cover_photo ? "Update cover" : "Add cover"} onClick={() => setShowCoverEditor(true)} />}
            {uploading === "cover" && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center" }}><Loader2 style={{ width: 36, height: 36, color: "#fff" }} className="animate-spin" /></div>}
          </div>

          {/* ── Profile row ── */}
          <div style={{ padding: "0 32px", display: "flex", alignItems: "flex-end", gap: 20, marginTop: -42, position: "relative", zIndex: 2 }}>
            <div style={{ position: "relative", width: 168, height: 168, borderRadius: "50%", border: "4px solid #fff", flexShrink: 0, overflow: "hidden", background: "#e4e6ea", boxShadow: "0 2px 12px rgba(0,0,0,0.2)", cursor: isOwner ? "pointer" : "default" }}
              onMouseEnter={() => isOwner && setHoverProfile(true)}
              onMouseLeave={() => setHoverProfile(false)}>
              {memorial.profile_photo
                ? <img src={memorial.profile_photo} alt={memorial.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, fontWeight: 800, color: C.gold, background: "#ede9df" }}>{memorial.name.charAt(0)}</div>
              }
              {isOwner && hoverProfile && !uploading && <PhotoOverlay label={memorial.profile_photo ? "Update photo" : "Add photo"} onClick={() => setShowProfileEditor(true)} />}
              {uploading === "profile" && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%" }}><Loader2 style={{ width: 32, height: 32, color: "#fff" }} className="animate-spin" /></div>}
            </div>

            <div style={{ flex: 1, paddingBottom: 16 }}>
              <h1 style={{ fontSize: 28, fontWeight: 800, color: C.text, margin: 0 }}>{memorial.name}</h1>
              {(by || dy) && <p style={{ color: C.muted, fontSize: 15, margin: "4px 0 0", fontWeight: 500 }}>{by && dy ? `${by} – ${dy}` : by || dy}</p>}
              <div style={{ display: "flex", gap: 12, marginTop: 6, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, color: C.muted }}><strong style={{ color: C.text }}>{photos.length}</strong> photos</span>
                <span style={{ fontSize: 13, color: C.muted }}><strong style={{ color: C.text }}>{stories.length}</strong> tributes</span>
                <span style={{ fontSize: 13, color: C.muted }}><strong style={{ color: C.text }}>{videos.length}</strong> videos</span>
                <span style={{ fontSize: 13, color: C.muted }}><strong style={{ color: C.text }}>{followStatus.followers_count}</strong> followers</span>
                <span style={{ fontSize: 13, color: C.muted }}><Eye style={{ width: 12, height: 12, display: "inline" }} /> <strong style={{ color: C.text }}>{followStatus.view_count}</strong> views</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, paddingBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
              {isOwner && (
                <Link to="/memorial/$slug/edit" params={{ slug }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, background: C.hover, color: C.text, textDecoration: "none", border: `1px solid ${C.border}` }}>
                  <Pencil style={{ width: 14, height: 14 }} /> Edit Memorial
                </Link>
              )}
              <button onClick={handleShare} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, background: C.hover, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer" }}>
                <Share2 style={{ width: 14, height: 14 }} /> {copied ? "Copied!" : "Share"}
              </button>
              <button onClick={() => setShowQRModal(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, background: C.gold, color: "#fff", border: "none", cursor: "pointer" }}>
                <QrCode style={{ width: 14, height: 14 }} /> Order QR Code
              </button>
              {user && !isOwner && (
                <button onClick={handleFollow} disabled={followBusy} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, fontSize: 14, fontWeight: 600, background: followStatus.following ? C.gold : C.hover, color: followStatus.following ? "#fff" : C.text, border: `1px solid ${followStatus.following ? C.gold : C.border}`, cursor: "pointer", opacity: followBusy ? 0.7 : 1 }}>
                  <Heart style={{ width: 14, height: 14, fill: followStatus.following ? "#fff" : "none" }} />
                  {followStatus.following ? "Following" : "Follow"}
                </button>
              )}
            </div>
          </div>

          {/* ── Tabs ── */}
          <div style={{ borderTop: `1px solid ${C.border}`, padding: "0 32px", display: "flex", gap: 2, overflowX: "auto" }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: "12px 16px", fontSize: 14, fontWeight: 600, border: "none", background: "transparent", cursor: "pointer", whiteSpace: "nowrap", color: tab === t.id ? C.gold : C.muted, borderBottom: tab === t.id ? `3px solid ${C.gold}` : "3px solid transparent" }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div style={{ maxWidth: 1200, margin: "12px auto 48px", padding: "0 24px", display: "flex", gap: 16, alignItems: "flex-start" }}>

        {/* SIDEBAR */}
        <div style={{ width: 380, flexShrink: 0, display: "flex", flexDirection: "column", gap: 12, position: "sticky", top: 80, maxHeight: "calc(100vh - 92px)", overflowY: "auto" }}>
          <Card style={{ padding: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 12 }}>About</h2>
            {memorial.bio ? <p style={{ fontSize: 14, color: C.text, lineHeight: 1.6 }}>{memorial.bio}</p> : <p style={{ fontSize: 14, color: C.muted }}>No biography added.</p>}
            <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 12, paddingTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
              {memorial.birth_date && <SideRow icon={<Cake style={{ width: 16, height: 16, color: C.muted }} />} label="Born" value={fmtDate(memorial.birth_date)} />}
              {memorial.death_date && <SideRow icon={<Heart style={{ width: 16, height: 16, color: C.muted }} />} label="Passed" value={fmtDate(memorial.death_date)} />}
              {by && dy && <SideRow icon={<Clock style={{ width: 16, height: 16, color: C.muted }} />} label="Age" value={`${dy - by} years`} />}
              {isPrivate && <SideRow icon={<Lock style={{ width: 16, height: 16, color: C.muted }} />} label="Privacy" value="Private memorial" />}
            </div>
            {isOwner && <Link to="/memorial/$slug/edit" params={{ slug }} style={{ display: "block", textAlign: "center", marginTop: 12, padding: "8px", background: C.hover, borderRadius: 8, fontSize: 13, fontWeight: 600, color: C.text, textDecoration: "none" }}>Edit details</Link>}
          </Card>

          {photos.length > 0 && (
            <Card style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, margin: 0 }}>Photos</h2>
                <button onClick={() => setTab("photos")} style={{ fontSize: 13, fontWeight: 600, color: C.gold, background: "none", border: "none", cursor: "pointer" }}>See all</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 3 }}>
                {photos.slice(0, 9).map(p => (
                  <div key={p.id} onClick={() => setLightbox({ url: p.url, caption: p.caption })} style={{ aspectRatio: "1", overflow: "hidden", borderRadius: 6, cursor: "pointer" }}>
                    <img src={p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {dates.length > 0 && (
            <Card style={{ padding: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 12 }}>Important Dates</h2>
              {dates.map(d => (
                <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: C.goldBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Calendar style={{ width: 16, height: 16, color: C.gold }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: C.text, margin: 0 }}>{d.label}</p>
                    <p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{fmtDate(d.date)}</p>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        {/* MAIN */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>

          {/* ── Timeline ── */}
          {tab === "timeline" && (
            <>
              <Card style={{ padding: 16 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", background: C.goldBg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: C.gold, flexShrink: 0 }}>
                    {user ? user.email.charAt(0).toUpperCase() : "?"}
                  </div>
                  <button onClick={() => setTab("stories")} style={{ flex: 1, textAlign: "left", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 20, padding: "10px 16px", fontSize: 14, color: C.muted, cursor: "pointer" }}>
                    Leave a tribute for {memorial.name}...
                  </button>
                </div>
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, display: "flex", gap: 4 }}>
                  {isOwner && <button onClick={() => setShowPhotoModal(true)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px", borderRadius: 8, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#45bd62" }}><Image style={{ width: 17, height: 17 }} /> Photo</button>}
                  {isOwner && <button onClick={() => setTab("videos")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px", borderRadius: 8, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#f02849" }}><Video style={{ width: 17, height: 17 }} /> Video</button>}
                  <button onClick={() => setTab("stories")} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px", borderRadius: 8, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600, color: C.gold }}><Smile style={{ width: 17, height: 17 }} /> Tribute</button>
                </div>
              </Card>

              {photos.length > 0 && (
                <Card style={{ padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                    <p style={{ fontSize: 15, fontWeight: 700, color: C.text, margin: 0 }}>Recent Photos</p>
                    <button onClick={() => setTab("photos")} style={{ fontSize: 13, fontWeight: 600, color: C.gold, background: "none", border: "none", cursor: "pointer" }}>See all</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
                    {photos.slice(0, 6).map(p => (
                      <div key={p.id} onClick={() => setLightbox({ url: p.url, caption: p.caption })} style={{ aspectRatio: "1", overflow: "hidden", borderRadius: 8, cursor: "pointer" }}>
                        <img src={p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {videos.length > 0 && (
                <Card style={{ padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <p style={{ fontSize: 15, fontWeight: 700, color: C.text, margin: 0 }}>Recent Videos</p>
                    <button onClick={() => setTab("videos")} style={{ fontSize: 13, fontWeight: 600, color: C.gold, background: "none", border: "none", cursor: "pointer" }}>See all</button>
                  </div>
                  {videos.slice(0, 2).map(v => {
                    const embed = getEmbedUrl(v.url);
                    return (
                      <div key={v.id} style={{ marginBottom: 10 }}>
                        {embed
                          ? <iframe src={embed} style={{ width: "100%", borderRadius: 10, border: "none", display: "block" }} height={220} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                          : <video src={v.url} controls style={{ width: "100%", borderRadius: 10 }} />
                        }
                        {v.caption && <p style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>{v.caption}</p>}
                      </div>
                    );
                  })}
                </Card>
              )}

              {stories.slice(0, 3).map(s => <StoryCard key={s.id} cardId={`story-${s.id}`} story={s} name={memorial.name} isOwner={isOwner} isPrivate={!!Number(memorial.is_private)} memorialSlug={memorial.slug} currentUserId={user?.id} currentUserName={userDisplayName || undefined} onToast={showToast} {...storyHandlers} />)}
              {stories.length > 3 && <button onClick={() => setTab("stories")} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: 12, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: C.text, cursor: "pointer", boxShadow: C.shadow }}><ChevronDown style={{ width: 16, height: 16 }} /> See all {stories.length} tributes</button>}
              {stories.length === 0 && photos.length === 0 && <Card style={{ padding: 32, textAlign: "center" }}><Heart style={{ width: 36, height: 36, color: C.gold, opacity: 0.3, margin: "0 auto 12px" }} /><p style={{ fontSize: 14, color: C.muted }}>No memories shared yet. Be the first to add a photo or tribute.</p></Card>}
            </>
          )}

          {/* ── Photos ── */}
          {tab === "photos" && (
            <Card style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, margin: 0 }}>Photos ({photos.length})</h2>
                {isOwner && <button onClick={() => setShowPhotoModal(true)} style={{ display: "flex", alignItems: "center", gap: 6, background: C.gold, color: "#fff", padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer" }}><Image style={{ width: 14, height: 14 }} /> Add Photo</button>}
              </div>
              {photos.length === 0
                ? <p style={{ color: C.muted, fontSize: 14 }}>No photos yet.</p>
                : <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8 }}>{photos.map(p => <PhotoCell key={p.id} p={p} />)}</div>
              }
            </Card>
          )}

          {/* ── Videos ── */}
          {tab === "videos" && (
            <Card style={{ padding: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 16 }}>Videos ({videos.length})</h2>
              {isOwner && (
                <form onSubmit={handleVideoAdd} style={{ marginBottom: 20, background: C.bg, padding: 14, borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <p style={{ fontSize: 13, color: C.muted, marginBottom: 10 }}>Add a video link:</p>
                  <input value={vidUrl} onChange={e => setVidUrl(e.target.value)} placeholder="YouTube or Vimeo URL" style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, background: "#fff", marginBottom: 8, boxSizing: "border-box" as const }} />
                  <input value={vidCap} onChange={e => setVidCap(e.target.value)} placeholder="Caption (optional)" style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, background: "#fff", marginBottom: 10, boxSizing: "border-box" as const }} />
                  <button type="submit" disabled={vidBusy || !vidUrl.trim()} style={{ display: "flex", alignItems: "center", gap: 6, background: C.gold, color: "#fff", padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer", opacity: vidBusy ? 0.6 : 1 }}>
                    {vidBusy ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Video style={{ width: 14, height: 14 }} />} Add Video
                  </button>
                </form>
              )}
              {videos.length === 0
                ? <p style={{ color: C.muted, fontSize: 14 }}>No videos yet.</p>
                : videos.map(v => {
                    const embed = getEmbedUrl(v.url);
                    return (
                      <div key={v.id} style={{ marginBottom: 16 }}>
                        {embed
                          ? <iframe src={embed} style={{ width: "100%", borderRadius: 10, border: "none" }} height={280} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                          : <video src={v.url} controls style={{ width: "100%", borderRadius: 10 }} />
                        }
                        {v.caption && <p style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{v.caption}</p>}
                      </div>
                    );
                  })
              }
            </Card>
          )}

          {/* ── Stories / Tributes ── */}
          {tab === "stories" && (
            <>
              <Card style={{ padding: 16 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 14 }}>Leave a tribute</h2>
                <form onSubmit={handleTribute} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {user && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: C.goldBg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: C.gold, flexShrink: 0 }}>
                        {userDisplayName.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{userDisplayName}</span>
                    </div>
                  )}
                  <div style={{ display: "grid", gridTemplateColumns: user ? "1fr" : "1fr 1fr", gap: 10 }}>
                    {!user && <input value={tribName} onChange={e => setTribName(e.target.value)} placeholder="Your name *" required style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, outline: "none" }} />}
                    <input value={tribRel} onChange={e => setTribRel(e.target.value)} placeholder="Relationship (e.g. Friend)" style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, outline: "none" }} />
                  </div>
                  <textarea value={tribMsg} onChange={e => setTribMsg(e.target.value)} placeholder={`Share a memory for ${memorial.name}...`} required rows={4} style={{ padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, resize: "vertical", outline: "none", fontFamily: "inherit" }} />

                  {/* Photo attachment */}
                  <div>
                    {!tribPhotoPreview ? (
                      <button type="button" onClick={attachTribPhoto} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 8, border: `1px dashed ${C.border}`, background: C.bg, fontSize: 13, color: C.muted, cursor: "pointer" }}>
                        <Image style={{ width: 15, height: 15 }} /> Attach a photo (optional)
                      </button>
                    ) : (
                      <div style={{ position: "relative", display: "inline-block" }}>
                        <img src={tribPhotoPreview} alt="" style={{ height: 80, borderRadius: 8, objectFit: "cover", border: `1px solid ${C.border}` }} />
                        <button type="button" onClick={() => { setTribPhoto(null); setTribPhotoPreview(null); }} style={{ position: "absolute", top: -6, right: -6, background: "#e53e3e", border: "none", borderRadius: "50%", width: 20, height: 20, color: "#fff", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button type="submit" disabled={tribBusy || !tribMsg.trim() || !tribName.trim()} style={{ display: "flex", alignItems: "center", gap: 6, background: C.gold, color: "#fff", padding: "10px 20px", borderRadius: 8, fontSize: 14, fontWeight: 600, border: "none", cursor: "pointer", opacity: tribBusy ? 0.6 : 1 }}>
                      {tribBusy ? <Loader2 style={{ width: 14, height: 14 }} className="animate-spin" /> : <Send style={{ width: 14, height: 14 }} />} Post tribute
                    </button>
                  </div>
                </form>
              </Card>
              {stories.map(s => <StoryCard key={s.id} cardId={`story-${s.id}`} story={s} name={memorial.name} isOwner={isOwner} isPrivate={!!Number(memorial.is_private)} memorialSlug={memorial.slug} currentUserId={user?.id} currentUserName={userDisplayName || undefined} onToast={showToast} {...storyHandlers} />)}
              {stories.length === 0 && <Card style={{ padding: 32, textAlign: "center" }}><BookOpen style={{ width: 36, height: 36, color: C.gold, opacity: 0.3, margin: "0 auto 10px" }} /><p style={{ color: C.muted, fontSize: 14 }}>No tributes yet — be the first.</p></Card>}
            </>
          )}

          {/* ── Dates ── */}
          {tab === "dates" && (
            <Card style={{ padding: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 16 }}>Important Dates</h2>
              {dates.length === 0
                ? <p style={{ color: C.muted, fontSize: 14 }}>No dates added yet.</p>
                : dates.map(d => (
                  <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: C.goldBg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Calendar style={{ width: 18, height: 18, color: C.gold }} /></div>
                    <div><p style={{ fontSize: 14, fontWeight: 700, color: C.text, margin: 0 }}>{d.label}</p><p style={{ fontSize: 12, color: C.muted, margin: 0 }}>{fmtDate(d.date)}</p></div>
                  </div>
                ))
              }
            </Card>
          )}

          {/* ── About ── */}
          {tab === "about" && (
            <Card style={{ padding: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 20 }}>About {memorial.name}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {memorial.bio && <div style={{ borderBottom: `1px solid ${C.border}`, paddingBottom: 16 }}><p style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted, marginBottom: 8 }}>Biography</p><p style={{ fontSize: 14, color: C.text, lineHeight: 1.7 }}>{memorial.bio}</p></div>}
                {memorial.birth_date && <SideRow icon={<Cake style={{ width: 16, height: 16, color: C.muted }} />} label="Born" value={fmtDate(memorial.birth_date)} />}
                {memorial.death_date && <SideRow icon={<Heart style={{ width: 16, height: 16, color: C.muted }} />} label="Passed" value={fmtDate(memorial.death_date)} />}
                {by && dy && <SideRow icon={<Clock style={{ width: 16, height: 16, color: C.muted }} />} label="Age" value={`${dy - by} years`} />}
                {isOwner && <Link to="/memorial/$slug/edit" params={{ slug }} style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 8, padding: "10px 16px", background: C.hover, borderRadius: 8, fontSize: 14, fontWeight: 600, color: C.text, textDecoration: "none" }}><Pencil style={{ width: 14, height: 14 }} /> Edit details</Link>}
              </div>
            </Card>
          )}
        </div>
      </div>


      {/* ── Lightbox ── */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.92)", zIndex: 999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <button onClick={() => setLightbox(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.15)", border: "none", borderRadius: "50%", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#fff" }}><X style={{ width: 20, height: 20 }} /></button>
          <img src={lightbox.url} alt="" onClick={e => e.stopPropagation()} style={{ maxWidth: "90vw", maxHeight: "80vh", borderRadius: 8, objectFit: "contain" }} />
          {lightbox.caption && <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 14, marginTop: 14, textAlign: "center", maxWidth: 600, padding: "0 24px" }}>{lightbox.caption}</p>}
        </div>
      )}

      {/* ── Modals ── */}
      {showPhotoModal && memorial && (
        <PhotoUploadModal memorialId={memorial.id} onClose={() => setShowPhotoModal(false)} onUploaded={item => { setMedia(p => [...p, item]); showToast("Photo uploaded!"); }} />
      )}
      {showCoverEditor && (
        <ImageEditorModal label="Update Cover Photo" onClose={() => setShowCoverEditor(false)} onSave={handleCoverSave} />
      )}
      {showProfileEditor && (
        <ImageEditorModal label="Update Profile Photo" onClose={() => setShowProfileEditor(false)} onSave={handleProfileSave} />
      )}
      {showQRModal && memorial && (
        <QROrderModal memorial={{ id: memorial.id, name: memorial.name, slug: memorial.slug }} onClose={() => setShowQRModal(false)} />
      )}

      {/* ── Toasts ── */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
