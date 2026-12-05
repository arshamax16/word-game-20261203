// Word Volcano 3D — the 3D scene: volcano, lava, erupting letter tiles, embers.
// Pure Three.js (r160, vendored). No network, no external assets.

(function () {
  var TILE_SIZE = 1.15;

  // kind: 'normal' | 'double' (gold, doubles the word) | 'cool' (ice, cools extra).
  function letterTexture(letter, picked, kind) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var g = c.getContext('2d');
    var bg = '#fff3d6', edge = '#7a3b12';
    if (kind === 'double') { bg = '#ffd23f'; edge = '#8a5a00'; }
    if (kind === 'cool') { bg = '#bfe8ff'; edge = '#1e5a8a'; }
    g.fillStyle = picked ? '#ffd23f' : bg;
    g.beginPath();
    g.roundRect(6, 6, 116, 116, 22);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = picked ? '#b3541e' : edge;
    g.stroke();
    g.fillStyle = '#3a1c0d';
    g.font = 'bold 74px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 64, kind === 'normal' ? 70 : 62);
    if (kind === 'double') {
      g.font = 'bold 26px Arial, sans-serif';
      g.fillStyle = '#8a5a00';
      g.fillText('×2', 64, 108);
    } else if (kind === 'cool') {
      g.font = 'bold 26px Arial, sans-serif';
      g.fillStyle = '#1e5a8a';
      g.fillText('❄', 64, 108);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeVolcano(scene) {
    var group = new THREE.Group();
    // Truncated cone: dark basalt with a real crater rim for the lava pool.
    var cone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 7.2, 6.4, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x4a3226, roughness: 0.95, flatShading: true })
    );
    cone.position.y = 3.2;
    group.add(cone);
    // Lava pool in the crater.
    var pool = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 40),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 6.32;
    group.add(pool);
    // Crater rim ring seals the gap between the lava pool and the cone top.
    var rim = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 2.5, 40),
      new THREE.MeshStandardMaterial({ color: 0x2e2016, roughness: 1, side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 6.38;
    group.add(rim);
    var poolGlow = new THREE.PointLight(0xff6a2a, 60, 26, 1.6);
    poolGlow.position.set(0, 7.4, 0);
    group.add(poolGlow);
    // Ground: dark volcanic rock disc.
    var ground = new THREE.Mesh(
      new THREE.CircleGeometry(16, 48),
      new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);
    // Scattered rocks (kept so a new round can re-scatter them).
    var rocks = [];
    var rockMat = new THREE.MeshStandardMaterial({ color: 0x3d2f24, roughness: 1, flatShading: true });
    var rng = mulberry(1234);
    for (var i = 0; i < 26; i++) {
      var a = rng() * Math.PI * 2;
      var r = 9 + rng() * 6;
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + rng() * 0.7, 0), rockMat);
      rock.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      rock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      group.add(rock);
      rocks.push(rock);
    }
    scene.add(group);
    return { group: group, pool: pool, glow: poolGlow, rocks: rocks };
  }

  function mulberry(seed) {
    var s = seed;
    return function () {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeEmbers(scene, count) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3);
    var speeds = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 4;
      pos[i * 3 + 1] = 6.4 + Math.random() * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      speeds[i] = 0.6 + Math.random() * 1.6;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ color: 0xffb347, size: 0.22, transparent: true, opacity: 0.95 });
    var points = new THREE.Points(geo, mat);
    scene.add(points);
    return { points: points, speeds: speeds, count: count };
  }

  // A letter tile: a 3D box floating above the crater rim, clickable by raycast.
  function VolcanoScene(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a0f1e);
    this.scene.fog = new THREE.Fog(0x1a0f1e, 26, 46);
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
    this.camera.position.set(0, 10.5, 15.5);
    this.camera.lookAt(0, 4.2, 0);
    this.scene.add(new THREE.AmbientLight(0xffe0b8, 0.85));
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
    sun.position.set(8, 14, 6);
    this.scene.add(sun);
    this.volcano = makeVolcano(this.scene);
    this.embers = makeEmbers(this.scene, 90);
    this.tiles = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.time = 0;
    this.eruptPulse = 0;
    this.shakeAmt = 0;
    // Eruption burst particles: one reusable Points cloud, refilled per burst.
    this.burstCount = 160;
    var bgeo = new THREE.BufferGeometry();
    bgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.burstCount * 3), 3));
    this.burstPoints = new THREE.Points(bgeo, new THREE.PointsMaterial({ color: 0xffc46b, size: 0.3, transparent: true, opacity: 0 }));
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);
    this.burstVel = new Float32Array(this.burstCount * 3);
    this.burstLife = 0;
  }

  // Re-scatter the rocks so no two rounds look the same.
  VolcanoScene.prototype.reseed = function () {
    for (var i = 0; i < this.volcano.rocks.length; i++) {
      var rock = this.volcano.rocks[i];
      var a = Math.random() * Math.PI * 2;
      var r = 9 + Math.random() * 6;
      rock.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    }
  };

  // A spray of embers out of the crater, e.g. when a word lands.
  VolcanoScene.prototype.burst = function (n) {
    var pos = this.burstPoints.geometry.attributes.position;
    for (var i = 0; i < this.burstCount; i++) {
      var on = i < n;
      var a = Math.random() * Math.PI * 2;
      var sp = 3 + Math.random() * 7;
      pos.setXYZ(i, (Math.random() - 0.5) * 1.5, 6.4, (Math.random() - 0.5) * 1.5);
      this.burstVel[i * 3] = Math.cos(a) * sp * (on ? 1 : 0);
      this.burstVel[i * 3 + 1] = 4 + Math.random() * 6 * (on ? 1 : 0);
      this.burstVel[i * 3 + 2] = Math.sin(a) * sp * (on ? 1 : 0);
    }
    pos.needsUpdate = true;
    this.burstLife = 1;
    this.burstPoints.material.opacity = 1;
    this.eruptPulse = Math.max(this.eruptPulse, 0.8);
  };

  VolcanoScene.prototype.shake = function (amount) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  };

  // Level-up celebration: big burst + lava flash.
  VolcanoScene.prototype.celebrate = function () {
    this.burst(120);
    this.eruptPulse = 2;
    this.shake(0.4);
  };

  VolcanoScene.prototype.resize = function (w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  VolcanoScene.prototype.spawnTile = function (letter, id, kind) {
    kind = kind || 'normal';
    var mat = new THREE.MeshStandardMaterial({ map: letterTexture(letter, false, kind), roughness: 0.6 });
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, TILE_SIZE, 0.28), mat);
    // Start inside the crater, fly out to a rim slot.
    mesh.position.set((Math.random() - 0.5) * 1.2, 6.4, (Math.random() - 0.5) * 1.2);
    var slot = this.tiles.length;
    var angle = (slot / 14) * Math.PI * 2 - Math.PI / 2;
    // Two rings (near/far) + a taller stagger, so neighbours never share a
    // screen position: consecutive tiles sit at different depths and heights
    // instead of piling up on top of each other above the crater.
    var radius = 5.4 + (slot % 2) * 1.7;
    var target = new THREE.Vector3(Math.cos(angle) * radius, 7.7 + (slot % 3) * 0.85, Math.sin(angle) * radius);
    mesh.userData = { id: id, letter: letter, kind: kind, target: target, born: this.time, picked: false, baseY: target.y };
    mesh.lookAt(this.camera.position);
    this.scene.add(mesh);
    this.tiles.push(mesh);
    this.eruptPulse = 1;
    return mesh;
  };

  VolcanoScene.prototype.removeTile = function (id) {
    for (var i = 0; i < this.tiles.length; i++) {
      if (this.tiles[i].userData.id === id) {
        this.scene.remove(this.tiles[i]);
        this.tiles.splice(i, 1);
        return;
      }
    }
  };

  VolcanoScene.prototype.setPicked = function (id, picked) {
    for (var i = 0; i < this.tiles.length; i++) {
      var t = this.tiles[i];
      if (t.userData.id === id) {
        t.userData.picked = picked;
        t.material.map = letterTexture(t.userData.letter, picked, t.userData.kind);
        t.material.needsUpdate = true;
        return;
      }
    }
  };

  VolcanoScene.prototype.pickTileAt = function (clientX, clientY, rect) {
    // Aim at the letter you see: the tile whose projected centre is nearest
    // the click wins when it is close. That also fixes clicks on a tile whose
    // centre is covered by a neighbour floating in front of it (the raycast
    // alone returns the covering tile, not the letter the player aimed at).
    // Otherwise fall back to the raycast hit, then to any tile centre within
    // a wider tolerance — forgiving of a few pixels of drift while the camera
    // orbits and the tiles bob.
    var near = this.nearestTileAt(clientX, clientY, rect, Math.max(28, rect.width * 0.03));
    if (near !== null) return near;
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    var hits = this.raycaster.intersectObjects(this.tiles, false);
    if (hits.length) return hits[0].object.userData.id;
    return this.nearestTileAt(clientX, clientY, rect, Math.max(48, rect.width * 0.055));
  };

  // Nearest tile centre to a screen point, within tol pixels. Null when
  // nothing is near. (Tile centres are projected with the live camera, so
  // this stays correct while the camera orbits.)
  VolcanoScene.prototype.nearestTileAt = function (clientX, clientY, rect, tol) {
    var best = null, bestD = tol * tol;
    var v = new THREE.Vector3();
    for (var i = 0; i < this.tiles.length; i++) {
      v.copy(this.tiles[i].position).project(this.camera);
      if (v.z > 1) continue;
      var sx = (v.x * 0.5 + 0.5) * rect.width + rect.left;
      var sy = (-v.y * 0.5 + 0.5) * rect.height + rect.top;
      var dx = sx - clientX, dy = sy - clientY;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = this.tiles[i].userData.id; }
    }
    return best;
  };

  VolcanoScene.prototype.setPressureGlow = function (pressure) {
    var p = pressure / 100;
    this.volcano.pool.material.color.setHSL(0.05 - p * 0.03, 1, 0.5 + p * 0.1);
    this.volcano.glow.intensity = 40 + p * 90;
    this.embers.points.material.opacity = 0.55 + p * 0.45;
  };

  VolcanoScene.prototype.animate = function (dt) {
    this.time += dt;
    var t = this.time;
    // Slow cinematic orbit (+ shake while it lasts).
    var orbit = t * 0.05;
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.2);
    var shx = (Math.random() - 0.5) * this.shakeAmt * 0.7;
    var shy = (Math.random() - 0.5) * this.shakeAmt * 0.5;
    this.camera.position.x = Math.sin(orbit) * 15.5 + shx;
    this.camera.position.z = Math.cos(orbit) * 15.5;
    this.camera.position.y = 10.5 + Math.sin(t * 0.3) * 0.4 + shy;
    this.camera.lookAt(0, 4.4, 0);
    // Burst particles fly out of the crater and fade.
    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt * 1.1);
      var bp = this.burstPoints.geometry.attributes.position;
      for (var bi = 0; bi < this.burstCount; bi++) {
        bp.setXYZ(bi,
          bp.getX(bi) + this.burstVel[bi * 3] * dt,
          bp.getY(bi) + this.burstVel[bi * 3 + 1] * dt,
          bp.getZ(bi) + this.burstVel[bi * 3 + 2] * dt);
        this.burstVel[bi * 3 + 1] -= 9 * dt;
      }
      bp.needsUpdate = true;
      this.burstPoints.material.opacity = this.burstLife;
    }
    // Lava pulse.
    var pulse = 1 + Math.sin(t * 2.2) * 0.04 + this.eruptPulse * 0.12;
    this.volcano.pool.scale.set(pulse, pulse, 1);
    this.eruptPulse = Math.max(0, this.eruptPulse - dt * 1.4);
    // Tiles fly out, then bob above the rim.
    for (var i = 0; i < this.tiles.length; i++) {
      var tile = this.tiles[i];
      var u = tile.userData;
      var age = t - u.born;
      var k = Math.max(0, Math.min(1, age / 0.7));
      var ease = 1 - Math.pow(1 - k, 3);
      tile.position.x = u.target.x * ease + (1 - ease) * 0;
      tile.position.z = u.target.z * ease + (1 - ease) * 0;
      tile.position.y = 6.4 + (u.target.y - 6.4) * ease + Math.sin(t * 1.6 + i * 1.3) * 0.12 * k;
      // Billboard: the letter face always turns to the camera, so a tile is
      // never edge-on or showing its mirrored back face. A tiny sway keeps
      // the floating feel without hurting readability.
      tile.lookAt(this.camera.position);
      tile.rotateZ(Math.sin(t * 0.8 + i) * 0.05);
      if (u.picked) tile.position.y += 0.45;
    }
    // Embers rise and recycle.
    var pos = this.embers.points.geometry.attributes.position;
    for (var j = 0; j < this.embers.count; j++) {
      var y = pos.getY(j) + this.embers.speeds[j] * dt * (1 + this.eruptPulse);
      if (y > 13) {
        y = 6.4;
        pos.setX(j, (Math.random() - 0.5) * 4);
        pos.setZ(j, (Math.random() - 0.5) * 4);
      }
      pos.setY(j, y);
    }
    pos.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  };

  window.VolcanoScene = VolcanoScene;
})();
