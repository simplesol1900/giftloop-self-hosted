'use client'

import { useField } from '@payloadcms/ui'
import type { NumberFieldClientProps } from 'payload'
import { useId, useState } from 'react'
import { formatProgrammeAmount, NAIRA_PER_PROGRAMME_UNIT, programmeToKobo } from '@/lib/naira'

const invalid = -1
const amountError = 'Enter an amount in naira with up to two decimal places, such as 25000.00.'
const koboPerUnit = NAIRA_PER_PROGRAMME_UNIT * 100

export function PackageNairaCell({ cellData }: { cellData?: unknown }) {
  return typeof cellData === 'number' && Number.isFinite(cellData)
    ? <span>{formatProgrammeAmount(cellData)}</span>
    : <span>—</span>
}

export function PackageNairaField({ path, readOnly, field }: NumberFieldClientProps) {
  const id = useId()
  const state = useField<number | null>({
    path,
    validate: (value) => value == null
      ? (field.required ? 'Enter an amount in naira.' : true)
      : (typeof value === 'number' && value >= 0 && Number.isSafeInteger(programmeToKobo(value)) ? true : amountError),
  })
  const [draft, setDraft] = useState<{ text: string; units: number | null }>()
  const kobo = typeof state.value === 'number' && state.value >= 0 ? programmeToKobo(state.value) : null
  const storedText = kobo == null ? '' : `${Math.floor(kobo / 100)}.${String(kobo % 100).padStart(2, '0')}`
  const text = draft && draft.units === state.value ? draft.text : storedText
  const error = state.value === invalid ? amountError : state.showError ? state.errorMessage : undefined

  return (
    <div className={`field-type text${error ? ' error' : ''}`}>
      <label className="field-label" htmlFor={id}>{typeof field.label === 'string' ? field.label : 'Amount (₦)'}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        required={field.required}
        readOnly={readOnly || state.disabled || state.formProcessing}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`}
        onChange={({ currentTarget }) => {
          const text = currentTarget.value
          const trimmed = text.trim()
          const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(trimmed)
          const amount = match ? Number(match[1].replaceAll(',', '') + (match[2] ?? '').padEnd(2, '0')) : NaN
          const units = !trimmed ? null : Number.isSafeInteger(amount) ? amount / koboPerUnit : invalid
          setDraft({ text, units })
          state.setValue(units)
        }}
      />
      <p id={`${id}-help`} className="field-description">Enter naira, without the currency symbol. For example, enter 25,000.00 for ₦25,000.00.</p>
      {error && <p id={`${id}-error`} className="field-description" role="alert">{error}</p>}
    </div>
  )
}
