'use client'

import { useRef } from 'react'

export function UpgradeConfirmation({ packageName, amount }: { packageName: string; amount: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const button = 'min-h-11 rounded-full px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700'
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} className={`${button} mt-4 bg-[#0b3b2d] text-white`}>Request upgrade</button>
      <dialog ref={dialog} aria-labelledby="upgrade-title" aria-describedby="upgrade-description" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-[#102019] shadow-xl backdrop:bg-black/55">
        <h3 id="upgrade-title" className="text-xl font-semibold">Confirm your upgrade</h3>
        <p id="upgrade-description" className="mt-2 text-sm leading-6 text-[#43594d]">Request {packageName} for {amount}? This submits an enrollment request. It does not charge you or change your current package.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button autoFocus type="button" onClick={() => dialog.current?.close()} className={`${button} border border-[#b4c9af]`}>Go back</button>
          <button type="submit" className={`${button} bg-[#0b3b2d] text-white`}>Confirm upgrade</button>
        </div>
      </dialog>
    </>
  )
}
