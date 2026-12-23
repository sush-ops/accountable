export interface PipelineCard {
  id: number
  name: string
  stage: string
  value: number
  probability: number
  probability_overridden: boolean
  expected_close_date: string | null
  pipeline_position: number | null
  contact_id: number | null
  organization_id: number | null
  expected_revenue: number
  is_late: boolean
}

export interface PipelineColumn {
  stage: string
  count: number
  value: number
  expected_revenue: number
  cards: PipelineCard[]
}

export interface PipelineData {
  columns: PipelineColumn[]
  open_value: number
  open_count: number
  expected_revenue: number
  late_count: number
}
