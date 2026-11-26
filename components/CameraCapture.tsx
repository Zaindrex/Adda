'use client'

import { useEffect, useRef, useState } from 'react'

// Live camera only: the photo must be clicked right now, not picked from the gallery.
export default function CameraCapture({ onCapture }: { onCapture: (blob: Blob | null) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [state, setState] = useState<'idle' | 'starting' | 'live' | 'captured' | 'error'>('idle')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [flash, setFlash] = useState(false)

  function stop() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  useEffect(() => () => stop(), [])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  useEffect(() => {
    if ((state === 'live' || state === 'starting') && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [state])

  async function start(f: 'environment' | 'user' = facing) {
    stop()
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('error')
      setError('This browser cannot open the camera. Use Chrome or Safari (the site must be on https).')
      return
    }
    setState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: f }, width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      })
      streamRef.current = stream
      setState('live')
    } catch (e) {
      const name = (e as { name?: string })?.name
      setState('error')
      setError(
        name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access in your browser settings and try again.'
          : name === 'NotFoundError'
            ? 'No camera found on this device.'
            : 'Could not open the camera. Close other apps using it and try again.',
      )
    }
  }

  function flip() {
    const next = facing === 'environment' ? 'user' : 'environment'
    setFacing(next)
    start(next)
  }

  function capture() {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(v.videoWidth * scale)
    canvas.height = Math.round(v.videoHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height)

    // timestamp stamp, so everyone can see it is a live photo
    const stamp = `📸 Adda live · ${new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}`
    const fs = Math.max(14, Math.round(canvas.width / 40))
    ctx.font = `bold ${fs}px sans-serif`
    const tw = ctx.measureText(stamp).width
    const pad = fs * 0.5
    ctx.fillStyle = 'rgba(20,17,15,0.75)'
    ctx.fillRect(canvas.width - tw - pad * 3, canvas.height - fs - pad * 3, tw + pad * 2, fs + pad * 2)
    ctx.fillStyle = '#FFC93C'
    ctx.textBaseline = 'top'
    ctx.fillText(stamp, canvas.width - tw - pad * 2, canvas.height - fs - pad * 2)

    setFlash(true)
    setTimeout(() => setFlash(false), 150)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        setPreview(URL.createObjectURL(blob))
        onCapture(blob)
        stop()
        setState('captured')
      },
      'image/jpeg',
      0.85,
    )
  }

  function retake() {
    setPreview(null)
    onCapture(null)
    start()
  }

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border-[3px] border-ink bg-ink">
        {state === 'captured' && preview ? (
          <img src={preview} alt="Captured" className="h-full w-full object-cover" />
        ) : state === 'live' || state === 'starting' ? (
          <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-cream">
            <div className="text-5xl">📷</div>
            <div className="font-display text-lg font-extrabold">Live photo only</div>
            <p className="max-w-xs text-sm text-cream/70">Stand at the stall and click it right now. Gallery uploads are not allowed.</p>
            <button type="button" onClick={() => start()} className="btn-haldi">
              Open camera
            </button>
          </div>
        )}
        {flash && <div className="absolute inset-0 bg-white" />}
        {state === 'live' && (
          <span className="sticker absolute left-2 top-2 bg-masala px-2 py-0.5 text-xs text-white">● LIVE</span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {state === 'live' && (
          <>
            <button type="button" onClick={capture} className="btn-masala flex-1 py-3 text-lg">
              📸 Click photo
            </button>
            <button type="button" onClick={flip} className="btn-white py-3" title="Switch camera">
              🔄
            </button>
          </>
        )}
        {state === 'captured' && (
          <button type="button" onClick={retake} className="btn-white">
            🔁 Retake
          </button>
        )}
        {state === 'starting' && <span className="text-sm font-bold">Camera khul raha hai…</span>}
      </div>
      {error && (
        <div className="mt-2 rounded-lg border-2 border-ink bg-masala/15 p-2 text-sm font-bold">
          {error}{' '}
          <button type="button" onClick={() => start()} className="underline">
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
