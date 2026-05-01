export type Role = 'admin' | 'manager' | 'user'

export interface Organization {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface UserMe {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  role: Role
  organization: Organization | null
  email_verified: boolean
  preferences: Record<string, unknown>
}

export interface ContentItem {
  id: string
  title: string
  body: string
  platform: 'linkedin' | 'twitter'
  status: string
  is_template: boolean
  scheduled_at: string | null
  tone: string
  engagement_rate: number | null
  campaign: string | null
  organization: string
  created_by: number | null
  created_at: string
  updated_at: string
}

export interface DashboardMetrics {
  kpis: {
    posts_published: number
    drafts: number
    scheduled: number
    engagement_rate_avg: number
  }
  platform_breakdown: { platform: string; posts: number }[]
  scheduled_preview: {
    id: string
    title: string
    scheduled_at: string
    platform: string
  }[]
  unread_notifications: number
}

export interface TeammateBrief {
  id: number
  email: string
  first_name: string
  last_name: string
  role: Role
}

export interface CampaignPerformance {
  posts_total: number
  published_count: number
  scheduled_count: number
  archived_count: number
  draft_pipeline_count: number
  status_breakdown: Record<string, number>
  avg_engagement_rate: number
}

export interface Campaign {
  id: string
  name: string
  description: string
  members: number[]
  member_summaries: TeammateBrief[]
  content_count: number
  performance?: CampaignPerformance | null
  created_by: number | null
  created_at: string
  updated_at: string
}
