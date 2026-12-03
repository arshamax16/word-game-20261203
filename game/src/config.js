// Word Volcano 3D — configuration: one place for every tunable number.
// The volcano erupts letter tiles; the player spells words before pressure peaks.

window.VOLCANO_CONFIG = {
  roundSeconds: 90,
  trayMax: 12,
  minWordLength: 3,
  pressureStart: 18,
  pressurePerSecond: 0.55,
  pressurePerEruption: 1.5,
  pressurePerBadWord: 8,
  pressureReliefPerGoodWord: 16,
  pointsPerLetterSquared: 10,
  comboBonusPerStep: 5,
  eruptEveryMs: 1400,
  // Letter weights: vowels are common so words stay formable.
  letterBag:
    'AAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ',
  title: 'WORD VOLCANO 3D',
  tagline: 'Letters erupt from the crater. Catch them. Spell words. Calm the volcano.',
};
