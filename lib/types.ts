export type StallPin = {
  id: string
  name: string
  category: string
  lat: number
  lng: number
  photo_url: string
  landmark: string | null
  avg_rating: number
  review_count: number
}

export type Stall = StallPin & {
  description: string | null
  timings: string | null
  price_range: string | null
  food_type: string | null
  status: 'pending' | 'approved' | 'rejected'
  rejection_reason: string | null
  submitted_by: string
  submitter_name: string | null
  created_at: string
  approved_at: string | null
}

export type LatLng = { lat: number; lng: number }
