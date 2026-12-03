// Word Volcano 3D — the game: state, scoring, pressure, timer, HUD.
// One round: 90 seconds. Click erupting letter tiles (or type the letters)
// to build a word, then SUBMIT. A real word cools the volcano and scores;
// a fake word feeds the eruption. Pressure at 100 ends the round early.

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
    this.tray = []; // {id, letter}
    this.nextTileId = 1;
    this.pressure = C.pressureStart;
    this.timeLeft = C.roundSeconds;
    this.lastErupt = 0;
    this.feedback = '';
    this.feedbackGood = true;
    this.endedReason = '';
  }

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

  VolcanoGame.prototype.startRound = function () {
    this.phase = 'play';
    this.score = 0;
    this.combo = 0;
    this.bestWord = '';
    this.wordsFound = [];
    this.current = [];
    this.pressure = C.pressureStart;
    this.timeLeft = C.roundSeconds;
    this.feedback = 'Pick letters, then SUBMIT a word!';
    this.feedbackGood = true;
    this.endedReason = '';
    while (this.tray.length) this.scene.removeTile(this.tray[0].id), this.tray.shift();
    for (var i = 0; i < 7; i++) this.eruptLetter();
    this.hud.showScreen('game');
    this.render();
  };

  VolcanoGame.prototype.eruptLetter = function () {
    if (this.tray.length >= C.trayMax) {
      this.pressure = Math.min(100, this.pressure + C.pressurePerEruption);
      return;
    }
    var letter = window.VOLCANO_WORDS.randomLetter(Math.random);
    var id = this.nextTileId++;
    this.tray.push({ id: id, letter: letter });
    this.scene.spawnTile(letter, id);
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
      this.clearWord();
      return;
    }
    var points = word.length * word.length * C.pointsPerLetterSquared + this.combo * C.comboBonusPerStep;
    this.score += points;
    this.combo++;
    if (word.length > this.bestWord.length) this.bestWord = word;
    this.wordsFound.push(word);
    this.pressure = Math.max(0, this.pressure - C.pressureReliefPerGoodWord);
    this.feedback = '+' + points + ' — "' + word + '" cools the lava! Combo x' + this.combo + '.';
    this.feedbackGood = true;
    var used = this.current.slice();
    var self = this;
    used.forEach(function (id) { self.scene.removeTile(id); });
    this.tray = this.tray.filter(function (t) { return used.indexOf(t.id) < 0; });
    this.current = [];
    for (var i = 0; i < used.length; i++) this.eruptLetter();
    this.render();
  };

  VolcanoGame.prototype.tick = function (dt) {
    if (this.phase !== 'play') return;
    this.timeLeft -= dt;
    this.pressure = Math.min(100, this.pressure + C.pressurePerSecond * dt);
    this.lastErupt += dt * 1000;
    if (this.lastErupt >= C.eruptEveryMs) {
      this.lastErupt = 0;
      this.eruptLetter();
    }
    if (this.pressure >= 100) return this.endRound('The volcano erupted! Pressure hit 100.');
    if (this.timeLeft <= 0) return this.endRound('Time up! The round is over.');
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
