'use client'

import { useState } from 'react'

const LABELS = ['', 'Bekaar 😖', 'Theek-thaak 😐', 'Accha 🙂', 'Badhiya 😋', 'Ekdum Kadak! 🔥']

export default function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            className={`text-4xl leading-none transition-transform hover:scale-125 ${
              n <= shown ? 'text-haldi [-webkit-text-stroke:1.5px_#14110F]' : 'text-ink/15'
            }`}
          >
            ★
          </button>
        ))}
      </div>
      <div className="mt-1 h-5 font-display text-sm font-bold">{LABELS[shown]}</div>
    </div>
  )
}
