'use client'

import { useField, useFormFields } from '@payloadcms/ui'
import type { NumberFieldClientProps } from 'payload'
import { useId, useState } from 'react'

const invalidAmount = -1
const formatError = 'Enter a non-negative amount with up to two decimal places, such as 25000.00.'

function parseAmount(input: string): number | null {
  const text = input.trim()
  if (!text) return null
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(text)) return invalidAmount
  const [whole, cents = ''] = text.replaceAll(',', '').split('.')
  const minor = Number(whole + cents.padEnd(2, '0'))
  return Number.isSafeInteger(minor) ? minor : invalidAmount
}

export function VerifiedPaymentAmount({ path, readOnly }: NumberFieldClientProps) {
  const id = useId()
  const field = useField<number | null>({
    path,
    validate: (value) =>
      value == null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
        ? true
        : formatError,
  })
  const provider = useFormFields(([fields]) => fields.paymentProvider?.value)
  const originalProvider = useFormFields(([fields]) => fields.paymentProvider?.initialValue)
  const reference = useFormFields(([fields]) => fields.paymentReference?.initialValue)
  const paystack = originalProvider === 'paystack' || provider === 'paystack'
  const legacy = originalProvider === 'paystack' && typeof reference === 'string' &&
    reference.length > 0 && !reference.startsWith('NGN-ENR-')
  const [draft, setDraft] = useState<{ text: string; minor: number | null }>()
  const value = field.value
  const storedText = typeof value === 'number' && value >= 0
    ? `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`
    : ''
  const text = draft && draft.minor === value ? draft.text : storedText
  const error = value === invalidAmount ? formatError : field.showError ? field.errorMessage : undefined

  return (
    <div className={`field-type text${error ? ' error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        Verified payment amount ({legacy ? 'GHS' : '₦'})
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        placeholder={paystack ? undefined : '25000.00'}
        readOnly={readOnly || field.disabled || field.formProcessing || paystack}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`}
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          const text = event.currentTarget.value
          const minor = parseAmount(text)
          setDraft({ text, minor })
          field.setValue(minor)
        }}
      />
      <p className="field-description" id={`${id}-help`}>
        {paystack
          ? 'Paystack sets this amount automatically.'
          : 'Enter the exact amount you independently verified, in naira. For example, enter 25000.00 for ₦25,000.00.'}
      </p>
      {error && <p className="field-description" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}
