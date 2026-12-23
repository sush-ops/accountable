import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import { usePipeline, useUpdatePosition } from './api'
import type { PipelineCard as PCard, PipelineColumn as PCol } from './types'
import { DealForm } from '@/features/deals/DealForm'
import { useCreateDeal } from '@/features/deals/api'
import type { DealInput, DealStage } from '@/features/deals/types'
import { STAGE_LABELS } from '@/features/deals/stages'
import { money, formatDate } from '@/lib/format'
import { Skeleton } from '@/components/Skeleton'
import { useToday } from '@/lib/meta'

const STAGE_COLOR: Record<string, string> = {
  new: '#118AB2',
  qualified: '#06D6A0',
  proposal: '#FFC145',
  negotiation: '#F78C6B',
  won: '#04A07A',
  lost: '#9aadb4',
}

const STAGE_BG: Record<string, string> = {
  new: '#e8f4f8',
  qualified: '#e6faf4',
  proposal: '#fff8e6',
  negotiation: '#fef2ed',
  won: '#e6f7f3',
  lost: '#f0f4f5',
}

// ── Card view (pure, no dnd hooks) ────────────────────────────────────────────
function CardView({
  card,
  today,
  dragging = false,
}: {
  card: PCard
  today: string
  dragging?: boolean
}) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 10,
        padding: '11px 14px',
        boxShadow: dragging ? '0 8px 24px rgba(7,59,76,.18)' : '0 1px 3px rgba(7,59,76,.07)',
        borderLeft: `3px solid ${card.is_late ? '#EF476F' : STAGE_COLOR[card.stage]}`,
        cursor: dragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        opacity: dragging ? 0.95 : 1,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: '-0.1px',
          marginBottom: 6,
          lineHeight: 1.3,
          color: 'var(--color-ink)',
        }}
      >
        {card.name}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#04A07A' }}>
          {money(card.value)}
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '1px 6px',
            borderRadius: 4,
            background: 'rgba(7,59,76,.06)',
            color: 'rgba(7,59,76,.5)',
          }}
        >
          {card.probability}%
        </span>
      </div>
      {card.expected_close_date && (
        <div
          style={{
            fontSize: 11,
            fontFamily: 'var(--font-mono)',
            color: card.is_late ? '#EF476F' : 'rgba(7,59,76,.4)',
          }}
        >
          {card.is_late && '⚠ '}
          {formatDate(card.expected_close_date)}
        </div>
      )}
      {/* invisible today use to satisfy TS unused var */}
      {today && null}
    </div>
  )
}

// ── Sortable card ─────────────────────────────────────────────────────────────
function SortableCard({ card, today }: { card: PCard; today: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.25 : 1,
      }}
    >
      <CardView card={card} today={today} />
    </div>
  )
}

// ── Column ────────────────────────────────────────────────────────────────────
function Column({
  col,
  today,
  onAddDeal,
}: {
  col: PCol
  today: string
  onAddDeal: (stage: string) => void
}) {
  const { setNodeRef } = useDroppable({ id: col.stage })
  const cardIds = col.cards.map((c) => c.id)

  return (
    <div
      style={{
        width: 262,
        minWidth: 262,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--color-bg)',
        borderRadius: 12,
        border: '1px solid rgba(7,59,76,.07)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 14px 10px',
          background: '#fff',
          borderBottom: '1px solid rgba(7,59,76,.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px 9px',
              borderRadius: 20,
              fontSize: 11,
              fontWeight: 700,
              background: STAGE_BG[col.stage],
              color: STAGE_COLOR[col.stage],
            }}
          >
            {STAGE_LABELS[col.stage]}
          </span>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(7,59,76,.35)' }}>
            {col.count}
          </span>
        </div>
        <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'rgba(7,59,76,.5)' }}>
          {money(col.value)}
          {col.expected_revenue !== col.value && (
            <span style={{ opacity: 0.6, fontSize: 11 }}> · exp {money(col.expected_revenue)}</span>
          )}
        </div>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
          minHeight: 100,
        }}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {col.cards.map((card) => (
            <SortableCard key={card.id} card={card} today={today} />
          ))}
        </SortableContext>
        {col.cards.length === 0 && (
          <div
            style={{
              fontSize: 12,
              color: 'rgba(7,59,76,.2)',
              textAlign: 'center',
              padding: '20px 0',
            }}
          >
            No deals
          </div>
        )}
      </div>

      {/* Add deal */}
      <div style={{ padding: '8px 10px', borderTop: '1px solid rgba(7,59,76,.05)' }}>
        <button
          onClick={() => onAddDeal(col.stage)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            padding: '7px 0',
            background: 'transparent',
            border: '1px dashed rgba(7,59,76,.2)',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            color: 'rgba(7,59,76,.4)',
            cursor: 'pointer',
            fontFamily: 'inherit',
            transition: 'border-color .12s, color .12s',
          }}
          onMouseEnter={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.borderColor = STAGE_COLOR[col.stage]
            ;(e.currentTarget as HTMLButtonElement).style.color = STAGE_COLOR[col.stage]
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(7,59,76,.2)'
            ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(7,59,76,.4)'
          }}
        >
          <Plus size={13} />
          Add deal
        </button>
      </div>
    </div>
  )
}

// ── Pipeline page ─────────────────────────────────────────────────────────────
export default function PipelinePage() {
  const { data, isLoading, isError } = usePipeline()
  const { mutate: updatePosition } = useUpdatePosition()
  const { mutate: createDeal, isPending: creating } = useCreateDeal()
  const today = useToday()

  // optimisticCols holds the arrangement during and after drag until the server confirms
  const [optimisticCols, setOptimisticCols] = useState<PCol[] | null>(null)
  const cols = optimisticCols ?? data?.columns ?? []
  const [activeCard, setActiveCard] = useState<PCard | null>(null)
  const [addStage, setAddStage] = useState<DealStage | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Skeleton height={28} width={180} />
        <Skeleton height={64} />
        <div style={{ display: 'flex', gap: 12 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height={420} width={262} style={{ flexShrink: 0 }} />
          ))}
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return <div style={{ padding: 24, opacity: 0.5 }}>Failed to load pipeline.</div>
  }

  function handleDragStart({ active }: DragStartEvent) {
    const card = cols.flatMap((c) => c.cards).find((c) => c.id === Number(active.id))
    setActiveCard(card ?? null)
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveCard(null)
    if (!over || over.id === active.id) return

    const draggedId = Number(active.id)

    // Find source column
    const srcCol = cols.find((c) => c.cards.some((card) => card.id === draggedId))
    if (!srcCol) return
    const draggedCard = srcCol.cards.find((c) => c.id === draggedId)!

    // Determine destination stage
    const isColDrop = typeof over.id === 'string'
    const destStage = isColDrop
      ? (over.id as string)
      : (cols.find((c) => c.cards.some((card) => card.id === Number(over.id)))?.stage ??
        srcCol.stage)

    // Cards in destination without the dragged card (pre-drop state for position math)
    const destColCards = cols.find((c) => c.stage === destStage)?.cards ?? []
    const destCardsWithout = destColCards.filter((c) => c.id !== draggedId)

    // Insertion index
    let insertIdx: number
    if (isColDrop) {
      insertIdx = destCardsWithout.length // append at end
    } else {
      const overIdx = destCardsWithout.findIndex((c) => c.id === Number(over.id))
      insertIdx = overIdx === -1 ? destCardsWithout.length : overIdx
    }

    // Positions for the backend
    const above_position = insertIdx > 0 ? destCardsWithout[insertIdx - 1].pipeline_position : null
    const below_position =
      insertIdx < destCardsWithout.length ? destCardsWithout[insertIdx].pipeline_position : null

    // Optimistic update
    const movedCard = { ...draggedCard, stage: destStage }
    const newCols = cols.map((col) => {
      if (col.stage === srcCol.stage && col.stage !== destStage) {
        return { ...col, cards: col.cards.filter((c) => c.id !== draggedId) }
      }
      if (col.stage === destStage) {
        const without = col.cards.filter((c) => c.id !== draggedId)
        const newCards = [...without.slice(0, insertIdx), movedCard, ...without.slice(insertIdx)]
        return { ...col, cards: newCards }
      }
      return col
    })
    setOptimisticCols(newCols)

    // Persist; clear optimistic override once server confirms
    updatePosition(
      { dealId: draggedId, stage: destStage, above_position, below_position },
      { onSuccess: () => setOptimisticCols(null) },
    )
  }

  function handleAddDeal(stage: string) {
    setAddStage(stage as DealStage)
  }

  function handleDealFormSubmit(values: DealInput) {
    createDeal(values, { onSuccess: () => setAddStage(null) })
  }

  const totalCols = cols.filter((c) => !['won', 'lost'].includes(c.stage))
  const displayOpenValue = totalCols.reduce((s, c) => s + c.value, 0)
  const displayOpenER = totalCols.reduce((s, c) => s + c.expected_revenue, 0)
  const openCount = totalCols.reduce((s, c) => s + c.count, 0)
  const lateCount = cols.flatMap((c) => c.cards).filter((c) => c.is_late).length

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.3px' }}>Pipeline</h1>
        <div style={{ fontSize: 13, opacity: 0.38, marginTop: 3 }}>
          Drag cards to change stage or reorder within a column
        </div>
      </div>

      {/* Stats strip */}
      <div
        style={{
          display: 'flex',
          gap: 24,
          alignItems: 'center',
          background: '#fff',
          borderRadius: 12,
          padding: '12px 20px',
          marginBottom: 16,
          boxShadow: '0 1px 4px rgba(7,59,76,.06), 0 0 0 1px rgba(7,59,76,.04)',
        }}
      >
        <Stat label="Open Pipeline" value={money(displayOpenValue)} />
        <Divider />
        <Stat label="Expected Revenue" value={money(displayOpenER)} />
        <Divider />
        <Stat label="Open Deals" value={String(openCount)} />
        {lateCount > 0 && (
          <>
            <Divider />
            <Stat label="Late" value={String(lateCount)} alert />
          </>
        )}
      </div>

      {/* Board */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div
          style={{
            display: 'flex',
            gap: 12,
            overflowX: 'auto',
            paddingBottom: 16,
            alignItems: 'flex-start',
          }}
        >
          {cols.map((col) => (
            <Column key={col.stage} col={col} today={today} onAddDeal={handleAddDeal} />
          ))}
        </div>

        <DragOverlay>
          {activeCard ? <CardView card={activeCard} today={today} dragging /> : null}
        </DragOverlay>
      </DndContext>

      {/* Add deal dialog */}
      {addStage !== null && (
        <DealForm
          open
          onClose={() => setAddStage(null)}
          onSubmit={handleDealFormSubmit}
          initialStage={addStage}
          isPending={creating}
        />
      )}
    </div>
  )
}

// ── Small helpers ─────────────────────────────────────────────────────────────
function Stat({ label, value, alert = false }: { label: string; value: string; alert?: boolean }) {
  return (
    <div>
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          opacity: 0.35,
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 17,
          color: alert ? '#EF476F' : 'var(--color-ink)',
        }}
      >
        {value}
      </div>
    </div>
  )
}

function Divider() {
  return <div style={{ width: 1, height: 32, background: 'rgba(7,59,76,.07)', flexShrink: 0 }} />
}
