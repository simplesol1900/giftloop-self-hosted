"use client"

import { useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Badge, card, field, HeroArt, Icon, primary, secondary } from "./visuals"
import type { IconName } from "./visuals"

const levels = [20000, 40000, 80000, 160000, 320000]
const money = (amount: number) => `₦${amount.toLocaleString("en-NG")}`
const names = ["Ada Okafor", "Tunde Bello", "Zainab Musa", "Chidi Eze", "Amara Obi", "Femi Cole", "Ife Adebayo", "Nneka Udo", "Bisi Lawal"]
const initials = (name: string) => name.split(" ").slice(0, 2).map(part => part[0]).join("").toUpperCase()
type Scheme = { id: string; name: string; level: number; slots: (number | null)[]; eligible: boolean; reserves: number[] }
type Tx = { id: string; scheme: string; level: number; state: "Pending" | "Settled" | "Failed"; when: string }
type View = "Overview" | "My schemes" | "Level ladder" | "Matrix explorer" | "Referrals & reserves" | "Financial reports" | "Transactions" | "Admin overview" | "Members" | "Scheme controls" | "Settlement queue" | "Audit log"
type Checkout = { id: string; name: string; level: number; eligible: boolean; mode: "Join" | "Upgrade" }
type Modal = "checkout" | "account" | "updates" | "slot" | "reserve" | "receipt" | null
const seed: Scheme[] = [
  { id: "MX-1042", name: "Emerald Circle", level: 2, slots: [1, 2, 3, null, 4, null], eligible: true, reserves: [7, 8] },
  { id: "MX-1086", name: "Gold Circle", level: 1, slots: [5, null, null, null, null, null], eligible: false, reserves: [6] },
]
const history: Tx[] = [
  { id: "TX-2048", scheme: "Gold Circle", level: 1, state: "Pending", when: "Sample record 01" },
  { id: "TX-2047", scheme: "Emerald Circle", level: 2, state: "Settled", when: "Sample record 02" },
  { id: "TX-2046", scheme: "Emerald Circle", level: 1, state: "Settled", when: "Sample record 03" },
]
const memberNav: [View, IconName][] = [["Overview", "grid"], ["My schemes", "layers"], ["Level ladder", "trend"], ["Matrix explorer", "matrix"], ["Referrals & reserves", "users"], ["Financial reports", "wallet"], ["Transactions", "arrows"]]
const adminNav: [View, IconName][] = [["Admin overview", "grid"], ["Members", "users"], ["Scheme controls", "layers"], ["Settlement queue", "arrows"], ["Audit log", "receipt"]]

function Avatar({ name, gold = false }: { name: string; gold?: boolean }) {
  return <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-extrabold ${gold ? "bg-[#f8ebcd] text-[#785218]" : "bg-[#def2e9] text-[#13624c]"}`}>{initials(name)}</span>
}

function Heading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold tracking-tight text-[#132638]">{title}</h2><p className="mt-0.5 text-sm text-[#4b6070]">{subtitle}</p></div>{action}</div>
}

function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="studio-dialog-title" onCancel={event => { event.preventDefault(); close() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-[#e1e8e7] bg-white p-5 text-[#142739] shadow-2xl backdrop:bg-[#0b1728]/65 sm:p-6">
    <div className="mb-4 flex items-center justify-between gap-4"><h2 id="studio-dialog-title" className="text-xl font-bold">{title}</h2><button type="button" className={secondary + " !px-3"} aria-label="Close dialog" onClick={close}><Icon name="close" size={18} /></button></div>{children}
  </dialog>
}

function Matrix({ scheme, member, onSlot }: { scheme: Scheme; member: string; onSlot: (index: number) => void }) {
  const node = (index: number) => {
    const occupant = scheme.slots[index]
    return <button key={index} onClick={() => onSlot(index)} className={`relative z-10 flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center text-sm font-bold leading-tight focus-visible:outline-emerald-700 sm:px-2 ${occupant === null ? "border-dashed border-[#a9bdb8] bg-[#f7faf9] text-[#4c6270] hover:bg-[#edf5f2]" : "border-[#cce7dc] bg-[#eef8f4] text-[#174c3d] hover:bg-[#ddf1e9]"}`}>
      <span className="text-xs font-bold">{occupant === null ? `0${index + 1}` : initials(names[occupant])}</span><span className="break-words">{occupant === null ? "Open" : names[occupant]}</span>
    </button>
  }
  return <div className="rounded-xl border border-[#e5edeb] bg-[#f9fbfa] px-2 py-4 sm:px-5">
    <div className="relative mx-auto max-w-xl">
      <svg className="pointer-events-none absolute inset-0 size-full text-[#9bbdb2]" viewBox="0 0 400 210" preserveAspectRatio="none" aria-hidden="true"><path d="M200 36V73H100V101m100-28h100v28M100 116v29H50v35m50-35h50v35m150-64v29h-50v35m50-35h50v35" fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg>
      <div className="relative z-10 mx-auto flex min-h-12 w-fit max-w-full items-center gap-2 rounded-xl bg-[#122d39] px-3 py-2 text-sm font-bold text-white"><Avatar name={member} /><span>{member} <span className="font-medium text-[#a7e1ce]">· You</span></span></div>
      <div className="mt-6 grid grid-cols-4 gap-2"><div className="col-span-2 grid grid-cols-2 px-1"><div className="col-span-2 mx-auto w-full max-w-36">{node(0)}</div></div><div className="col-span-2 grid grid-cols-2 px-1"><div className="col-span-2 mx-auto w-full max-w-36">{node(1)}</div></div></div>
      <div className="mt-6 grid grid-cols-4 gap-1.5 sm:gap-2">{[2, 3, 4, 5].map(node)}</div>
    </div>
  </div>
}

export default function Studio() {
  const [view, setView] = useState<View>("Overview")
  const [admin, setAdmin] = useState(false)
  const [menu, setMenu] = useState(false)
  const [member, setMember] = useState(names[0])
  const [schemes, setSchemes] = useState(seed)
  const [selected, setSelected] = useState(seed[0].id)
  const [txs, setTxs] = useState(history)
  const [audit, setAudit] = useState(["Sandbox opened with fictional sample records."])
  const [modal, setModal] = useState<Modal>(null)
  const [checkout, setCheckout] = useState<Checkout>({ id: "", name: "", level: 1, eligible: true, mode: "Join" })
  const [txId, setTxId] = useState("")
  const [slot, setSlot] = useState(0)
  const [reserve, setReserve] = useState(7)
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState("All statuses")
  const [query, setQuery] = useState("")
  const [notice, setNotice] = useState("")
  const [register, setRegister] = useState(false)
  const [profile, setProfile] = useState("")
  const [accountError, setAccountError] = useState("")
  const top = useRef<HTMLHeadingElement>(null)
  const scheme = schemes.find(item => item.id === selected) ?? schemes[0]
  const filled = scheme.slots.filter(item => item !== null).length
  const totalReserves = schemes.reduce((sum, item) => sum + item.reserves.length, 0)
  const collected = txs.filter(tx => tx.state !== "Failed")
  const paid = collected.reduce((sum, tx) => sum + levels[tx.level - 1] * 1.25, 0)
  const pending = collected.filter(tx => tx.state === "Pending")
  const retained = paid / 5
  const receipt = txs.find(tx => tx.id === txId)
  const visibleTxs = txs.filter(tx => (status === "All statuses" || tx.state === status) && `${tx.id} ${tx.scheme}`.toLowerCase().includes(query.toLowerCase().trim()))
  const currentLevel = levels[checkout.level - 1]
  const validCheckout = checkout.eligible && checkout.name.trim().length > 0 && (checkout.mode === "Upgrade" || !schemes.some(item => item.name.toLowerCase() === checkout.name.trim().toLowerCase()))
  const firstOpen = scheme.slots.findIndex((item, index) => item === null && (index < 2 || scheme.slots[index < 4 ? 0 : 1] !== null))
  const canConvert = firstOpen >= 0 && scheme.reserves.includes(reserve) && reserve !== 8 && !scheme.slots.includes(reserve)

  function go(next: View) {
    setView(next); setMenu(false); setQuery(""); setStatus("All statuses")
    requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); window.scrollTo(0, 0) })
  }
  function switchRole() { setAdmin(!admin); go(admin ? "Overview" : "Admin overview") }
  function log(message: string) { setAudit(previous => [message, ...previous]); setNotice(message) }
  function start(level = 1, upgrade = false) {
    setCheckout(upgrade ? { id: scheme.id, name: scheme.name, level: scheme.level + 1, eligible: scheme.eligible, mode: "Upgrade" } : { id: "", name: `Circle ${schemes.length + 1}`, level, eligible: true, mode: "Join" })
    setConsent(false); setModal("checkout")
  }
  function pay(fail = false) {
    if (!validCheckout || !consent) return
    const id = `TX-${2049 + txs.length - history.length}`
    const name = checkout.name.trim()
    setTxs(previous => [{ id, scheme: name, level: checkout.level, state: fail ? "Failed" : "Pending", when: new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date()) }, ...previous])
    if (!fail && checkout.mode === "Join") {
      const newId = `MX-${1100 + schemes.length}`
      setSchemes(previous => [...previous, { id: newId, name, level: checkout.level, eligible: true, slots: Array(6).fill(null), reserves: [] }]); setSelected(newId)
    } else if (!fail) {
      setSchemes(previous => previous.map(item => item.id === checkout.id ? { ...item, level: checkout.level, slots: Array(6).fill(null) } : item))
    }
    log(fail ? `${id}: simulated collection failed. Nothing was collected.` : `${id}: simulated collection received. Beneficiary settlement is pending.`)
    setTxId(id); setModal("receipt")
  }
  function settle(tx: Tx) {
    if (!admin || tx.state !== "Pending" || !schemes.some(item => item.name === tx.scheme && item.eligible)) return
    setTxs(previous => previous.map(item => item.id === tx.id ? { ...item, state: "Settled" } : item))
    log(`${tx.id}: beneficiary transfer marked settled in the sandbox.`)
  }
  function convert() {
    if (!canConvert || !consent) return
    setSchemes(previous => previous.map(item => item.id === scheme.id ? { ...item, slots: item.slots.map((entry, index) => index === firstOpen ? reserve : entry), reserves: item.reserves.filter(entry => entry !== reserve) } : item))
    log(`${names[reserve]} moved from reserve to position ${firstOpen + 1} in ${scheme.name}.`); setModal(null)
  }
  function account(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (register) {
      const name = profile.trim().replace(/\s+/g, " ")
      if (!name || [...names, member].some(entry => entry.toLowerCase() === name.toLowerCase())) { setAccountError("Use a new fictional name. This identity already exists or is empty."); return }
      setMember(name)
    }
    setModal(null); log(register ? "Sandbox display name updated. No account or new member record was created." : "Demo member workspace opened. No credentials were collected.")
    setAdmin(false); go("Overview")
  }

  function selector() {
    return <label className="flex items-center gap-2 text-sm font-bold"><span className="sr-only">Current scheme</span><Icon name="layers" size={17} /><select className={field} value={selected} onChange={event => setSelected(event.target.value)}>{schemes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
  }
  function metric(label: string, value: ReactNode, hint: string, icon: IconName, gold = false) {
    return <div className={`${card} min-w-0 p-4 sm:p-5`}><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-[#465b6d]">{label}</span><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${gold ? "bg-[#fbf0d9] text-[#825619]" : "bg-[#e8f5ef] text-[#12684f]"}`}><Icon name={icon} size={18} /></span></div><p className="mt-2 text-[clamp(1.4rem,2.6vw,2rem)] leading-tight font-bold tracking-tight tabular-nums">{value}</p><p className="mt-1.5 text-sm text-[#4b6070]">{hint}</p></div>
  }
  function matrixCard() {
    return <section className={`${card} min-w-0 p-4 sm:p-5`}><Heading title="Matrix snapshot" subtitle={`${scheme.name} · Level ${scheme.level} · ${filled} of 6 filled`} action={selector()} /><Matrix scheme={scheme} member={member} onSlot={index => { setSlot(index); setModal("slot") }} /><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-2"><Badge>Filled</Badge><Badge tone="slate">Open</Badge></div>{view !== "Matrix explorer" && <button className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#08634e] hover:underline" onClick={() => go("Matrix explorer")}>Open matrix <Icon name="arrow" size={16} /></button>}</div></section>
  }
  function activity() {
    return <section className={`${card} min-w-0 p-4 sm:p-5`}><Heading title="Recent activity" subtitle="Collections and settlements" /><div className="divide-y divide-[#e8efed]">{txs.slice(0, 3).map(tx => <button key={tx.id} className="flex min-h-16 w-full items-center gap-3 py-2 text-left hover:bg-[#f5faf8]" onClick={() => { setTxId(tx.id); setModal("receipt") }}><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#eef4f4] text-[#3b5b66]"><Icon name={tx.state === "Pending" ? "clock" : tx.state === "Settled" ? "check" : "info"} size={17} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{tx.scheme}</span><span className="block text-sm text-[#4b6070]">Level {tx.level} · {tx.state}</span></span><strong className="text-sm tabular-nums">{money(levels[tx.level - 1] * 1.25)}</strong></button>)}</div><button className={`${secondary} mt-4 w-full`} onClick={() => go("Transactions")}>View transactions <Icon name="arrow" size={16} /></button></section>
  }
  function transactions(settlement = false) {
    const display = visibleTxs.filter(tx => !settlement || tx.state === "Pending")
    return <section className={`${card} p-4 sm:p-6`}><Heading title={settlement ? "Pending beneficiary transfers" : "Transaction history"} subtitle="Collection and beneficiary settlement are tracked separately." />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto]"><label><span className="sr-only">Search transactions</span><input className={field} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by reference or scheme" /></label>{!settlement && <label><span className="sr-only">Filter by settlement status</span><select className={field} value={status} onChange={event => setStatus(event.target.value)}>{["All statuses", "Pending", "Settled", "Failed"].map(value => <option key={value}>{value}</option>)}</select></label>}</div>
      <div className="divide-y divide-[#e2ebe8]">{display.length === 0 && <p className="py-5 text-sm text-[#4b6070]">No transactions match this view.</p>}{display.map(tx => <div key={tx.id} className="grid items-center gap-2 py-3 sm:grid-cols-[1.25fr_1fr_1fr_auto]"><div><div className="font-bold">{tx.scheme} · L{tx.level}</div><p className="text-sm text-[#4b6070]">{tx.id} · {tx.when}</p></div><p className="text-sm"><strong>{money(tx.state === "Failed" ? 0 : levels[tx.level - 1] * 1.25)}</strong> collected</p><div><Badge tone={tx.state === "Settled" ? "green" : tx.state === "Pending" ? "gold" : "slate"}>{tx.state === "Failed" ? "Collection failed" : `Transfer ${tx.state.toLowerCase()}`}</Badge></div><button className={secondary} onClick={() => { setTxId(tx.id); setModal("receipt") }}>Details <Icon name="chevron" size={16} /></button></div>)}</div>
    </section>
  }

  return <div className="min-h-screen bg-[#f3f7f6] text-[#142739] [&_button:focus-visible]:outline-[#208568] [&_input:focus-visible]:outline-[#208568] [&_select:focus-visible]:outline-[#208568]">
    <div className="mx-auto grid min-h-screen max-w-[1920px] lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className={`${menu ? "block" : "hidden"} bg-[#101f31] px-4 pb-5 text-[#d0dce7] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto`}>
        <div className="flex items-center gap-3 px-2 pt-6 pb-7"><span className="grid size-10 place-items-center rounded-xl bg-[#a9edcf] text-[#10382d]"><Icon name="layers" size={23} /></span><div><div className="text-xl leading-6 font-bold tracking-tight text-white">Giftloop<span className="text-[#a9edcf]">.</span></div><div className="text-xs font-bold tracking-[.19em] text-[#b7c9d8] uppercase">Matrix Studio</div></div></div>
        <div className="mx-1 mb-7 flex items-center gap-2.5 rounded-xl border border-[#304357] bg-[#192c40] px-3 py-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#254b48] text-[#a9edcf]"><Icon name={admin ? "shield" : "person"} size={17} /></span><div><p className="text-sm font-bold text-white">{admin ? "Admin sandbox" : "Member sandbox"}</p><p className="text-xs text-[#c0cdd9]">Five-level prototype</p></div></div>
        <nav aria-label={admin ? "Demo administrator navigation" : "Demo member navigation"} className="space-y-1">
          <p className="mb-2 px-3 text-xs font-bold tracking-[.15em] text-[#a8bbcc] uppercase">Workspace</p>
          {(admin ? adminNav : memberNav).map(([label, icon], index) => <div key={label}>{!admin && index === 5 && <p className="mt-5 mb-2 px-3 text-xs font-bold tracking-[.15em] text-[#a8bbcc] uppercase">Finance</p>}<button aria-current={view === label ? "page" : undefined} onClick={() => go(label)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-bold ${view === label ? "bg-[#22463f] text-[#b9f5d9]" : "text-[#dae5ee] hover:bg-[#20364b]"}`}><Icon name={icon} size={18} />{label}{view === label && <span className="ml-auto size-1.5 rounded-full bg-[#9de2c3]" />}</button></div>)}
        </nav>
        <div className="mt-auto pt-6"><button onClick={switchRole} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-[#3b5065] px-3 py-2 text-left text-sm font-bold text-white hover:bg-[#20364b]"><Icon name="arrows" size={17} />{admin ? "Member preview" : "Admin preview"}<span className="ml-auto"><Icon name="chevron" size={15} /></span></button><p className="mt-3 px-1 text-xs text-[#b9cbd9]">Demo only · No real transactions</p></div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-[69px] items-center justify-between gap-2 border-b border-[#e2ebe8] bg-white px-3 sm:px-6 xl:px-8">
          <div className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-[#4b6070]"><button className={`${secondary} !px-2.5 lg:hidden`} aria-expanded={menu} aria-label={menu ? "Close navigation" : "Open navigation"} onClick={() => setMenu(!menu)}><Icon name={menu ? "close" : "menu"} size={19} /></button><span className="hidden sm:inline">Workspace</span><span className="hidden sm:inline"><Icon name="chevron" size={14} /></span><span className="text-[#142739]">{view}</span></div>
          <div className="flex items-center gap-1 sm:gap-3"><span className="hidden sm:inline-flex"><Badge tone="gold">Prototype mode</Badge></span><button className="grid size-11 place-items-center rounded-lg text-[#3e5566] hover:bg-[#f0f6f4]" aria-label="Demo notifications" onClick={() => setModal("updates")}><Icon name="bell" size={19} /></button><button className="flex min-h-11 items-center gap-2 rounded-lg px-1.5 text-left hover:bg-[#f0f6f4]" aria-label="Demo account options" onClick={() => { setRegister(false); setAccountError(""); setModal("account") }}><Avatar name={admin ? "Demo Admin" : member} /><span className="hidden text-sm font-bold md:inline">{admin ? "Demo Admin" : member}</span><span className="hidden sm:inline"><Icon name="down" size={15} /></span></button></div>
        </header>
        <main className="mx-auto max-w-[1440px] space-y-5 px-3 py-5 sm:px-6 sm:py-6 xl:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="mb-1 text-xs font-extrabold tracking-[.18em] text-[#14624e] uppercase">{admin ? "Administrator preview" : "Member workspace"}</p><h1 ref={top} tabIndex={-1} className="text-[clamp(1.65rem,3vw,2.25rem)] leading-tight font-bold tracking-[-.04em]">{view === "Overview" ? "Dashboard overview" : view}</h1><p className="mt-1 text-sm text-[#4b6070]">{admin ? "Manage fictional records and review simulated settlements." : view === "Overview" ? "A clear view of your schemes, matrix progress and activity." : "Five-level sandbox · Changes reset when you reload."}</p></div>
            {!admin && <button className={primary} onClick={() => start()}><Icon name="plus" size={18} /> Join a scheme</button>}
          </div>
          {notice && <p role="status" className="rounded-xl border border-[#cce7db] bg-[#e9f7f0] px-4 py-3 text-sm font-semibold text-[#145641]">{notice}</p>}
          {view === "Overview" && <>
            <section className="relative isolate min-h-56 overflow-hidden rounded-2xl bg-[#112638] px-5 py-6 text-white sm:px-8">
              <HeroArt /><div className="relative max-w-[29rem]"><span className="inline-flex items-center gap-2 rounded-full border border-[#527b70] bg-[#233f44] px-3 py-1.5 text-xs font-bold tracking-[.13em] text-[#c4f5df] uppercase"><span className="size-1.5 rounded-full bg-[#b7f3d8]" /> Five-level sandbox</span><h2 className="mt-3 text-[clamp(1.8rem,3.3vw,2.8rem)] leading-[1.06] font-bold tracking-[-.045em]">Welcome back, {member.split(" ")[0]}.</h2><p className="mt-3 max-w-88 text-sm leading-relaxed text-[#d1e0eb]">Explore independent schemes, see where you sit in the matrix, and follow every simulated payment.</p><button className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#acebcf] px-4 text-sm font-bold text-[#103b2d] hover:bg-[#c9f8e3]" onClick={() => go("My schemes")}>Explore my schemes <Icon name="arrow" size={17} /></button></div>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">{metric("Active schemes", schemes.length, "One member identity", "layers")}{metric("Demo collections", money(paid), "Across all schemes", "wallet")}{metric("Reserve members", totalReserves, "Across all reserve lists", "users", true)}{metric("Pending settlements", pending.length, "Beneficiary transfers", "clock", true)}</div>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">{matrixCard()}{activity()}</div>
          </>}
          {(view === "My schemes" || view === "Scheme controls") && <div className="grid gap-4 md:grid-cols-2">{schemes.map(item => <section key={item.id} className={`${card} p-5`}><div className="flex flex-wrap items-start justify-between gap-2"><span className="grid size-11 place-items-center rounded-xl bg-[#e5f5ee] text-[#14624e]"><Icon name="layers" /></span><Badge tone={item.eligible ? "green" : "gold"}>{item.eligible ? "Beneficiary eligible" : "Eligibility review"}</Badge></div><h2 className="mt-4 text-xl font-bold">{item.name}</h2><p className="mt-1 text-sm text-[#4b6070]">{item.id} · Level {item.level} · {item.slots.filter(entry => entry !== null).length}/6 positions filled</p><p className="mt-3 text-sm text-[#4b6070]">{item.reserves.length} reserve members · {money(levels[item.level - 1] * 1.25)} level total</p><button className={`${secondary} mt-4`} onClick={() => { if (admin) { setSchemes(previous => previous.map(entry => entry.id === item.id ? { ...entry, eligible: !entry.eligible } : entry)); log(`${item.name}: beneficiary eligibility ${item.eligible ? "paused" : "confirmed"}.`) } else { setSelected(item.id); go("Matrix explorer") } }}>{admin ? item.eligible ? "Pause eligibility" : "Confirm eligibility" : "View matrix"} <Icon name="arrow" size={16} /></button></section>)}</div>}
          {view === "Level ladder" && <><section className={`${card} p-5`}><Heading title="Five levels, direct entry" subtitle="Pick any starting level. One central checkout collects the full total." /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{levels.map((participation, index) => <article key={participation} className="rounded-xl border border-[#dbe8e3] bg-[#f7faf9] p-4"><Badge tone={index === 4 ? "gold" : "green"}>Level {index + 1}</Badge><p className="my-3 text-2xl font-bold tracking-tight">{money(participation * 1.25)}</p><p className="text-sm text-[#465b6d]">{money(participation)} participation</p><p className="text-sm text-[#465b6d]">{money(participation / 4)} admin fee</p><button className={`${secondary} mt-4 w-full`} onClick={() => start(index + 1)}>Select level {index + 1}</button></article>)}</div></section><section className={`${card} p-5`}><Heading title="Upgrade an existing scheme" subtitle="Advance one level in the selected scheme without creating a new identity." action={selector()} /><p className="mb-3 text-sm text-[#465b6d]">{scheme.name} is at Level {scheme.level}. An upgrade starts an empty matrix at the next level in this demo.</p><button className={primary} disabled={scheme.level === 5} onClick={() => start(1, true)}>{scheme.level === 5 ? "Level 5 · Highest level" : `Review Level ${scheme.level + 1} upgrade`}</button></section></>}
          {view === "Matrix explorer" && <>{matrixCard()}<section className={`${card} p-5`}><Heading title="Illustrative matrix allocation" subtitle="This example is separate from the central checkout fee split." /><p className="max-w-3xl text-sm leading-relaxed text-[#465b6d]">Four hypothetical qualifying second-row payments of ₦10,000 total ₦40,000. A sample 50/50 allocation would show ₦20,000 earnings and ₦20,000 towards an upgrade. This is not a verified payout rule and does not change any balance. Recruitment alone does not qualify as compensation; payouts would require an approved product or service model.</p></section></>}
          {view === "Referrals & reserves" && <div className="grid gap-4 xl:grid-cols-2">
            <section className={`${card} p-5`}><Heading title="Direct placements" subtitle={`${scheme.name} · First row`} action={selector()} />{scheme.slots.slice(0, 2).map((entry, index) => <div key={index} className="flex items-center gap-3 border-t border-[#e2ebe8] py-3">{entry === null ? <Icon name="person" /> : <Avatar name={names[entry]} />}<strong className="text-sm">{entry === null ? `Position ${index + 1} is open` : names[entry]}</strong></div>)}</section>
            <section className={`${card} p-5`}><Heading title="Reserve queue" subtitle="Conversion requires eligibility, an open position and recorded consent." />{!scheme.reserves.length && <p className="text-sm text-[#4b6070]">No reserve members in this scheme.</p>}{scheme.reserves.map(entry => <div key={entry} className="flex flex-wrap items-center gap-2 border-t border-[#e2ebe8] py-3"><Avatar name={names[entry]} gold /><strong className="mr-auto text-sm">{names[entry]}</strong><Badge tone={entry === 8 ? "gold" : "green"}>{entry === 8 ? "Review needed" : "Eligible"}</Badge><button className={secondary} onClick={() => { setReserve(entry); setConsent(false); setModal("reserve") }}>Review</button></div>)}</section>
          </div>}
          {(view === "Financial reports" || view === "Admin overview") && <><div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{metric("Collected", money(paid), "Successful demo collections", "wallet")}{metric("Admin fee retained", money(retained), "Kept in central account", "shield", true)}{metric("Transfer pending", money(pending.reduce((sum, tx) => sum + levels[tx.level - 1], 0)), "Not yet settled", "clock", true)}{metric("Transfer settled", money(collected.filter(tx => tx.state === "Settled").reduce((sum, tx) => sum + levels[tx.level - 1], 0)), "Simulated beneficiary payments", "check")}</div><section className={`${card} p-5`}><Heading title="Collection breakdown" subtitle="Successful collections by entry level, including admin fees." /><div className="space-y-3">{levels.map((amount, index) => { const total = collected.filter(tx => tx.level === index + 1).length * amount * 1.25; return <div key={amount} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm"><strong>L{index + 1}</strong><progress aria-label={`Level ${index + 1} share of collections`} value={total} max={paid || 1} className="h-2 w-full overflow-hidden rounded-full bg-[#e7f0ed] [&::-moz-progress-bar]:bg-[#087458] [&::-webkit-progress-bar]:bg-[#e7f0ed] [&::-webkit-progress-value]:bg-[#087458]" /><strong>{money(total)}</strong></div> })}</div></section>{transactions(admin)}</>}
          {view === "Transactions" && transactions()}
          {view === "Settlement queue" && transactions(true)}
          {view === "Members" && <section className={`${card} p-5`}><Heading title="Fictional member directory" subtitle="One identity per member, independent of scheme participation." /><label className="mb-4 block"><span className="sr-only">Search demo members</span><input className={field} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search member names" /></label>{[member, ...names.slice(1)].filter(name => name.toLowerCase().includes(query.trim().toLowerCase())).map(name => <div key={name} className="flex items-center gap-3 border-t border-[#e2ebe8] py-3"><Avatar name={name} /><strong className="text-sm">{name}</strong>{name === member && <Badge>{schemes.length} schemes</Badge>}</div>)}{![member, ...names.slice(1)].some(name => name.toLowerCase().includes(query.trim().toLowerCase())) && <p className="text-sm text-[#4b6070]">No matching members.</p>}</section>}
          {view === "Audit log" && <section className={`${card} p-5`}><Heading title="Sandbox audit log" subtitle="Events from this browser session only." /><ul className="divide-y divide-[#e2ebe8]">{audit.map((entry, index) => <li key={`${index}-${entry}`} className="flex gap-3 py-3 text-sm"><Icon name="clock" size={18} />{entry}</li>)}</ul></section>}
          <footer className="flex flex-wrap items-center gap-2 border-t border-[#dce7e4] py-4 text-sm text-[#4b6070]"><Icon name="info" size={17} /><span>Fictional data. No live payments, account access, or saved changes.</span></footer>
        </main>
      </div>
    </div>
    {modal === "checkout" && <Dialog title={checkout.mode === "Join" ? "Central checkout" : "Review level upgrade"} close={() => setModal(null)}>
      <p className="mb-4 text-sm text-[#465b6d]">One simulated payment to the central system. No money is collected by this prototype.</p>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold">Scheme name<input className={`${field} mt-1`} value={checkout.name} maxLength={36} readOnly={checkout.mode === "Upgrade"} onChange={event => setCheckout({ ...checkout, name: event.target.value })} /></label><label className="text-sm font-bold">Entry level<select className={`${field} mt-1`} disabled={checkout.mode === "Upgrade"} value={checkout.level} onChange={event => setCheckout({ ...checkout, level: Number(event.target.value) })}>{levels.map((_, index) => <option value={index + 1} key={index}>Level {index + 1}</option>)}</select></label></div>
      <label className="mt-3 block text-sm font-bold">Beneficiary eligibility<select className={`${field} mt-1`} value={checkout.eligible ? "eligible" : "blocked"} disabled={checkout.mode === "Upgrade"} onChange={event => { setConsent(false); setCheckout({ ...checkout, eligible: event.target.value === "eligible" }) }}><option value="eligible">Confirmed · Tunde Bello (demo)</option><option value="blocked">No eligible beneficiary</option></select></label>
      <dl className="my-4 space-y-2 rounded-xl bg-[#f1f7f5] p-4 text-sm"><div className="flex justify-between gap-2"><dt>Participation · beneficiary transfer</dt><dd className="font-bold">{money(currentLevel)}</dd></div><div className="flex justify-between gap-2"><dt>Admin fee · retained centrally</dt><dd className="font-bold">{money(currentLevel / 4)}</dd></div><div className="flex justify-between gap-2 border-t border-[#ceded9] pt-2 font-bold"><dt>Total single checkout</dt><dd>{money(currentLevel * 1.25)}</dd></div></dl>
      {!checkout.eligible && <p role="status" className="mb-3 rounded-lg bg-[#fff1d0] p-3 text-sm font-bold text-[#795011]">Checkout blocked. Confirm an eligible beneficiary before collecting payment.</p>}
      {checkout.mode === "Join" && schemes.some(item => item.name.toLowerCase() === checkout.name.trim().toLowerCase()) && <p className="mb-3 text-sm font-bold text-[#795011]">A scheme already uses that name.</p>}
      <label className="mb-3 flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5 shrink-0 accent-[#08634e]" checked={consent} onChange={event => setConsent(event.target.checked)} /> I confirm this is a fictional checkout.</label>
      <div className="flex flex-wrap gap-2"><button className={primary} disabled={!validCheckout || !consent} onClick={() => pay()}>Simulate payment</button><button className={secondary + " disabled:cursor-not-allowed disabled:opacity-60"} disabled={!validCheckout || !consent} onClick={() => pay(true)}>Simulate failure</button></div>
    </Dialog>}
    {modal === "receipt" && receipt && <Dialog title={receipt.state === "Failed" ? "Collection failed" : "Payment and settlement"} close={() => setModal(null)}>
      <p className="mb-3 text-sm text-[#465b6d]">{receipt.id} · {receipt.scheme} · Level {receipt.level}</p><Badge tone={receipt.state === "Settled" ? "green" : receipt.state === "Failed" ? "slate" : "gold"}>{receipt.state === "Failed" ? "No funds collected" : "Collection received"}</Badge>
      <dl className="my-4 space-y-3 rounded-xl bg-[#f1f7f5] p-4 text-sm"><div className="flex justify-between gap-2"><dt>Received centrally</dt><dd className="font-bold">{money(receipt.state === "Failed" ? 0 : levels[receipt.level - 1] * 1.25)}</dd></div><div className="flex justify-between gap-2"><dt>Admin fee retained</dt><dd className="font-bold">{money(receipt.state === "Failed" ? 0 : levels[receipt.level - 1] / 4)}</dd></div><div className="flex justify-between gap-2"><dt>Beneficiary transfer · {receipt.state === "Failed" ? "not initiated" : receipt.state.toLowerCase()}</dt><dd className="font-bold">{money(receipt.state === "Failed" ? 0 : levels[receipt.level - 1])}</dd></div></dl>
      {admin && receipt.state === "Pending" && <><button className={primary} disabled={!schemes.some(item => item.name === receipt.scheme && item.eligible)} onClick={() => settle(receipt)}>Mark simulated transfer settled</button>{!schemes.some(item => item.name === receipt.scheme && item.eligible) && <p className="mt-2 text-sm text-[#795011]">Confirm eligibility in Scheme controls before settling.</p>}</>}
      {!admin && <button className={secondary} onClick={() => { setModal(null); go("Transactions") }}>View transaction history <Icon name="arrow" size={16} /></button>}
    </Dialog>}
    {modal === "slot" && <Dialog title={`Matrix position ${slot + 1}`} close={() => setModal(null)}><p className="mb-3 text-sm text-[#465b6d]">{scheme.name} · Level {scheme.level} · Row {slot < 2 ? 1 : 2}</p>{scheme.slots[slot] === null ? <p className="text-sm">This position is open. A reserve transfer can be reviewed from the reserve queue.</p> : <div className="flex items-center gap-3"><Avatar name={names[scheme.slots[slot]!]} /><strong>{names[scheme.slots[slot]!]}</strong><Badge>Placed</Badge></div>}<button className={`${secondary} mt-4`} onClick={() => { setModal(null); go("Referrals & reserves") }}>View reserve queue</button></Dialog>}
    {modal === "reserve" && <Dialog title="Review reserve conversion" close={() => setModal(null)}><p className="mb-3 text-sm">{names[reserve]} · {scheme.name}</p><p className="rounded-xl bg-[#f1f7f5] p-3 text-sm">{canConvert ? `Eligible for open position ${firstOpen + 1}. This places the same member identity into the matrix.` : reserve === 8 ? "Eligibility has not been confirmed. Transfer is blocked." : "No eligible open position is available."}</p><label className="my-3 flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={consent} disabled={!canConvert} onChange={event => setConsent(event.target.checked)} className="size-5 shrink-0 accent-[#08634e]" /> Confirm the fictional member has consented to this placement.</label><button className={primary} disabled={!consent || !canConvert} onClick={convert}>Confirm conversion</button></Dialog>}
    {modal === "account" && <Dialog title={register ? "Registration preview" : "Demo sign-in"} close={() => setModal(null)}><p className="mb-3 text-sm text-[#465b6d]">No credentials or personal information are needed. This is separate from Giftloop member and staff sign-in.</p><form onSubmit={account}>{register ? <label className="block text-sm font-bold">Fictional display name<input className={`${field} mt-1`} value={profile} onChange={event => { setProfile(event.target.value); setAccountError("") }} required maxLength={36} /></label> : <div className="flex items-center gap-2 rounded-xl bg-[#eef7f3] p-3"><Avatar name={member} /><strong>{member}</strong></div>}{accountError && <p role="alert" className="mt-2 text-sm text-[#795011]">{accountError}</p>}<div className="mt-4 flex flex-wrap gap-2"><button className={primary}>{register ? "Preview registration" : "Continue as demo member"}</button><button type="button" className={secondary} onClick={() => { setRegister(!register); setAccountError("") }}>{register ? "Back to sign-in" : "Try registration"}</button></div></form></Dialog>}
    {modal === "updates" && <Dialog title="Demo notifications" close={() => setModal(null)}><ul className="divide-y divide-[#e2ebe8]">{audit.slice(0, 5).map((entry, index) => <li key={`${index}-${entry}`} className="flex gap-3 py-3 text-sm"><Icon name="bell" size={17} />{entry}</li>)}</ul></Dialog>}
  </div>
}
