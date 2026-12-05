// Word Volcano 3D — boot: HUD wiring, mouse/keyboard input, screenshot modes.
// ?shot=start shows the how-to-play screen, ?shot=play a round in progress,
// ?shot=end the results screen. No query param: normal play from the start screen.

(function () {
  var C = window.VOLCANO_CONFIG;

  function $(id) { return document.getElementById(id); }

  var lastScore = 0;
  var popTimer = null;

  var hud = {
    showScreen: function (name) {
      $('screen-start').classList.toggle('hidden', name !== 'start');
      $('screen-end').classList.toggle('hidden', name !== 'end');
      $('hud').classList.toggle('hidden', name === 'start');
    },
    update: function (g) {
      $('score').textContent = g.score;
      if (g.score > lastScore) {
        $('score').classList.remove('pop');
        void $('score').offsetWidth; // restart the animation
        $('score').classList.add('pop');
        if (popTimer) clearTimeout(popTimer);
        popTimer = setTimeout(function () { $('score').classList.remove('pop'); }, 400);
      }
      lastScore = g.score;
      $('combo').textContent = g.combo > 1 ? 'COMBO x' + g.combo : '';
      var cfg = g.levelCfg();
      $('level').textContent = g.level + '/3';
      $('goal').textContent = 'GOAL ' + cfg.target + ' · ' + Math.min(g.score, cfg.target) + '/' + cfg.target +
        (g.objectiveDoneThisLevel ? ' · 🎯 done' : ' · 🎯 ' + cfg.bonusWord + '-letter +' + cfg.bonusPoints);
      $('timer').textContent = Math.max(0, Math.ceil(g.timeLeft)) + 's';
      $('pressure-fill').style.width = g.pressure.toFixed(0) + '%';
      $('pressure-num').textContent = Math.round(g.pressure) + '%';
      $('pressure-fill').classList.toggle('hot', g.pressure >= 70);
      var word = g.currentWord();
      $('current-word').textContent = word || '— pick letters —';
      $('current-word').classList.toggle('empty', !word);
      // Shake the word bar briefly when a typed letter was already used up.
      $('current-word').classList.toggle('shake', Date.now() - g.letterUsedAt < 450);
      var pv = g.previewPoints();
      $('word-value').textContent = pv.points > 0
        ? '≈ ' + pv.points + ' pts' + (pv.doubled ? ' ×2 GOLD!' : '')
        : '';
      var banner = $('banner');
      if (g.banner && Date.now() - g.bannerAt < 2600) {
        banner.textContent = g.banner;
        banner.className = 'banner' + (g.bannerKind === 'level' ? ' level' : g.bannerKind === 'bad' ? ' bad' : '');
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
      $('feedback').textContent = g.feedback;
      $('feedback').className = 'feedback ' + (g.feedbackGood ? 'good' : 'bad');
      $('words-found').textContent = g.wordsFound.length
        ? g.wordsFound.join('  ·  ')
        : 'No words yet — your words appear here.';
      $('word-count').textContent = g.wordsFound.length + ' word' + (g.wordsFound.length === 1 ? '' : 's');
      $('end-title').textContent = g.won ? '🌋 VOLCANO TAMED!' : '🌋 ROUND OVER';
      $('end-score').textContent = g.score;
      $('end-level').textContent = g.level + '/3' + (g.won ? ' ✓' : '');
      $('end-words').textContent = g.wordsFound.length ? g.wordsFound.join(', ') : '—';
      $('end-objectives').textContent = g.objectivesDone + ' / 3';
      $('end-best').textContent = g.bestWord || '—';
      $('end-reason').textContent = g.endedReason;
    },
  };

  function boot() {
    var canvas = $('scene');
    var scene = new VolcanoScene(canvas);
    var game = new VolcanoGame(scene, hud);
    window.__volcano = { game: game, scene: scene };

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      scene.resize(w, h);
    }
    window.addEventListener('resize', resize);
    resize();

    canvas.addEventListener('pointerdown', function (ev) {
      var id = scene.pickTileAt(ev.clientX, ev.clientY, canvas.getBoundingClientRect());
      if (id !== null) game.toggleTile(id);
    });
    document.addEventListener('keydown', function (ev) {
      if (game.phase !== 'play') {
        if (ev.key === 'Enter') game.startRound();
        return;
      }
      if (ev.key === 'Enter') game.submitWord();
      else if (ev.key === 'Backspace') game.clearWord();
      else if (/^[a-zA-Z]$/.test(ev.key)) game.typeLetter(ev.key);
    });
    $('btn-start').addEventListener('click', function () { game.startRound(); });
    $('btn-submit').addEventListener('click', function () { game.submitWord(); });
    $('btn-clear').addEventListener('click', function () { game.clearWord(); });
    $('btn-again').addEventListener('click', function () { game.startRound(); });
    $('btn-how').addEventListener('click', function () {
      $('screen-start').classList.remove('hidden');
      $('hud').classList.add('hidden');
    });

    // Screenshot modes: deterministic demo states for the dossier shots.
    var shot = new URLSearchParams(window.location.search).get('shot');
    if (shot === 'play') {
      seedPlayDemo(game);
    } else if (shot === 'end') {
      seedEndDemo(game);
    } else {
      hud.showScreen('start');
      // Idle volcano behind the how-to screen: a few tiles erupting.
      for (var i = 0; i < 7; i++) game.eruptLetter();
      game.render();
    }

    var last = null;
    function frame(now) {
      if (last === null) last = now;
      var dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      game.tick(dt);
      scene.animate(dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Demo state for the "round in progress" screenshot: real game state,
  // built through the same public methods a player uses.
  // Level 2 in progress: 340/600 to the target, 41s left on the clock.
  function seedPlayDemo(game) {
    game.startRound();
    game.level = 2;
    game.score = 340;
    game.combo = 2;
    game.wordsFound = ['LAVA', 'MAGMA', 'EMBER'];
    game.bestWord = 'MAGMA';
    game.pressure = 42;
    game.timeLeft = 41;
    game.feedback = '+250 — "MAGMA" cools the lava! Combo x2.';
    game.feedbackGood = true;
    // Pick the letters V-O-L-C-A-N-O if they are on the tray; otherwise
    // force-spawn them so the demo word is always spelled.
    var want = 'VOLCANO';
    for (var i = 0; i < want.length; i++) {
      var found = null;
      for (var j = 0; j < game.tray.length; j++) {
        if (game.tray[j].letter === want[i] && game.current.indexOf(game.tray[j].id) < 0) { found = game.tray[j]; break; }
      }
      if (!found) {
        if (game.tray.length >= window.VOLCANO_CONFIG.trayMax) {
          // Make room: drop an unpicked tray tile first, never a picked one.
          for (var k = 0; k < game.tray.length; k++) {
            if (game.current.indexOf(game.tray[k].id) < 0) {
              game.scene.removeTile(game.tray[k].id);
              game.tray.splice(k, 1);
              break;
            }
          }
        }
        game.eruptLetter();
        var tile = game.tray[game.tray.length - 1];
        game.scene.removeTile(tile.id);
        tile.letter = want[i];
        game.scene.spawnTile(want[i], tile.id, tile.kind);
        found = tile;
      }
      game.toggleTile(found.id);
    }
    game.render();
  }

  // End demo: level 2, eruption loss at 480/600 — shows the level + bonus rows.
  function seedEndDemo(game) {
    game.startRound();
    game.level = 2;
    game.score = 480;
    game.combo = 0;
    game.wordsFound = ['LAVA', 'MAGMA', 'EMBER', 'VOLCANO', 'FIRE', 'STONE'];
    game.bestWord = 'VOLCANO';
    game.objectivesDone = 1;
    game.pressure = 100;
    game.feedback = 'The volcano erupted! Final score 480.';
    game.feedbackGood = false;
    game.endRound('The volcano erupted! Pressure hit 100.');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
