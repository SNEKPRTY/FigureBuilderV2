// The look test screen's colours: Wada Sanzo's combination 321, from Volume 1 of A Dictionary of Color
// Combinations, as digitised in mattdesl/dictionary-of-colour-combinations at c142bd0 (MIT). The owner's
// exception for this one screen (spec section 6, D2). No other colour is used outside the plate.
export const COMBINATION_NUMBER = 321;

export const COMBINATION = {
  ground: '#f5ecc2', // Sulpher Yellow (the dataset's spelling): the paper ground and the plate
  ink: '#253122', // Deep Slate Olive: all text, every edge, the tick, the focus ring, the chosen button
  accent: '#97acc8', // Salvia Blue: a fill only, inside an olive edge (the knob, a ticked box)
  track: '#b59392', // Light Brown Drab: a fill only, inside an olive edge (the slider's track)
} as const;

export const NAMES: Record<keyof typeof COMBINATION, string> = {
  ground: 'Sulpher Yellow',
  ink: 'Deep Slate Olive',
  accent: 'Salvia Blue',
  track: 'Light Brown Drab',
};
