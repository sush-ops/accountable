import React from 'react'
import { STAGE_LABELS, STAGE_COLORS, STAGE_BG_COLORS } from './stages'
import type { DealStage } from './types'

export function StagePill({ stage }: { stage: DealStage }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        background: STAGE_BG_COLORS[stage],
        color: STAGE_COLORS[stage],
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
      }}
    >
      {STAGE_LABELS[stage]}
    </span>
  )
}
