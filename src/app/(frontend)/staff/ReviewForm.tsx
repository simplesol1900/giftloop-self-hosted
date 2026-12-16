'use client'

import { useRouter } from 'next/navigation'
import { useActionState } from 'react'
import { reviewStaffRecord } from './actions'

const input = 'mt-1 block min-h-11 w-full rounded-lg border border-[#748a79] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#427038]'
const button = 'min-h-11 rounded-lg bg-[#174630] px-4 text-sm font-bold text-white hover:bg-[#235b40] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#427038] disabled:cursor-wait disabled:bg-[#496658]'

export function ReviewForm({ id, revision, reference, mode }: {
  id: string
  revision: string
  reference: string
  mode: 'transfer' | 'cycle'
}) {
  const router = useRouter()
  const [result, submit, pending] = useActionState(async (_previous: Awaited<ReturnType<typeof reviewStaffRecord>> | null, form: FormData) => {
    const next = await reviewStaffRecord(form)
    if (next.ok) router.refresh()
    return next
  }, null)
  const transfer = mode === 'transfer'
  return (
    <details className="text-sm">
      <summary className="flex min-h-11 w-fit cursor-pointer items-center rounded-lg px-2 font-bold text-[#254d36] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#427038]">
        {transfer ? 'Verify bank transfer' : 'Review cycle'} <span className="sr-only">{reference}</span>
      </summary>
      <form action={submit} className="mt-1 rounded-xl border border-[#ccd9cd] bg-white p-4">
        <input type="hidden" name="recordId" value={id} />
        <input type="hidden" name="revision" value={revision} />
        {transfer && <input type="hidden" name="intent" value="confirm-transfer" />}
        <fieldset disabled={pending || result?.ok} className="grid gap-3">
          <legend className="mb-2 font-bold">{transfer ? 'Confirm a settled transfer' : 'Record a cycle decision'}</legend>
          {transfer ? (
            <>
              <p className="text-[#43594d]">Check the transfer in your bank records first. This activates the enrolled package and does not charge the member.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>Bank transfer reference<input className={input} name="bankReference" required minLength={4} maxLength={100} autoComplete="off" /></label>
                <label>Amount received (₦)<input className={input} name="amountNaira" inputMode="decimal" placeholder="10000.00" required maxLength={15} /></label>
              </div>
              <div><button className={button}>{pending ? 'Saving…' : 'Confirm payment and activate package'}</button></div>
            </>
          ) : (
            <>
              <p className="text-[#43594d]">Approval records the configured reward allocations. A review note is required for rejection.</p>
              <label>Review note<textarea className={input} name="reviewNote" rows={2} maxLength={500} /></label>
              <div className="flex flex-wrap gap-2">
                <button name="intent" value="approve-cycle" className={button}>{pending ? 'Saving…' : 'Approve cycle'}</button>
                <button name="intent" value="reject-cycle" className="min-h-11 rounded-lg border border-[#a97063] px-4 font-bold text-[#812b20] hover:bg-[#fff0ed] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#812b20]">Reject cycle</button>
              </div>
            </>
          )}
        </fieldset>
        {result && <p role={result.ok ? 'status' : 'alert'} className={`mt-3 font-semibold ${result.ok ? 'text-[#254d36]' : 'text-[#812b20]'}`}>{result.message}</p>}
      </form>
    </details>
  )
}
