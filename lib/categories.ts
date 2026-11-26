export type Category = { key: string; label: string; emoji: string; color: string }

// Keep keys in sync with the CHECK constraint in supabase/schema.sql
export const CATEGORIES: Category[] = [
  { key: 'chai', label: 'Chai Tapri', emoji: '☕', color: '#FFC93C' },
  { key: 'sutta', label: 'Sutta / Paan', emoji: '🚬', color: '#B9B4FF' },
  { key: 'chaat', label: 'Chaat', emoji: '🥣', color: '#FF7AC6' },
  { key: 'golgappe', label: 'Golgappe', emoji: '💦', color: '#7FE3FF' },
  { key: 'momos', label: 'Momos', emoji: '🥟', color: '#FFFFFF' },
  { key: 'snacks', label: 'Samosa / Vada Pav', emoji: '🥪', color: '#FFB347' },
  { key: 'paratha', label: 'Paratha / Chole', emoji: '🫓', color: '#F4D6A0' },
  { key: 'anda', label: 'Anda / Egg', emoji: '🍳', color: '#FFF27A' },
  { key: 'chinese', label: 'Chowmein', emoji: '🍜', color: '#FF4D2E' },
  { key: 'juice', label: 'Juice / Ganna', emoji: '🥤', color: '#2EC4B6' },
  { key: 'gola', label: 'Gola / Kulfi', emoji: '🍧', color: '#A0E7FF' },
  { key: 'sweets', label: 'Jalebi / Mithai', emoji: '🍩', color: '#FF9EAA' },
  { key: 'fruits', label: 'Fruits', emoji: '🍉', color: '#9BF6A1' },
  { key: 'other', label: 'Kuch Aur', emoji: '🛒', color: '#E0E0E0' },
]

export function getCategory(key: string): Category {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1]
}

export const FOOD_TYPES: Record<string, string> = {
  veg: '🟢 Veg',
  nonveg: '🔴 Non-veg',
  both: '🟡 Veg + Non-veg',
}
