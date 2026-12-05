// Word Volcano 3D v2 — the game: state, scoring, pressure, timer, HUD.
// A run is 3 levels. Each level is a 60-second climb to a score target with
// its own bonus-word objective; eruptions get faster and pressure rises
// quicker as you climb. Clear level 3's target and the volcano is TAMED.
// Click erupting letter tiles (or type the letters) to build a word, then
// SUBMIT. A real word cools the volcano and scores; a fake word feeds it.
// GOLD tiles double a word's points, ICE tiles cool the volcano extra.
// Every ~25s an ERUPTION SURGE rains fresh tiles down — and feeds pressure.

(function () {
  var C = window.VOLCANO_CONFIG;

  function VolcanoGame(scene, hud) {
    this.scene = scene;
    this.hud = hud;
    this.phase = 'start'; // start | play | end
    this.score = 0;
    this.combo = 0;
    this.bestWord = '';
    this.wordsFound = [];
    this.current = []; // tile ids, in pick order
    this.tray = []; // {id, letter, kind}
    this.nextTileId = 1;
    this.pressure = C.pressureStart;
    this.timeLeft = C.levelSeconds;
    this.lastErupt = 0;
    this.nextSurgeIn = C.surgeEveryMs;
    this.feedback = '';
    this.feedbackGood = true;
    this.endedReason = '';
    this.level = 1;
    this.won = false;
    this.objectivesDone = 0;
    this.objectiveDoneThisLevel = false;
    this.banner = '';
    this.bannerKind = '';
    this.bannerAt = 0;
    this.letterUsedAt = 0; // last time a typed letter was already used up
  }

  VolcanoGame.prototype.levelCfg = function () {
    return C.levels[Math.min(this.level, C.levels.length) - 1];
  };

  VolcanoGame.prototype.trayLetters = function () {
    return this.tray.map(function (t) { return t.letter; }).join('');
  };

  VolcanoGame.prototype.currentWord = function () {
    var self = this;
    return this.current.map(function (id) {
      for (var i = 0; i < self.tray.length; i++) if (self.tray[i].id === id) return self.tray[i].letter;
      return '';
    }).join('');
  };

  VolcanoGame.prototype.tileById = function (id) {
    for (var i = 0; i < this.tray.length; i++) if (this.tray[i].id === id) return this.tray[i];
    return null;
  };

  // Live value of the word being built, so the gamble is visible before SUBMIT.
  VolcanoGame.prototype.previewPoints = function () {
    var word = this.currentWord();
    if (word.length < C.minWordLength) return { points: 0, doubled: false };
    var doubled = false;
    for (var i = 0; i < this.current.length; i++) {
      var t = this.tileById(this.current[i]);
      if (t && t.kind === 'double') doubled = true;
    }
    var pts = word.length * word.length * C.pointsPerLetterSquared + this.combo * C.comboBonusPerStep;
    if (doubled) pts *= 2;
    return { points: pts, doubled: doubled };
  };

  VolcanoGame.prototype.showBanner = function (text, kind) {
    this.banner = text;
    this.bannerKind = kind || 'good';
    this.bannerAt = Date.now();
  };

  VolcanoGame.prototype.startRound = function () {
    this.phase = 'play';
    this.score = 0;
    this.combo = 0;
    this.bestWord = '';
    this.wordsFound = [];
    this.current = [];
    this.pressure = C.pressureStart;
    this.timeLeft = C.levelSeconds;
    this.level = 1;
    this.won = false;
    this.objectivesDone = 0;
    this.objectiveDoneThisLevel = false;
    this.nextSurgeIn = C.surgeEveryMs * (0.8 + Math.random() * 0.4);
    this.feedback = 'Level 1 — reach ' + C.levels[0].target + ' points before the timer runs out!';
    this.feedbackGood = true;
    this.endedReason = '';
    this.banner = '';
    while (this.tray.length) this.scene.removeTile(this.tray[0].id), this.tray.shift();
    this.scene.reseed();
    for (var i = 0; i < 7; i++) this.eruptLetter();
    this.hud.showScreen('game');
    this.render();
  };

  VolcanoGame.prototype.eruptLetter = function () {
    var cfg = this.levelCfg();
    if (this.tray.length >= cfg.trayMax) {
      this.pressure = Math.min(100, this.pressure + cfg.pressurePerEruption);
      return;
    }
    var letter = window.VOLCANO_WORDS.randomLetter(Math.random);
    var r = Math.random();
    var kind = r < C.doubleChance ? 'double' : (r < C.doubleChance + C.coolChance ? 'cool' : 'normal');
    var id = this.nextTileId++;
    this.tray.push({ id: id, letter: letter, kind: kind });
    this.scene.spawnTile(letter, id, kind);
  };

  VolcanoGame.prototype.toggleTile = function (id) {
    if (this.phase !== 'play') return;
    var at = this.current.indexOf(id);
    if (at >= 0) {
      this.current.splice(at, 1);
      this.scene.setPicked(id, false);
    } else {
      this.current.push(id);
      this.scene.setPicked(id, true);
    }
    this.render();
  };

  VolcanoGame.prototype.typeLetter = function (ch) {
    if (this.phase !== 'play') return;
    var letter = ch.toUpperCase();
    for (var i = 0; i < this.tray.length; i++) {
      var tile = this.tray[i];
      if (tile.letter === letter && this.current.indexOf(tile.id) < 0) {
        this.toggleTile(tile.id);
        return;
      }
    }
    // No free tile with that letter: say so instead of silently skipping it
    // (e.g. typing GOAT when G is already used in GOLD must not eat the G).
    this.feedback = 'No free "' + letter + '" tile — that letter is already used or not on the board.';
    this.feedbackGood = false;
    this.letterUsedAt = Date.now();
    this.render();
  };

  VolcanoGame.prototype.clearWord = function () {
    var self = this;
    this.current.slice().forEach(function (id) { self.scene.setPicked(id, false); });
    this.current = [];
    this.render();
  };

  VolcanoGame.prototype.submitWord = function () {
    if (this.phase !== 'play') return;
    var word = this.currentWord();
    if (word.length < C.minWordLength) {
      this.feedback = 'Too short — words need at least ' + C.minWordLength + ' letters.';
      this.feedbackGood = false;
      this.render();
      return;
    }
    if (!window.VOLCANO_WORDS.isWord(word)) {
      this.combo = 0;
      this.pressure = Math.min(100, this.pressure + C.pressurePerBadWord);
      this.feedback = '"' + word + '" is not in the word list — the volcano rumbles!';
      this.feedbackGood = false;
      this.scene.shake(0.5);
      this.clearWord();
      return;
    }
    var cfg = this.levelCfg();
    var used = this.current.slice();
    var doubled = false, cooled = false;
    for (var i = 0; i < used.length; i++) {
      var t = this.tileById(used[i]);
      if (t && t.kind === 'double') doubled = true;
      if (t && t.kind === 'cool') cooled = true;
    }
    var points = word.length * word.length * C.pointsPerLetterSquared + this.combo * C.comboBonusPerStep;
    if (doubled) points *= 2;
    this.score += points;
    this.combo++;
    if (word.length > this.bestWord.length) this.bestWord = word;
    this.wordsFound.push(word);
    var relief = C.pressureReliefPerGoodWord + (cooled ? C.pressureReliefCoolTile : 0);
    this.pressure = Math.max(0, this.pressure - relief);
    var msg = '+' + points + ' — "' + word + '" cools the lava! Combo x' + this.combo + '.';
    if (doubled) msg = '✨ GOLD TILE ×2! ' + msg;
    if (cooled) msg += ' ❄ ICE tile cools it extra!';
    if (word.length >= 6) { msg += ' LONG WORD!'; this.showBanner('🔥 ' + word.length + '-LETTER WORD! +' + points, 'good'); }
    if (this.combo >= 3) this.showBanner('⚡ COMBO x' + this.combo + '!', 'good');
    this.feedback = msg;
    this.feedbackGood = true;
    // Bonus-word objective, once per level.
    if (!this.objectiveDoneThisLevel && word.length >= cfg.bonusWord) {
      this.score += cfg.bonusPoints;
      this.objectivesDone++;
      this.objectiveDoneThisLevel = true;
      this.feedback += ' 🎯 BONUS WORD +' + cfg.bonusPoints + '!';
      this.showBanner('🎯 BONUS WORD! +' + cfg.bonusPoints, 'good');
    }
    var self = this;
    used.forEach(function (id) { self.scene.removeTile(id); });
    this.tray = this.tray.filter(function (t) { return used.indexOf(t.id) < 0; });
    this.current = [];
    for (var j = 0; j < used.length; j++) this.eruptLetter();
    this.scene.burst(word.length >= 5 ? 26 : 14);
    this.render();
    // Level cleared?
    if (this.score >= cfg.target) {
      if (this.level >= C.levels.length) {
        this.won = true;
        this.endRound('🌋 VOLCANO TAMED! You cleared all 3 levels with ' + this.score + ' points!');
      } else {
        this.levelUp();
      }
    }
  };

  VolcanoGame.prototype.levelUp = function () {
    this.level++;
    this.score += C.levelClearBonus;
    this.timeLeft = C.levelSeconds;
    this.pressure = C.pressureStart;
    this.objectiveDoneThisLevel = false;
    this.nextSurgeIn = C.surgeEveryMs * (0.8 + Math.random() * 0.4);
    var cfg = this.levelCfg();
    this.feedback = 'LEVEL ' + this.level + '! +' + C.levelClearBonus + ' bonus — reach ' + cfg.target + ' points. Eruptions speed up!';
    this.feedbackGood = true;
    this.showBanner('🌋 LEVEL ' + this.level + '! +' + C.levelClearBonus, 'level');
    this.scene.celebrate();
    this.render();
  };

  VolcanoGame.prototype.surge = function () {
    var cfg = this.levelCfg();
    this.nextSurgeIn = C.surgeEveryMs * (0.8 + Math.random() * 0.4);
    for (var i = 0; i < C.surgeTiles; i++) this.eruptLetter();
    this.pressure = Math.min(100, this.pressure + C.surgePressure);
    this.feedback = '🌋 ERUPTION SURGE! Fresh letters rain down — pressure +' + C.surgePressure + '!';
    this.feedbackGood = false;
    this.showBanner('🌋 ERUPTION SURGE!', 'bad');
    this.scene.shake(0.7);
    this.scene.burst(30);
    this.render();
  };

  VolcanoGame.prototype.tick = function (dt) {
    if (this.phase !== 'play') return;
    var cfg = this.levelCfg();
    this.timeLeft -= dt;
    this.pressure = Math.min(100, this.pressure + cfg.pressurePerSecond * dt);
    this.lastErupt += dt * 1000;
    if (this.lastErupt >= cfg.eruptEveryMs) {
      this.lastErupt = 0;
      this.eruptLetter();
    }
    this.nextSurgeIn -= dt * 1000;
    if (this.nextSurgeIn <= 0) this.surge();
    if (this.pressure >= 100) return this.endRound('The volcano erupted! Pressure hit 100.');
    if (this.timeLeft <= 0) {
      return this.endRound('Level ' + this.level + ' goal missed — you needed ' + cfg.target + ' points, reached ' + this.score + '.');
    }
    this.render();
  };

  VolcanoGame.prototype.endRound = function (reason) {
    this.phase = 'end';
    this.timeLeft = 0;
    this.endedReason = reason;
    this.hud.showScreen('end');
    this.render();
  };

  VolcanoGame.prototype.render = function () {
    this.hud.update(this);
    this.scene.setPressureGlow(this.pressure);
  };

  window.VolcanoGame = VolcanoGame;
})();
