// Word Volcano 3D — boot: HUD wiring, mouse/keyboard input, screenshot modes.
// ?shot=start shows the how-to-play screen, ?shot=play a round in progress,
// ?shot=end the results screen. No query param: normal play from the start screen.

(function () {
  var C = window.VOLCANO_CONFIG;

  function $(id) { return document.getElementById(id); }

  var hud = {
    showScreen: function (name) {
      $('screen-start').classList.toggle('hidden', name !== 'start');
      $('screen-end').classList.toggle('hidden', name !== 'end');
      $('hud').classList.toggle('hidden', name === 'start');
    },
    update: function (g) {
      $('score').textContent = g.score;
      $('combo').textContent = g.combo > 1 ? 'COMBO x' + g.combo : '';
      $('timer').textContent = Math.max(0, Math.ceil(g.timeLeft)) + 's';
      $('pressure-fill').style.width = g.pressure.toFixed(0) + '%';
      $('pressure-num').textContent = Math.round(g.pressure) + '%';
      $('pressure-fill').classList.toggle('hot', g.pressure >= 70);
      var word = g.currentWord();
      $('current-word').textContent = word || '— pick letters —';
      $('current-word').classList.toggle('empty', !word);
      $('feedback').textContent = g.feedback;
      $('feedback').className = 'feedback ' + (g.feedbackGood ? 'good' : 'bad');
      $('words-found').textContent = g.wordsFound.length
        ? g.wordsFound.join('  ·  ')
        : 'No words yet — your words appear here.';
      $('word-count').textContent = g.wordsFound.length + ' word' + (g.wordsFound.length === 1 ? '' : 's');
      $('end-score').textContent = g.score;
      $('end-words').textContent = g.wordsFound.length ? g.wordsFound.join(', ') : '—';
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
  function seedPlayDemo(game) {
    game.startRound();
    game.score = 340;
    game.combo = 2;
    game.wordsFound = ['LAVA', 'MAGMA', 'EMBER'];
    game.bestWord = 'MAGMA';
    game.pressure = 42;
    game.timeLeft = 57;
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
        game.scene.spawnTile(want[i], tile.id);
        found = tile;
      }
      game.toggleTile(found.id);
    }
    game.render();
  }

  function seedEndDemo(game) {
    game.startRound();
    game.score = 1240;
    game.combo = 0;
    game.wordsFound = ['LAVA', 'MAGMA', 'EMBER', 'VOLCANO', 'FIRE', 'STONE'];
    game.bestWord = 'VOLCANO';
    game.pressure = 100;
    game.feedback = 'The volcano erupted! Final score 1240.';
    game.feedbackGood = false;
    game.endRound('The volcano erupted! Pressure hit 100.');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
