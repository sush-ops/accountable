export interface MonthRevenue {
  month: string
  revenue: number
}

export interface MonthWon {
  month: string
  count: number
}

export interface PipelineStage {
  stage: string
  value: number
  expected_revenue: number
}

export interface ActivityItem {
  id: number
  source: 'contact_activity' | 'deal_activity' | 'stage_change'
  summary: string
  occurred_at: string
  related_id?: number
}

export interface FollowUpItem {
  id: number
  source: 'contact' | 'deal'
  contact_id?: number | null
  deal_id?: number | null
  type: 'note' | 'call' | 'email'
  description?: string | null
  occurred_at: string
  follow_up_date: string
  follow_up_done: boolean
  created_at?: string | null
  updated_at?: string | null
}

export interface DashboardData {
  revenue_by_month: MonthRevenue[]
  won_by_month: MonthWon[]
  pipeline_by_stage: PipelineStage[]
  recent_activity: ActivityItem[]
  follow_ups: {
    overdue: FollowUpItem[]
    upcoming: FollowUpItem[]
  }
}
