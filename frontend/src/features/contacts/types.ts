export type ContactStatus = 'lead' | 'qualified' | 'customer'

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  status: ContactStatus
  organization_id: number | null
  organization_name: string | null
  notes: string | null
  created_at: string
}

export interface ContactInput {
  name: string
  email?: string | null
  phone?: string | null
  status?: ContactStatus
  organization_id?: number | null
  notes?: string | null
}
