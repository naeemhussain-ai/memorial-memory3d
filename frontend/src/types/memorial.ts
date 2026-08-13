export interface Memorial {
  id: string;
  slug: string;
  owner_id: string;
  name: string;
  birth_date: string | null;
  death_date: string | null;
  bio: string | null;
  cover_photo: string | null;
  profile_photo: string | null;
  is_private: boolean;
  share_token: string;
  created_at: string;
  updated_at: string;
  view_count?: number;
}

export interface MemorialMedia {
  id: string;
  memorial_id: string;
  uploader_id: string | null;
  type: "photo" | "video";
  url: string;
  caption: string | null;
  uploaded_at: string;
}

export interface MemorialStory {
  id: string;
  memorial_id: string;
  author_id: string | null;
  author_name: string;
  relationship: string | null;
  title: string | null;
  content: string;
  is_approved: boolean;
  like_count?: number;
  liked_by_me?: number;
  comment_count?: number;
  photo_url?: string | null;
  created_at: string;
}

export interface MemorialDate {
  id: string;
  memorial_id: string;
  label: string;
  date: string;
  note: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name?: string | null;
  created_at?: string;
}

export interface StoryComment {
  id: string;
  story_id: string;
  author_name: string;
  author_id: string | null;
  content: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface FollowStatus {
  following: boolean;
  followers_count: number;
  view_count: number;
}

export interface ActivityItem {
  activity_type: "story" | "photo" | "video";
  id: string;
  memorial_id: string;
  author_name: string | null;
  relationship: string | null;
  content: string | null;
  photo_url: string | null;
  media_url: string | null;
  activity_date: string;
  memorial_name: string;
  memorial_slug: string;
  memorial_photo: string | null;
}

export interface AdminStats {
  users: number;
  memorials: number;
  stories: number;
  media: number;
  total_views: number;
}
