# 🌋 Word Volcano 3D

[![Word Game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arshamax16/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arshamax16/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A 3D word game people want to play. Letters erupt from a volcano and float around its crater rim — catch them, spell real English words, and calm the volcano before it blows.

## How to play

1. **Letter tiles erupt** from the volcano and hover above the crater rim.
2. **Click a tile** (or type its letter) to add it to your word. Click again to unpick it.
3. **SUBMIT** a real word (3+ letters) to score **length² × 10** points and cool the volcano by 16% pressure.
4. **Fake words backfire:** pressure jumps +8 and your combo resets.
5. **Pressure always rises.** At 100% the volcano erupts and the round ends. You have **90 seconds**.

**The twist:** every good word eats its own letters — fresh letters erupt to replace them, so the board never repeats. Long words are a gamble: spell VOLCANO for 490 points, or bank short safe words?

## Controls

Mouse click on tiles · keyboard letters · ENTER submit · BACKSPACE clear

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome. No install, no network — Three.js r160 is vendored under `game/vendor/`.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tunables (round length, scoring, pressure)
- `game/src/words.js` — the word list and validation
- `game/src/volcano.js` — the 3D scene: volcano, lava, letter tiles, embers
- `game/src/game.js` — state, scoring, pressure, timer
- `game/src/main.js` — boot, input, screenshot modes (`?shot=start|play|end`)
- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
