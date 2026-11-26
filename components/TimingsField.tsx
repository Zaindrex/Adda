'use client'

import { PERIODS, h12 } from '@/lib/timings'

// One clean row: [Khulta hai ▾] → [Band hota hai ▾]  + 24-hours toggle.
// Each dropdown is grouped Subah / Dopahar / Shaam / Raat, every 30 minutes.
const pad = (n: number) => String(n).padStart(2, '0')

function TimeSelect({ value, onChange, placeholder, disabled }: { value: string; onChange: (v: string) => void; placeholder: string; disabled: boolean }) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`input appearance-none bg-[length:12px] bg-[right_10px_center] bg-no-repeat px-2.5 pr-7 text-sm font-bold sm:px-3 sm:pr-9 sm:text-base disabled:opacity-40 ${value ? '' : 'text-ink/50'}`}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2314110F' stroke-width='2.5' fill='none'/%3E%3C/svg%3E\")" }}
    >
      <option value="">{placeholder}</option>
      {PERIODS.map((p) => (
        <optgroup key={p.k} label={`${p.emoji} ${p.l}`}>
          {p.hours.flatMap((h) =>
            ['00', '30'].map((m) => (
              <option key={`${h}:${m}`} value={`${pad(h)}:${m}`}>
                {p.l} {h12(h)}
                {m === '30' ? ':30' : ''}
              </option>
            )),
          )}
        </optgroup>
      ))}
    </select>
  )
}

export default function TimingsField({
  open,
  close,
  allDay,
  onOpen,
  onClose,
  onAllDay,
}: {
  open: string
  close: string
  allDay: boolean
  onOpen: (v: string) => void
  onClose: (v: string) => void
  onAllDay: (v: boolean) => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label mb-0">Timings 🕒</span>
        <label className="flex cursor-pointer select-none items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={allDay} onChange={(e) => onAllDay(e.target.checked)} className="h-4 w-4 accent-masala" />
          24 ghante khula
        </label>
      </div>
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div className="relative">
          <span className="pointer-events-none absolute -top-2 left-3 bg-white px-1 text-[10px] font-extrabold uppercase tracking-wide">Khulta</span>
          <TimeSelect value={allDay ? '' : open} onChange={onOpen} placeholder={allDay ? '—' : 'Khulta hai'} disabled={allDay} />
        </div>
        <span className="hidden font-display text-lg font-extrabold sm:block">→</span>
        <div className="relative">
          <span className="pointer-events-none absolute -top-2 left-3 bg-white px-1 text-[10px] font-extrabold uppercase tracking-wide">Band</span>
          <TimeSelect value={allDay ? '' : close} onChange={onClose} placeholder={allDay ? '—' : 'Band hota hai'} disabled={allDay} />
        </div>
      </div>
    </div>
  )
}
