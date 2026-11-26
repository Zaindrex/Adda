import { createAvatar, type Style, type StyleOptions } from '@dicebear/core'
import { avataaars } from '@dicebear/collection'

type O = typeof avataaars extends Style<infer X> ? X : never

const base: StyleOptions<O> = {
  radius: 50,
  accessoriesProbability: 0,
  facialHairProbability: 0,
  mouth: ['smile'],
  eyes: ['happy'],
  eyebrows: ['defaultNatural'],
  hairColor: ['2c1b18'],
  facialHairColor: ['2c1b18'],
}

const PRESETS: Record<string, StyleOptions<O>> = {
  // ---- male ----
  raju: { top: ['shortFlat'], facialHair: ['beardLight'], facialHairProbability: 100, skinColor: ['d08b5b'], backgroundColor: ['ffc93c'], clothing: ['hoodie'], clothesColor: ['ff5c5c'] },
  sardarji: { top: ['turban'], hatColor: ['5199e4'], facialHair: ['beardMajestic'], facialHairProbability: 100, skinColor: ['edb98a'], backgroundColor: ['2ec4b6'], clothing: ['collarAndSweater'], clothesColor: ['ffdeb5'] },
  chotu: { top: ['shortCurly'], skinColor: ['ae5d29'], backgroundColor: ['ff7ac6'], clothing: ['graphicShirt'], clothesColor: ['5199e4'] },
  bhaiya: { top: ['theCaesar'], facialHair: ['moustacheFancy'], facialHairProbability: 100, skinColor: ['d08b5b'], backgroundColor: ['9bf6a1'], clothing: ['shirtCrewNeck'], clothesColor: ['ffffff'] },
  rocky: { top: ['shavedSides'], facialHair: ['beardMedium'], facialHairProbability: 100, skinColor: ['614335'], backgroundColor: ['ffb347'], clothing: ['blazerAndShirt'], clothesColor: ['262e33'] },
  professor: { top: ['shortWaved'], accessories: ['prescription02'], accessoriesProbability: 100, skinColor: ['edb98a'], backgroundColor: ['b9b4ff'], clothing: ['blazerAndSweater'], clothesColor: ['3c4f5c'], hairColor: ['4a312c'] },
  rasta: { top: ['dreads01'], skinColor: ['ae5d29'], backgroundColor: ['ffc93c'], clothing: ['overall'], clothesColor: ['25557c'] },
  hero: { top: ['shortRound'], accessories: ['sunglasses'], accessoriesProbability: 100, skinColor: ['ffdbb4'], backgroundColor: ['7fe3ff'], clothing: ['shirtVNeck'], clothesColor: ['ff5c5c'] },
  // ---- female ----
  priya: { top: ['longButNotTooLong'], skinColor: ['d08b5b'], backgroundColor: ['ff7ac6'], clothing: ['shirtScoopNeck'], clothesColor: ['ffffb1'] },
  zoya: { top: ['hijab'], hatColor: ['25557c'], skinColor: ['edb98a'], backgroundColor: ['ffc93c'], clothing: ['collarAndSweater'], clothesColor: ['65c9ff'] },
  meera: { top: ['bun'], skinColor: ['ae5d29'], backgroundColor: ['2ec4b6'], clothing: ['overall'], clothesColor: ['ff488e'] },
  anjali: { top: ['curly'], skinColor: ['614335'], backgroundColor: ['b9b4ff'], clothing: ['hoodie'], clothesColor: ['ff488e'] },
  simran: { top: ['bob'], skinColor: ['ffdbb4'], backgroundColor: ['ff9e7a'], clothing: ['graphicShirt'], clothesColor: ['ffffff'], hairColor: ['724133'] },
  kavya: { top: ['straight01'], accessories: ['prescription01'], accessoriesProbability: 100, skinColor: ['d08b5b'], backgroundColor: ['9bf6a1'], clothing: ['blazerAndShirt'], clothesColor: ['262e33'] },
  rani: { top: ['curvy'], skinColor: ['ae5d29'], backgroundColor: ['ffc93c'], clothing: ['shirtVNeck'], clothesColor: ['ff488e'] },
  tara: { top: ['frida'], skinColor: ['edb98a'], backgroundColor: ['7fe3ff'], clothing: ['shirtCrewNeck'], clothesColor: ['ff5c5c'] },
}

const cache = new Map<string, string>()

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id
  const opts = PRESETS[id]
  if (!opts) return new Response('Not found', { status: 404 })
  let svg = cache.get(id)
  if (!svg) {
    svg = createAvatar(avataaars, { ...base, ...opts, seed: id }).toString()
    cache.set(id, svg)
  }
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=604800, immutable',
    },
  })
}
