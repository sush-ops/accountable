export const STAGE_PROBABILITIES: Record<string, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
}

export const STAGE_LABELS: Record<string, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

export const STAGE_COLORS: Record<string, string> = {
  new: 'var(--stage-new)',
  qualified: 'var(--stage-qualified)',
  proposal: 'var(--stage-proposal)',
  negotiation: 'var(--stage-negotiation)',
  won: 'var(--stage-won)',
  lost: 'var(--stage-lost)',
}

export const STAGE_BG_COLORS: Record<string, string> = {
  new: 'var(--stage-new-bg)',
  qualified: 'var(--stage-qualified-bg)',
  proposal: 'var(--stage-proposal-bg)',
  negotiation: 'var(--stage-negotiation-bg)',
  won: 'var(--stage-won-bg)',
  lost: 'var(--stage-lost-bg)',
}

export const STAGE_ORDER = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']

export function defaultProbability(stage: string): number {
  return STAGE_PROBABILITIES[stage] ?? 0
}

export function isLate(
  stage: string,
  expectedCloseDate: string | null | undefined,
  today: string,
): boolean {
  if (stage === 'won' || stage === 'lost') return false
  if (!expectedCloseDate) return false
  return expectedCloseDate < today
}

export function expectedRevenue(value: number, probability: number): number {
  return Math.floor((value * probability + 50) / 100)
}

export function totalExpectedRevenue(deals: Array<{ value: number; probability: number }>): number {
  const rawSum = deals.reduce((sum, d) => sum + d.value * d.probability, 0)
  return Math.floor((rawSum + 50) / 100)
}
