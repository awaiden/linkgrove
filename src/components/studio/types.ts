import type { ButtonStyle, CustomTheme, Socials, ThemeId } from "../../../shared/schemas";

export interface CreatorProfile {
  id: number;
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  theme: ThemeId;
  customTheme: CustomTheme | null;
  buttonStyle: ButtonStyle;
  socials: Socials;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreatorLink {
  id: number;
  profileId: number;
  title: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProfilePayload {
  profile: CreatorProfile | null;
  links: CreatorLink[];
}

export interface AnalyticsSummary {
  totalViews: number;
  totalClicks: number;
  ctr: number;
  last7DaysViews: number;
  last7DaysClicks: number;
  daily: Array<{
    date: string;
    views: number;
    clicks: number;
  }>;
  linkStats: Array<{
    id: number;
    title: string;
    url: string;
    isActive: boolean;
    clickCount: number;
  }>;
}
