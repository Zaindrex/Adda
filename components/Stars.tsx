export default function Stars({
  value,
  count,
  size = 'md',
}: {
  value: number
  count?: number
  size?: 'sm' | 'md' | 'lg'
}) {
  const text = size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-sm' : 'text-lg'
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`relative inline-block leading-none tracking-tight ${text}`} aria-label={`${value} out of 5`}>
        <span className="text-ink/15">★★★★★</span>
        <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-haldi [-webkit-text-stroke:1px_#14110F]" style={{ width: `${pct}%` }}>
          ★★★★★
        </span>
      </span>
      {count !== undefined && (
        <span className={`font-bold ${size === 'sm' ? 'text-xs' : 'text-sm'}`}>
          {count > 0 ? `${value.toFixed(1)} · ${count}` : 'No ratings yet'}
        </span>
      )}
    </span>
  )
}
