import Link from 'next/link'

export default function AppBrand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3" aria-label="Giftloop home">
      <span
        className={`inline-flex h-8 w-8 rotate-45 items-center justify-center rounded-[5px] ${
          dark ? 'bg-emerald-900' : 'bg-lime-300'
        }`}
        aria-hidden="true"
      >
        <span className={`h-2 w-2 rounded-[2px] ${dark ? 'bg-lime-300' : 'bg-[#071b14]'}`} />
      </span>
      <span className="text-lg font-bold tracking-[-0.03em]">giftloop</span>
    </Link>
  )
}
