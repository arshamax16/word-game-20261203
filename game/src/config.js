// Word Volcano 3D v2 — configuration: one place for every tunable number.
// The volcano erupts letter tiles; the player spells words before pressure peaks.
// v2: a run is 3 levels. Each level is a 60-second climb to a score target with
// its own bonus-word objective; eruptions get faster and pressure rises quicker
// as you climb. Clear level 3's target and the volcano is TAMED — you win.

window.VOLCANO_CONFIG = {
  levelSeconds: 60,
  minWordLength: 3,
  pressureStart: 18,
  pressurePerBadWord: 8,
  pressureReliefPerGoodWord: 16,
  pressureReliefCoolTile: 10,
  pointsPerLetterSquared: 10,
  comboBonusPerStep: 5,
  levelClearBonus: 150,
  // Special tiles: a GOLD tile doubles its word's points, an ICE tile cools
  // the volcano extra. Chance per erupted tile.
  doubleChance: 0.12,
  coolChance: 0.12,
  // Eruption surge: every ~25s a burst of fresh tiles rains down.
  surgeEveryMs: 25000,
  surgeTiles: 3,
  surgePressure: 4,
  levels: [
    // target: cumulative score to clear the level.
    // bonusWord: spell a word this long for a bonus, once per level.
    { target: 250, eruptEveryMs: 1400, pressurePerSecond: 0.55, pressurePerEruption: 1.5, trayMax: 12, bonusWord: 5, bonusPoints: 100 },
    { target: 600, eruptEveryMs: 1100, pressurePerSecond: 0.70, pressurePerEruption: 2.0, trayMax: 13, bonusWord: 6, bonusPoints: 150 },
    { target: 1000, eruptEveryMs: 850, pressurePerSecond: 0.90, pressurePerEruption: 2.5, trayMax: 14, bonusWord: 7, bonusPoints: 200 },
  ],
  // Letter weights: vowels are common so words stay formable.
  letterBag:
    'AAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ',
  title: 'WORD VOLCANO 3D',
  tagline: 'Letters erupt from the crater. Catch them. Spell words. Calm the volcano.',
};
