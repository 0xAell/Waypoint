/** The itinerary owns the timing. These are views from the same street. */
export const destinations = {
  past:'Fifth Avenue, 1936',
  future:'Canopy District, 2316',
  alpine:'Lake Vesper',
  ember:'Orison, the red moon',
  tide:'Pelagos, the drowned world',
} as const

export type Place = keyof typeof destinations
