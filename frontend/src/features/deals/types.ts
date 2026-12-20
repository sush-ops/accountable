export type DealStage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

export interface Deal {
  id: number
  name: string
  value: number
  stage: DealStage
  probability: number
  probability_overridden: boolean
  expected_close_date: string | null
  pipeline_position: number | null
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  notes: string | null
  created_at: string
}

export interface DealInput {
  name: string
  value: number
  stage?: DealStage
  probability?: number
  probability_overridden?: boolean
  expected_close_date?: string | null
  organization_id?: number | null
  contact_id?: number | null
  notes?: string | null
}
