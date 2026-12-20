'use client'

import { useRef, useState, type ReactNode } from 'react'

export function StaffSignOut({ children }: { children: ReactNode }) {
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function signOut() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError(false)
    try {
      const response = await fetch('/api/admins/logout', {
        method: 'POST',
        credentials: 'same-origin',
        redirect: 'error',
      })
      if (!response.ok) throw new Error('Staff sign-out failed')
      window.location.replace('/staff')
    } catch {
      busy.current = false
      setPending(false)
      setError(true)
    }
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={signOut}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-[#e0ece3] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bef264] disabled:cursor-wait">
        {children}{pending ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert" className="px-2 pb-2 text-sm text-[#f5dbd6]">Couldn’t sign out. Try again before leaving this device.</p>}
    </div>
  )
}
