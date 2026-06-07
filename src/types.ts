/**
 * Global TypeScript Types for YouTube Multi Channel Manager
 */

export enum ConnectionStatus {
  CONNECTED = "CONNECTED",
  TOKEN_EXPIRING = "TOKEN_EXPIRING",
  RECONNECT_REQUIRED = "RECONNECT_REQUIRED"
}

export interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
}

export interface AnalyticsSummary {
  views: number;
  watchTimeMinutes: number;
  subscribersGained: number;
  subscribersLost: number;
}

export interface ChannelData {
  channel_id: string;
  google_account_id: string;
  channel_name: string;
  profile_picture: string;
  subscriber_count: number;
  video_count: number;
  view_count: number;
  watch_time: number; // calculated lifetime watch time in minutes
  status: ConnectionStatus;
  expires_at: number; // millisecond timestamp
  created_at: string; // ISO string
  updated_at: string; // ISO string
  description?: string;

  // Cached summary analytics to avoid quota consumption
  analytics7d?: AnalyticsSummary;
  analytics28d?: AnalyticsSummary;
  analytics90d?: AnalyticsSummary;
  analyticsLifetime?: AnalyticsSummary;
  
  // Historical charts data representation
  growthData?: { date: string; subscribers: number; views: number; uploads: number }[];
  
  // Videos lists
  latestVideos?: VideoItem[];
  topVideos?: VideoItem[];
}

export interface AuthStatusResponse {
  configured: boolean;
  clientId?: string;
}
