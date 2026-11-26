'use client'

import { useState } from 'react'

export default function ShareButton({ name }: { name: string }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const url = window.location.href
    const text = `${name} — found it on Adda 🔥`
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text, url })
        return
      } catch {
        /* user cancelled */
      }
    }
    await navigator.clipboard.writeText(`${text} ${url}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button type="button" onClick={share} className="btn-white">
      {copied ? '✅ Link copied' : '📤 Share'}
    </button>
  )
}
