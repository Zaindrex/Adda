'use client'

import dynamic from 'next/dynamic'

const LocationPickerLoader = dynamic(() => import('./LocationPicker'), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl border-[3px] border-ink bg-cream" />,
})

export default LocationPickerLoader
