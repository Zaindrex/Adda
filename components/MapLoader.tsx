'use client'

import dynamic from 'next/dynamic'

const MapLoader = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full animate-pulse items-center justify-center bg-cream font-display text-xl font-extrabold">
      Map garam ho raha hai… 🔥
    </div>
  ),
})

export default MapLoader
