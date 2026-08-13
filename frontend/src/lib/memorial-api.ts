import { apiFetch, apiPost, apiUpload } from "./api-client";
import type { Memorial, MemorialMedia, MemorialStory, MemorialDate, AuthUser, StoryComment, Notification, FollowStatus, AdminStats, ActivityItem } from "@/types/memorial";

export async function createMemorial(data: {
  name: string; birth_date?: string; death_date?: string;
  bio?: string; cover_photo?: string; is_private?: boolean;
}): Promise<Memorial> {
  return apiPost<Memorial>("/memorials/create.php", data);
}

export async function getMemorialBySlug(slug: string): Promise<Memorial | null> {
  try { return await apiFetch<Memorial>(`/memorials/get.php?slug=${encodeURIComponent(slug)}`); }
  catch { return null; }
}

export async function getMyMemorials(): Promise<Memorial[]> {
  try { return await apiFetch<Memorial[]>("/memorials/list.php"); }
  catch { return []; }
}

export async function updateMemorial(id: string, updates: Partial<Memorial>): Promise<Memorial> {
  return apiPost<Memorial>("/memorials/update.php", { id, ...updates });
}

export async function deleteMemorial(id: string): Promise<void> {
  await apiPost("/memorials/delete.php", { id });
}

export async function uploadMemorialPhoto(
  memorialId: string,
  field: "cover_photo" | "profile_photo",
  file: File
): Promise<Memorial> {
  const fd = new FormData();
  fd.append("memorial_id", memorialId);
  fd.append("file", file);
  const media = await apiUpload<{ url: string }>("/media/upload.php", fd);
  return apiPost<Memorial>("/memorials/update.php", { id: memorialId, [field]: media.url });
}

export async function uploadPhoto(memorialId: string, file: File, caption?: string): Promise<MemorialMedia> {
  const fd = new FormData();
  fd.append("memorial_id", memorialId);
  fd.append("file", file);
  if (caption) fd.append("caption", caption);
  return apiUpload<MemorialMedia>("/media/upload.php", fd);
}

export async function getMemorialMedia(memorialId: string): Promise<MemorialMedia[]> {
  try { return await apiFetch<MemorialMedia[]>(`/media/list.php?memorial_id=${encodeURIComponent(memorialId)}`); }
  catch { return []; }
}

export async function deleteMedia(id: string): Promise<void> {
  await apiPost("/media/delete.php", { id });
}

export async function addVideoLink(memorialId: string, url: string, caption?: string): Promise<MemorialMedia> {
  return apiPost<MemorialMedia>("/media/add-video.php", { memorial_id: memorialId, url, caption: caption ?? null });
}

export async function submitStory(data: {
  memorial_id: string; author_name: string; relationship?: string; content: string; photo_url?: string;
}): Promise<MemorialStory> {
  return apiPost<MemorialStory>("/stories/submit.php", data);
}

export async function getStories(memorialId: string): Promise<MemorialStory[]> {
  try { return await apiFetch<MemorialStory[]>(`/stories/list.php?memorial_id=${encodeURIComponent(memorialId)}`); }
  catch { return []; }
}

export async function getMemorialDates(memorialId: string): Promise<MemorialDate[]> {
  try { return await apiFetch<MemorialDate[]>(`/dates/list.php?memorial_id=${encodeURIComponent(memorialId)}`); }
  catch { return []; }
}

export async function addMemorialDate(data: { memorial_id: string; label: string; date: string }): Promise<MemorialDate> {
  return apiPost<MemorialDate>("/dates/add.php", data);
}

export async function deleteMemorialDate(id: string): Promise<void> {
  await apiPost("/dates/delete.php", { id });
}

export async function likeStory(storyId: string): Promise<{ liked: boolean; like_count: number }> {
  return apiPost("/stories/like.php", { story_id: storyId });
}

export async function approveStory(storyId: string, approve: boolean): Promise<void> {
  await apiPost("/stories/approve.php", { story_id: storyId, approve });
}

export async function deleteStory(storyId: string): Promise<void> {
  await apiPost("/stories/delete.php", { story_id: storyId });
}

export async function searchMemorials(q?: string): Promise<Memorial[]> {
  const url = q ? `/memorials/search.php?q=${encodeURIComponent(q)}` : "/memorials/search.php";
  try {
    const result = await apiFetch<unknown>(url);
    return Array.isArray(result) ? (result as Memorial[]) : [];
  }
  catch { return []; }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiPost("/auth/change-password.php", { current_password: currentPassword, new_password: newPassword });
}

export async function updateProfile(displayName: string): Promise<AuthUser> {
  return apiPost<AuthUser>("/auth/update-profile.php", { display_name: displayName });
}

export async function addComment(data: { story_id: string; author_name: string; content: string }): Promise<StoryComment> {
  return apiPost<StoryComment>("/comments/add.php", data);
}

export async function getComments(storyId: string): Promise<StoryComment[]> {
  try { return await apiFetch<StoryComment[]>(`/comments/list.php?story_id=${encodeURIComponent(storyId)}`); }
  catch { return []; }
}

export async function deleteComment(commentId: string): Promise<void> {
  await apiPost("/comments/delete.php", { comment_id: commentId });
}

export async function getNotifications(): Promise<{ notifications: Notification[]; unread_count: number }> {
  try { return await apiFetch("/notifications/list.php"); }
  catch { return { notifications: [], unread_count: 0 }; }
}

export async function markNotificationsRead(notificationId?: string): Promise<void> {
  await apiPost("/notifications/mark-read.php", notificationId ? { notification_id: notificationId } : {});
}

export async function logMemorialView(memorialId: string): Promise<{ view_count: number }> {
  try { return await apiPost("/memorials/view.php", { memorial_id: memorialId }); }
  catch { return { view_count: 0 }; }
}

export async function getFollowStatus(memorialId: string): Promise<FollowStatus> {
  try { return await apiFetch<FollowStatus>(`/memorials/follow-status.php?memorial_id=${encodeURIComponent(memorialId)}`); }
  catch { return { following: false, followers_count: 0, view_count: 0 }; }
}

export async function toggleFollow(memorialId: string): Promise<FollowStatus> {
  return apiPost<FollowStatus>("/memorials/follow.php", { memorial_id: memorialId });
}

export async function getAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>("/admin/stats.php");
}

export async function adminGetMemorials(page = 1): Promise<{ memorials: (Memorial & { owner_email: string })[]; total: number; pages: number }> {
  return apiFetch(`/admin/memorials.php?page=${page}`);
}

export async function adminGetUsers(page = 1): Promise<{ users: (AuthUser & { memorial_count: number })[]; total: number; pages: number }> {
  return apiFetch(`/admin/users.php?page=${page}`);
}

export async function adminDeleteMemorial(memorialId: string): Promise<void> {
  await apiPost("/admin/delete-memorial.php", { memorial_id: memorialId });
}

export async function shareStoryToDiscover(storyId: string, share: boolean): Promise<{ shared: boolean }> {
  return apiPost("/stories/share-discover.php", { story_id: storyId, share });
}

export async function getDiscoverActivity(limit = 20): Promise<ActivityItem[]> {
  return apiFetch<ActivityItem[]>(`/memorials/activity.php?limit=${limit}`);
}

export async function submitQROrder(data: {
  name: string; email: string; phone: string;
  orderDetails: string; totalPrice: string;
  memorialName: string; memorialSlug: string;
  photoBase64?: string;
}): Promise<{ success: boolean; contactId: string }> {
  return apiPost("/qr-order/submit.php", { ...data, origin: window.location.origin });
}
