export interface Organization {
  id: number
  name: string
  industry: string | null
  website: string | null
  notes: string | null
  created_at: string
}

export interface OrganizationInput {
  name: string
  industry?: string | null
  website?: string | null
  notes?: string | null
}
