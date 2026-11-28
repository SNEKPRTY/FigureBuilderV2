// The fixed first use of reshaping: shape targets that move the base mesh toward a KOF-like fighter
// (tall, long legs, broad shoulders, defined muscle). Files are in assets/makehuman/targets/.
export const KOF_PROPORTIONS: readonly { file: string; weight: number }[] = [
  { file: 'macrodetails_caucasian-male-young.target.gz', weight: 1 },
  { file: 'macrodetails_universal-male-young-maxmuscle-averageweight.target.gz', weight: 0.8 },
  { file: 'macrodetails_height_male-young-maxmuscle-averageweight-maxheight.target.gz', weight: 0.3 },
  { file: 'macrodetails_proportions_male-young-maxmuscle-averageweight-idealproportions.target.gz', weight: 1 },
  { file: 'legs_measure-upperleg-height-incr.target.gz', weight: 0.5 },
  { file: 'torso_measure-shoulder-dist-incr.target.gz', weight: 0.6 },
  { file: 'torso_torso-muscle-pectoral-incr.target.gz', weight: 0.5 },
];
