// Word Volcano 3D — the 3D scene: volcano, lava, erupting letter tiles, embers.
// Pure Three.js (r160, vendored). No network, no external assets.

(function () {
  var TILE_SIZE = 1.15;

  function letterTexture(letter, picked) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = picked ? '#ffd23f' : '#fff3d6';
    g.beginPath();
    g.roundRect(6, 6, 116, 116, 22);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = picked ? '#b3541e' : '#7a3b12';
    g.stroke();
    g.fillStyle = '#3a1c0d';
    g.font = 'bold 74px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 64, 70);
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
    // Scattered rocks.
    var rockMat = new THREE.MeshStandardMaterial({ color: 0x3d2f24, roughness: 1, flatShading: true });
    var rng = mulberry(1234);
    for (var i = 0; i < 26; i++) {
      var a = rng() * Math.PI * 2;
      var r = 9 + rng() * 6;
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + rng() * 0.7, 0), rockMat);
      rock.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      rock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      group.add(rock);
    }
    scene.add(group);
    return { group: group, pool: pool, glow: poolGlow };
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
  }

  VolcanoScene.prototype.resize = function (w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  VolcanoScene.prototype.spawnTile = function (letter, id) {
    var mat = new THREE.MeshStandardMaterial({ map: letterTexture(letter, false), roughness: 0.6 });
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, TILE_SIZE, 0.28), mat);
    // Start inside the crater, fly out to a rim slot.
    mesh.position.set((Math.random() - 0.5) * 1.2, 6.4, (Math.random() - 0.5) * 1.2);
    var slot = this.tiles.length;
    var angle = (slot / 12) * Math.PI * 2 - Math.PI / 2;
    var target = new THREE.Vector3(Math.cos(angle) * 5.4, 7.6 + (slot % 3) * 0.55, Math.sin(angle) * 5.4);
    mesh.userData = { id: id, letter: letter, target: target, born: this.time, picked: false, baseY: target.y };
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
        t.material.map = letterTexture(t.userData.letter, picked);
        t.material.needsUpdate = true;
        return;
      }
    }
  };

  VolcanoScene.prototype.pickTileAt = function (clientX, clientY, rect) {
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    var hits = this.raycaster.intersectObjects(this.tiles, false);
    return hits.length ? hits[0].object.userData.id : null;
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
    // Slow cinematic orbit.
    var orbit = t * 0.05;
    this.camera.position.x = Math.sin(orbit) * 15.5;
    this.camera.position.z = Math.cos(orbit) * 15.5;
    this.camera.position.y = 10.5 + Math.sin(t * 0.3) * 0.4;
    this.camera.lookAt(0, 4.4, 0);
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
      tile.rotation.y = Math.sin(t * 0.8 + i) * 0.25;
      tile.rotation.x = Math.sin(t * 0.6 + i * 2.1) * 0.12;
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
