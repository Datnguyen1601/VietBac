(function (global) {
  'use strict';

  class MuseumEngine3D {
    constructor(canvas3d, fallbackCanvas, store, cinemaEngine, callbacks) {
      this.canvas = canvas3d;
      this.fallbackCanvas = fallbackCanvas;
      this.store = store;
      this.cinema = cinemaEngine;
      this.callbacks = callbacks || {};

      this.useFallback = typeof global.THREE === 'undefined';
      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.textureLoader = null;
      this.cinemaTexture = null;

      this.interactiveMeshes = [];
      this.colliders = [];
      this.worldGroup = null;
      this.ceilGroup = null;
      this.avatarMesh = null;
      this.avatarWalkPhase = 0;
      this.surfaceTextures = new Map();
      this.imageTextures = new Map();

      // Các chế độ góc nhìn: 'first' | 'third' | 'iso' | 'top'
      this.cameraMode = 'first';
      this.thirdOrbit = { yawOffset: 0, pitch: 0.28, dist: 3.1 };
      this.aerialOrbit = { targetX: 0, targetZ: 1, yaw: 0.45, pitch: 0.72, dist: 24 };
      this.roomAngleIndex = 0;

      // Vị trí người tham quan (mặc định tại Hang 1 - Hang Chiếu Phim phía trước)
      this.player = {
        x: 0,
        y: 1.68,
        z: 14.6,
        yaw: 0,
        pitch: -0.04,
        speed: 4.8,
        seatedItemId: null,
        standingPos: null
      };

      this.keys = {};
      this.movePad = { forward: false, backward: false, left: false, right: false };
      this.isDraggingLook = false;
      this.dragMoved = false;
      this.lastPointer = { x: 0, y: 0 };
      this.downPointer = { x: 0, y: 0 };
      this.activePointers = new Map();
      this.lookPointerId = null;
      this.pinchLastDist = 0;
      this.hoveredItemId = null;
      this.currentRoomId = 'room-cinema';

      if (!this.useFallback) {
        try {
          this.initThree();
        } catch (err) {
          console.warn('WebGL không khả dụng, chuyển sang chế độ 2.5D:', err);
          this.useFallback = true;
        }
      }

      if (this.useFallback) {
        this.canvas.classList.add('hidden');
        this.fallbackCanvas.classList.remove('hidden');
      }

      this.bindEvents();
      this.rebuildScene();
    }

    initThree() {
      const THREE = global.THREE;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x111216);
      this.scene.fog = new THREE.FogExp2(0x111216, 0.0075);

      this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 140);
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = false;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.32;

      this.textureLoader = new THREE.TextureLoader();

      this.cinemaTexture = new THREE.CanvasTexture(this.cinema.canvas);
      this.cinemaTexture.encoding = THREE.sRGBEncoding;
      this.cinemaTexture.minFilter = THREE.LinearFilter;
      this.cinemaTexture.magFilter = THREE.LinearFilter;

      // Ánh sáng kiến trúc bảo tàng ấm trang nghiêm, hài hòa trên đá hoa cương & gỗ gụ
      const hemi = new THREE.HemisphereLight(0xfff1dc, 0x262422, 0.78);
      this.scene.add(hemi);

      const archSun = new THREE.DirectionalLight(0xfff0d4, 0.44);
      archSun.position.set(14, 28, 18);
      this.scene.add(archSun);

      this.worldGroup = new THREE.Group();
      this.ceilGroup = new THREE.Group();
      this.scene.add(this.worldGroup);
      this.scene.add(this.ceilGroup);

      this.avatarMesh = this.buildVisitorAvatar();
      this.avatarMesh.visible = false;
      this.scene.add(this.avatarMesh);
    }

    buildVisitorAvatar() {
      const THREE = global.THREE;
      const g = new THREE.Group();
      const matSkin = new THREE.MeshStandardMaterial({ color: 0xe4b690, roughness: 0.65 });
      const matHair = new THREE.MeshStandardMaterial({ color: 0x221c18, roughness: 0.88 });
      const matCoat = new THREE.MeshStandardMaterial({ color: 0x526444, roughness: 0.72 });
      const matShirt = new THREE.MeshStandardMaterial({ color: 0xdccfb4, roughness: 0.78 });
      const matPants = new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.78 });
      const matBoots = new THREE.MeshStandardMaterial({ color: 0x321f13, roughness: 0.75 });
      const matBelt = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.7 });
      const matBrass = new THREE.MeshStandardMaterial({ color: 0xd6ad4f, roughness: 0.3, metalness: 0.82 });
      const matHat = new THREE.MeshStandardMaterial({ color: 0x62704e, roughness: 0.7 });
      const matPack = new THREE.MeshStandardMaterial({ color: 0x6b5c3e, roughness: 0.84 });
      const matDark = new THREE.MeshStandardMaterial({ color: 0x1b1816, roughness: 0.6 });
      const matRed = new THREE.MeshStandardMaterial({ color: 0xb82b22, roughness: 0.6 });

      // Chân khớp hông + đầu gối (gập ngồi được tự nhiên)
      const makeLeg = (sideX) => {
        const hip = new THREE.Group();
        hip.position.set(sideX, 0.78, 0);

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.38, 12), matPants);
        thigh.position.y = -0.19;
        hip.add(thigh);

        const knee = new THREE.Group();
        knee.position.y = -0.38;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.34, 12), matPants);
        shin.position.y = -0.17;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.2), matBoots);
        boot.position.set(0, -0.36, -0.035);
        const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), matBoots);
        bootToe.scale.set(1, 0.7, 1.2);
        bootToe.position.set(0, -0.365, -0.11);
        knee.add(shin, boot, bootToe);
        hip.add(knee);
        return { hip, knee };
      };
      const leftLeg = makeLeg(-0.105);
      const rightLeg = makeLeg(0.105);
      g.add(leftLeg.hip, rightLeg.hip);

      // Thân áo bộ đội / nhà thám hiểm dáng thon gọn + thắt lưng da + ba lô
      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.14, 14), matPants);
      pelvis.scale.set(1.15, 1, 0.78);
      pelvis.position.set(0, 0.82, 0);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.15, 0.5, 16), matCoat);
      torso.scale.set(1.18, 1, 0.72);
      torso.position.set(0, 1.12, 0);

      const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), matShirt);
      shirtV.rotation.x = Math.PI;
      shirtV.position.set(0, 1.31, -0.118);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), matBelt);
      belt.scale.set(1.18, 1, 0.74);
      belt.position.set(0, 0.91, 0);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.02), matBrass);
      buckle.position.set(0, 0.91, -0.12);

      // Túi áo ngực & hàng cúc đồng
      [-0.08, 0.08].forEach((px) => {
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.02), matCoat);
        pocket.position.set(px, 1.18, -0.128);
        g.add(pocket);
      });
      [1.0, 1.1, 1.2].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), matBrass);
        btn.position.set(0, by, -0.132);
        g.add(btn);
      });

      // Ba lô dã chiến phía sau lưng
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.12), matPack);
      pack.position.set(0, 1.14, 0.16);
      const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.13), matBelt);
      packFlap.position.set(0, 1.26, 0.16);
      g.add(pelvis, torso, shirtV, belt, buckle, pack, packFlap);

      // Tay thon gọn với bàn tay
      const makeArm = (sideX) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(sideX, 1.32, 0);
        const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), matCoat);
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.26, 10), matCoat);
        upperArm.position.y = -0.13;
        const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.22, 10), matCoat);
        foreArm.position.set(0, -0.34, -0.02);
        foreArm.rotation.x = 0.18;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), matSkin);
        hand.position.set(0, -0.46, -0.045);
        shoulder.add(shoulderCap, upperArm, foreArm, hand);
        return shoulder;
      };
      const armL = makeArm(-0.24);
      const armR = makeArm(0.24);
      g.add(armL, armR);

      // Cổ, đầu cân đối, khuôn mặt thân thiện & mũ cối sao vàng
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10), matSkin);
      neck.position.set(0, 1.4, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 16), matSkin);
      head.scale.set(0.95, 1.08, 0.98);
      head.position.set(0, 1.54, 0);

      const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), matHair);
      hairBack.rotation.x = 0.45;
      hairBack.position.set(0, 1.55, 0.02);

      // Đôi mắt & lông mày (nhìn về hướng -Z là phía trước của player)
      [-0.042, 0.042].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), matDark);
        eye.position.set(ex, 1.55, -0.115);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.01), matHair);
        brow.position.set(ex, 1.576, -0.118);
        g.add(eye, brow);
      });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.036, 6), matSkin);
      nose.rotation.x = -Math.PI / 2;
      nose.position.set(0, 1.53, -0.13);

      // Mũ cối 1947 có vành, quai da & sao vàng
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.142, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), matHat);
      helmet.position.set(0, 1.59, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.195, 0.028, 20, 1, true), matHat);
      brim.position.set(0, 1.585, 0);
      const hatBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 12), matRed);
      hatBadge.rotation.x = Math.PI / 2;
      hatBadge.position.set(0, 1.64, -0.132);
      const hatStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), matBrass);
      hatStar.position.set(0, 1.64, -0.14);

      g.userData = {
        hipL: leftLeg.hip,
        kneeL: leftLeg.knee,
        hipR: rightLeg.hip,
        kneeR: rightLeg.knee,
        armL,
        armR,
        torso,
        head
      };
      g.add(neck, head, hairBack, nose, helmet, brim, hatBadge, hatStar);
      return g;
    }

    setCameraMode(mode) {
      if (!['first', 'third', 'iso', 'top'].includes(mode)) return;
      if ((mode === 'iso' || mode === 'top') && this.player.seatedItemId) {
        this.standUp();
      }
      this.cameraMode = mode;

      if (!this.useFallback && this.ceilGroup && this.avatarMesh) {
        const aerial = mode === 'iso' || mode === 'top';
        this.ceilGroup.visible = !aerial;
        this.avatarMesh.visible = mode !== 'first';

        if (aerial) {
          const room = this.store.state.rooms.find((r) => r.id === this.currentRoomId) || this.store.state.rooms[0];
          if (room) {
            this.aerialOrbit.targetX = room.x + room.width / 2;
            this.aerialOrbit.targetZ = room.z + room.depth / 2;
          }
          if (mode === 'top') {
            this.aerialOrbit.pitch = 1.44;
            this.aerialOrbit.dist = room ? Math.max(18, Math.max(room.width, room.depth) * 1.05) : Math.max(18, this.aerialOrbit.dist);
          } else {
            this.aerialOrbit.pitch = 0.72;
            this.aerialOrbit.dist = room ? Math.max(16, Math.max(room.width, room.depth) * 0.92) : Math.min(24, Math.max(13, this.aerialOrbit.dist));
          }
        }
      }

      if (this.callbacks.onCameraModeChange) {
        this.callbacks.onCameraModeChange(mode);
      }
    }

    cycleRoomPresetAngle() {
      const room = this.store.state.rooms.find((r) => r.id === this.currentRoomId) || this.store.state.rooms[0];
      if (!room) return;
      if (this.player.seatedItemId) this.standUp();

      const cx = room.x + room.width / 2;
      const cz = room.z + room.depth / 2;
      const presets = [
        { x: room.x + room.width - 1.5, z: room.z + room.depth - 1.5, yaw: Math.atan2(room.x + room.width - 1.5 - cx, room.z + room.depth - 1.5 - cz), pitch: -0.06 },
        { x: room.x + 1.5, z: room.z + 1.5, yaw: Math.atan2(room.x + 1.5 - cx, room.z + 1.5 - cz), pitch: -0.06 },
        { x: cx, z: room.z + room.depth - 1.4, yaw: 0, pitch: -0.04 }
      ];

      this.roomAngleIndex = (this.roomAngleIndex + 1) % presets.length;
      const p = presets[this.roomAngleIndex];

      if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
        this.aerialOrbit.targetX = cx;
        this.aerialOrbit.targetZ = cz;
        this.aerialOrbit.yaw += Math.PI / 2;
      } else {
        this.player.x = p.x;
        this.player.z = p.z;
        this.player.yaw = p.yaw;
        this.player.pitch = p.pitch;
        this.thirdOrbit.yawOffset = 0;
      }
    }

    seededRand(seed) {
      let a = seed >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    scaleBoxUV(geo, su, sv) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
      uv.needsUpdate = true;
      return geo;
    }

    roundedBoxGeo(w, h, d, r = 0.03) {
      const THREE = global.THREE;
      if (!this._rbCache) this._rbCache = new Map();
      const key = [w, h, d, r].map((v) => v.toFixed(3)).join('_');
      if (this._rbCache.has(key)) return this._rbCache.get(key);
      const b = Math.max(0.004, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
      const sw = w - 2 * b;
      const sh = h - 2 * b;
      const rc = Math.max(0.001, Math.min(b * 1.4, sw / 2 - 0.0005, sh / 2 - 0.0005));
      const s = new THREE.Shape();
      s.moveTo(-sw / 2 + rc, -sh / 2);
      s.lineTo(sw / 2 - rc, -sh / 2);
      s.quadraticCurveTo(sw / 2, -sh / 2, sw / 2, -sh / 2 + rc);
      s.lineTo(sw / 2, sh / 2 - rc);
      s.quadraticCurveTo(sw / 2, sh / 2, sw / 2 - rc, sh / 2);
      s.lineTo(-sw / 2 + rc, sh / 2);
      s.quadraticCurveTo(-sw / 2, sh / 2, -sw / 2, sh / 2 - rc);
      s.lineTo(-sw / 2, -sh / 2 + rc);
      s.quadraticCurveTo(-sw / 2, -sh / 2, -sw / 2 + rc, -sh / 2);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: Math.max(0.002, d - 2 * b),
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b,
        bevelOffset: 0,
        bevelSegments: 3,
        curveSegments: 5
      });
      geo.center();
      this._rbCache.set(key, geo);
      return geo;
    }

    getBlobShadowTexture() {
      if (this._blobTex) return this._blobTex;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, 'rgba(0,0,0,0.62)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.3)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      this._blobTex = new global.THREE.CanvasTexture(c);
      return this._blobTex;
    }

    addBlobShadow(group, w, d, opacity = 1) {
      const THREE = global.THREE;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({
          map: this.getBlobShadowTexture(),
          transparent: true,
          opacity,
          depthWrite: false,
          toneMapped: false
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.008;
      group.add(m);
      return m;
    }

    drawRealMarble(ctx, sz) {
      const rnd = this.seededRand(1947);
      const half = sz / 2;
      const tones = ['#7b7367', '#6d665b', '#847b6e', '#655f55'];
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const ox = tx * half;
          const oy = ty * half;
          ctx.save();
          ctx.beginPath();
          ctx.rect(ox, oy, half, half);
          ctx.clip();
          ctx.fillStyle = tones[(tx * 2 + ty + Math.floor(rnd() * 2)) % tones.length];
          ctx.fillRect(ox, oy, half, half);
          for (let i = 0; i < 70; i++) {
            const x = ox + rnd() * half;
            const y = oy + rnd() * half;
            const r = 12 + rnd() * 46;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            const light = rnd() > 0.5;
            g.addColorStop(0, light ? 'rgba(235,225,205,0.10)' : 'rgba(30,26,22,0.10)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
          }
          for (let v = 0; v < 5; v++) {
            ctx.beginPath();
            let x = ox + rnd() * half;
            let y = oy;
            ctx.moveTo(x, y);
            for (let s = 0; s < 6; s++) {
              x += (rnd() - 0.5) * 70;
              y += half / 6;
              ctx.lineTo(x, y);
            }
            ctx.strokeStyle = rnd() > 0.35 ? 'rgba(240,232,214,' + (0.16 + rnd() * 0.18).toFixed(2) + ')' : 'rgba(40,34,28,0.28)';
            ctx.lineWidth = 0.5 + rnd() * 1.6;
            ctx.stroke();
          }
          const hl = ctx.createLinearGradient(ox, oy, ox + half, oy + half);
          hl.addColorStop(0, 'rgba(255,255,255,0.07)');
          hl.addColorStop(1, 'rgba(0,0,0,0.08)');
          ctx.fillStyle = hl;
          ctx.fillRect(ox, oy, half, half);
          ctx.restore();
        }
      }
      ctx.strokeStyle = 'rgba(14,12,10,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1, 1, sz - 2, sz - 2);
      ctx.beginPath();
      ctx.moveTo(half, 0);
      ctx.lineTo(half, sz);
      ctx.moveTo(0, half);
      ctx.lineTo(sz, half);
      ctx.stroke();
    }

    drawPlaster(ctx, sz, baseHex) {
      const rnd = this.seededRand(2024);
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, sz, sz);
      for (let i = 0; i < 420; i++) {
        const x = rnd() * sz;
        const y = rnd() * sz;
        const r = 8 + rnd() * 40;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rnd() > 0.5 ? 'rgba(255,248,232,0.045)' : 'rgba(0,0,0,0.055)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(rnd() * sz, rnd() * sz, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
      }
    }

    drawAcousticWood(ctx, sz) {
      const rnd = this.seededRand(88);
      ctx.fillStyle = '#17100c';
      ctx.fillRect(0, 0, sz, sz);
      const slat = 32;
      for (let x = 0; x < sz; x += slat) {
        const l = 30 + Math.floor(rnd() * 10);
        ctx.fillStyle = 'hsl(24,' + (38 + Math.floor(rnd() * 10)) + '%,' + l + '%)';
        ctx.fillRect(x + 3, 0, slat - 6, sz);
        for (let k = 0; k < 16; k++) {
          ctx.strokeStyle = rnd() > 0.5 ? 'rgba(20,10,4,0.22)' : 'rgba(200,150,95,0.14)';
          ctx.lineWidth = 0.6 + rnd();
          const gx = x + 4 + rnd() * (slat - 8);
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.bezierCurveTo(gx + (rnd() - 0.5) * 5, sz * 0.3, gx + (rnd() - 0.5) * 5, sz * 0.7, gx + (rnd() - 0.5) * 3, sz);
          ctx.stroke();
        }
        const sh = ctx.createLinearGradient(x + 3, 0, x + slat - 3, 0);
        sh.addColorStop(0, 'rgba(255,225,180,0.16)');
        sh.addColorStop(0.2, 'rgba(0,0,0,0)');
        sh.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = sh;
        ctx.fillRect(x + 3, 0, slat - 6, sz);
      }
    }

    drawWalnut(ctx, sz) {
      const rnd = this.seededRand(55);
      ctx.fillStyle = '#5a3620';
      ctx.fillRect(0, 0, sz, sz);
      const plank = sz / 4;
      for (let p = 0; p < 4; p++) {
        ctx.fillStyle = 'hsl(22,' + (45 + Math.floor(rnd() * 10)) + '%,' + (24 + Math.floor(rnd() * 8)) + '%)';
        ctx.fillRect(0, p * plank + 2, sz, plank - 2);
        for (let k = 0; k < 40; k++) {
          const gy = p * plank + 4 + rnd() * (plank - 8);
          ctx.strokeStyle = rnd() > 0.5 ? 'rgba(18,8,3,0.3)' : 'rgba(205,150,95,0.16)';
          ctx.lineWidth = 0.5 + rnd() * 1.2;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(sz * 0.3, gy + (rnd() - 0.5) * 6, sz * 0.7, gy + (rnd() - 0.5) * 6, sz, gy + (rnd() - 0.5) * 2);
          ctx.stroke();
        }
        if (rnd() > 0.5) {
          const kx = rnd() * sz;
          const ky = p * plank + plank / 2;
          ctx.strokeStyle = 'rgba(15,6,2,0.38)';
          ctx.lineWidth = 1.4;
          for (let e = 1; e < 4; e++) {
            ctx.beginPath();
            ctx.ellipse(kx, ky, 6 * e, 2.6 * e, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(8,4,2,0.75)';
        ctx.fillRect(0, p * plank, sz, 2);
      }
      const sheen = ctx.createLinearGradient(0, 0, 0, sz);
      sheen.addColorStop(0, 'rgba(255,235,200,0.07)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.05)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, sz, sz);
    }

    drawVelvet(ctx, sz) {
      const rnd = this.seededRand(7);
      ctx.fillStyle = '#7a1c22';
      ctx.fillRect(0, 0, sz, sz);
      for (let y = 0; y < sz; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,170,160,0.06)' : 'rgba(0,0,0,0.10)';
        ctx.fillRect(0, y, sz, 1.5);
      }
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,190,180,0.07)' : 'rgba(30,0,4,0.12)';
        ctx.fillRect(rnd() * sz, rnd() * sz, 1.5, 1.5);
      }
    }

    drawLeather(ctx, sz) {
      const rnd = this.seededRand(31);
      ctx.fillStyle = '#5d2d22';
      ctx.fillRect(0, 0, sz, sz);
      for (let i = 0; i < 1800; i++) {
        const x = rnd() * sz;
        const y = rnd() * sz;
        const r = 2 + rnd() * 3;
        ctx.strokeStyle = 'rgba(15,5,3,0.22)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,200,170,0.035)';
        ctx.fill();
      }
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = 'rgba(10,3,2,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const sy = rnd() * sz;
        ctx.moveTo(0, sy);
        ctx.bezierCurveTo(sz * 0.3, sy + (rnd() - 0.5) * 30, sz * 0.6, sy + (rnd() - 0.5) * 30, sz, sy + (rnd() - 0.5) * 20);
        ctx.stroke();
      }
    }

    getSurfaceTexture(kind, baseHex, repeatX = 5, repeatY = 4) {
      const key = `${kind}_${baseHex}_${repeatX}_${repeatY}`;
      if (this.surfaceTextures.has(key)) return this.surfaceTextures.get(key);

      const c = document.createElement('canvas');
      const hiResKinds = [
        'marble_grand',
        'marble_carpet',
        'museum_wall_linen',
        'theater_acoustic',
        'coffered_ceiling',
        'courtyard_stone',
        'wood_walnut',
        'velvet_red',
        'leather_brown'
      ];
      const sz = hiResKinds.includes(kind) ? 512 : 256;
      c.width = sz;
      c.height = sz;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, sz, sz);

      if (kind === 'marble_grand') {
        this.drawRealMarble(ctx, sz);
      } else if (kind === 'wood_walnut') {
        this.drawWalnut(ctx, sz);
      } else if (kind === 'velvet_red') {
        this.drawVelvet(ctx, sz);
      } else if (kind === 'leather_brown') {
        this.drawLeather(ctx, sz);
      } else if (kind === 'marble_grand_legacy') {
        // Sàn đá hoa cương bảo tàng chia ô đối xứng vân mây vàng kem & đường viền mảnh
        const half = sz / 2;
        for (let ty = 0; ty < 2; ty++) {
          for (let tx = 0; tx < 2; tx++) {
            const alt = (tx + ty) % 2 === 0;
            const ox = tx * half;
            const oy = ty * half;
            ctx.fillStyle = alt ? '#47433e' : '#3a3734';
            ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);
            ctx.strokeStyle = alt ? 'rgba(235, 210, 165, 0.14)' : 'rgba(218, 185, 120, 0.12)';
            ctx.lineWidth = 1.6;
            for (let v = 0; v < 5; v++) {
              const sy = oy + 24 + v * 46;
              ctx.beginPath();
              ctx.moveTo(ox + 4, sy);
              ctx.bezierCurveTo(
                ox + half * 0.35,
                sy + ((v % 2) * 2 - 1) * 18,
                ox + half * 0.65,
                sy - ((v % 2) * 2 - 1) * 18,
                ox + half - 4,
                sy + 6
              );
              ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(210, 174, 102, 0.22)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ox + 4, oy + 4, half - 8, half - 8);
          }
        }
        ctx.strokeStyle = 'rgba(18, 16, 15, 0.6)';
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, sz, sz);
        ctx.beginPath();
        ctx.moveTo(half, 0); ctx.lineTo(half, sz);
        ctx.moveTo(0, half); ctx.lineTo(sz, half);
        ctx.stroke();
      } else if (kind === 'marble_carpet') {
        // Thảm len dệt cao cấp màu đỏ đô - than chì phòng chiếu phim
        ctx.fillStyle = '#29171b';
        ctx.fillRect(0, 0, sz, sz);
        for (let y = 0; y < sz; y += 16) {
          for (let x = 0; x < sz; x += 16) {
            ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? 'rgba(185, 140, 72, 0.06)' : 'rgba(0, 0, 0, 0.12)';
            ctx.fillRect(x, y, 8, 8);
          }
        }
        ctx.strokeStyle = 'rgba(216, 176, 98, 0.11)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < sz; i += 64) {
          ctx.strokeRect(i + 8, 8, 48, sz - 16);
        }
      } else if (kind === 'museum_wall_linen') {
        this.drawPlaster(ctx, sz, baseHex);
      } else if (kind === 'museum_wall_linen_legacy') {
        // Tường thạch cao bọc vải nỉ tiêu âm phòng trưng bày tinh tế
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, sz, sz);
        for (let x = 0; x < sz; x += 8) {
          ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
          ctx.fillRect(x, 0, 4, sz);
        }
        for (let y = 0; y < sz; y += 8) {
          ctx.fillStyle = 'rgba(255,245,225,0.015)';
          ctx.fillRect(0, y, sz, 2);
        }
      } else if (kind === 'theater_acoustic') {
        this.drawAcousticWood(ctx, sz);
      } else if (kind === 'theater_acoustic_legacy') {
        // Vách nan gỗ tiêu âm kết hợp nỉ nhung phòng chiếu phim
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, sz, sz);
        for (let x = 0; x < sz; x += 24) {
          ctx.fillStyle = 'rgba(85, 50, 32, 0.28)';
          ctx.fillRect(x + 2, 0, 12, sz);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
          ctx.fillRect(x + 14, 0, 10, sz);
          ctx.fillStyle = 'rgba(215, 175, 102, 0.08)';
          ctx.fillRect(x + 2, 0, 2, sz);
        }
      } else if (kind === 'coffered_ceiling') {
        // Trần giật cấp ô vuông cổ điển viền đồng
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, sz, sz);
        const cell = sz / 2;
        for (let gy = 0; gy < 2; gy++) {
          for (let gx = 0; gx < 2; gx++) {
            const ox = gx * cell;
            const oy = gy * cell;
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(ox + 16, oy + 16, cell - 32, cell - 32);
            ctx.strokeStyle = 'rgba(204, 163, 84, 0.35)';
            ctx.lineWidth = 3;
            ctx.strokeRect(ox + 16, oy + 16, cell - 32, cell - 32);
            ctx.strokeStyle = 'rgba(255,235,195,0.12)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ox + 30, oy + 30, cell - 60, cell - 60);
          }
        }
      } else if (kind === 'courtyard_stone') {
        // Sân lát đá granite ngoại thất quảng trường bảo tàng
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, sz, sz);
        const step = sz / 4;
        for (let gy = 0; gy < 4; gy++) {
          for (let gx = 0; gx < 4; gx++) {
            const shade = ((gx * 7 + gy * 11) % 3) * 4 - 4;
            ctx.fillStyle = `rgba(${118 + shade}, ${116 + shade}, ${112 + shade}, 0.16)`;
            ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 2;
            ctx.strokeRect(gx * step, gy * step, step, step);
          }
        }
      } else if (kind === 'cave_earth' || kind === 'jungle_earth') {
        // Nền đất đá hang động / đường mòn chiến khu có sỏi và rêu
        for (let i = 0; i < 420; i++) {
          const x = (i * 53) % 256;
          const y = (i * 97) % 256;
          ctx.fillStyle = i % 5 === 0 ? 'rgba(65, 92, 52, 0.28)' : i % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(x, y, 2 + (i % 6), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 10; k++) {
          ctx.beginPath();
          ctx.moveTo((k * 43) % 256, (k * 71) % 256);
          ctx.lineTo(((k * 43) + 38) % 256, ((k * 71) + 19) % 256);
          ctx.stroke();
        }
      } else if (kind === 'bamboo_earth') {
        // Nền đất đầm kết hợp phên tre đan mộc mạc
        for (let y = 0; y < 256; y += 16) {
          for (let x = 0; x < 256; x += 16) {
            const even = ((x + y) / 16) % 2 === 0;
            ctx.fillStyle = even ? 'rgba(182, 146, 86, 0.22)' : 'rgba(92, 68, 34, 0.22)';
            ctx.fillRect(x + 1, y + 1, 14, 14);
          }
        }
      } else if (kind === 'rock_wall') {
        // Vách hang đá vôi phân tầng & vết rêu ẩm Việt Bắc
        for (let y = 0; y < 256; y += 24) {
          ctx.fillStyle = y % 48 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,245,230,0.05)';
          ctx.fillRect(0, y, 256, 20);
        }
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 4 === 0 ? 'rgba(58, 86, 46, 0.26)' : 'rgba(20, 18, 16, 0.24)';
          ctx.fillRect((i * 41) % 256, (i * 73) % 256, 8 + (i % 12), 5 + (i % 8));
        }
      } else if (kind === 'tent_canvas') {
        // Vải bạt dã chiến quân đội màu xanh ô-liu có đường chỉ may dọc
        for (let x = 0; x < 256; x += 32) {
          ctx.fillStyle = x % 64 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,220,0.04)';
          ctx.fillRect(x, 0, 32, 256);
          ctx.strokeStyle = 'rgba(30, 36, 24, 0.35)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      } else if (kind === 'bamboo_wall') {
        // Phên nứa đan vách lán
        for (let y = 0; y < 256; y += 16) {
          for (let x = 0; x < 256; x += 16) {
            const even = ((x + y) / 16) % 2 === 0;
            ctx.fillStyle = even ? 'rgba(196, 164, 96, 0.34)' : 'rgba(116, 88, 44, 0.3)';
            ctx.fillRect(x + 1, y + 1, 14, 14);
          }
        }
      } else if (kind === 'thatch_roof') {
        // Mái lá cọ lợp lán
        for (let i = 0; i < 360; i++) {
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(155, 126, 68, 0.45)' : 'rgba(65, 50, 24, 0.45)';
          ctx.lineWidth = 2;
          const x = (i * 47) % 256;
          const y = (i * 29) % 256;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (i % 5) - 2, y + 26);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.strokeRect(0, 0, 128, 128);
        ctx.strokeRect(128, 128, 128, 128);
      }

      // Hạt nhiễu vi mô giúp bề mặt có cảm giác vật liệu thật, bớt phẳng như nhựa
      {
        const img = ctx.getImageData(0, 0, sz, sz);
        const d = img.data;
        const nr = this.seededRand(sz * 31 + kind.length);
        const amp = kind === 'velvet_red' ? 8 : 14;
        for (let i = 0; i < d.length; i += 4) {
          const n = (nr() - 0.5) * amp;
          d[i] = Math.max(0, Math.min(255, d[i] + n));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
        }
        ctx.putImageData(img, 0, 0);
      }

      const tex = new global.THREE.CanvasTexture(c);
      tex.anisotropy = 8;
      tex.encoding = global.THREE.sRGBEncoding;
      tex.wrapS = global.THREE.RepeatWrapping;
      tex.wrapT = global.THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      this.surfaceTextures.set(key, tex);
      return tex;
    }

    getImageTexture(src) {
      if (!src) return null;
      if (this.imageTextures.has(src)) return this.imageTextures.get(src);
      const tex = this.textureLoader.load(src);
      tex.encoding = global.THREE.sRGBEncoding;
      this.imageTextures.set(src, tex);
      return tex;
    }

    computeDoorsForRoom(room, allRooms) {
      const doors = { north: [], south: [], west: [], east: [] };
      const eps = 0.25;
      const items = (this.store && this.store.state && this.store.state.items) || [];

      const addHorizontalDoors = (targetList, other, wallZ, x1, x2) => {
        const span = x2 - x1;
        if (span < 2.2) return;
        const midX = (x1 + x2) / 2;
        const screenItem = items.find(
          (it) =>
            it.type === 'cinema_screen' &&
            (it.roomId === room.id || it.roomId === other.id) &&
            Math.abs(it.z - wallZ) < 1.2 &&
            Math.abs(it.x - midX) < 2.5
        );
        if (screenItem && span >= 12) {
          const halfScreen = ((screenItem.w || 7.2) + 0.7) / 2;
          const leftEnd = screenItem.x - halfScreen;
          const rightStart = screenItem.x + halfScreen;
          if (leftEnd - x1 >= 2.2) {
            targetList.push({ center: (x1 + leftEnd) / 2, width: 2.4, target: other });
          }
          if (x2 - rightStart >= 2.2) {
            targetList.push({ center: (rightStart + x2) / 2, width: 2.4, target: other });
          }
        } else if (span >= 2.6) {
          targetList.push({ center: midX, width: 2.8, target: other });
        }
      };

      for (const other of allRooms) {
        if (other.id === room.id) continue;
        if (Math.abs(room.z - (other.z + other.depth)) < eps) {
          const x1 = Math.max(room.x, other.x);
          const x2 = Math.min(room.x + room.width, other.x + other.width);
          addHorizontalDoors(doors.north, other, room.z, x1, x2);
        }
        if (Math.abs((room.z + room.depth) - other.z) < eps) {
          const x1 = Math.max(room.x, other.x);
          const x2 = Math.min(room.x + room.width, other.x + other.width);
          addHorizontalDoors(doors.south, other, room.z + room.depth, x1, x2);
        }
        if (Math.abs(room.x - (other.x + other.width)) < eps) {
          const z1 = Math.max(room.z, other.z);
          const z2 = Math.min(room.z + room.depth, other.z + other.depth);
          if (z2 - z1 >= 2.6) doors.west.push({ center: (z1 + z2) / 2, width: 2.8, target: other });
        }
        if (Math.abs((room.x + room.width) - other.x) < eps) {
          const z1 = Math.max(room.z, other.z);
          const z2 = Math.min(room.z + room.depth, other.z + other.depth);
          if (z2 - z1 >= 2.6) doors.east.push({ center: (z1 + z2) / 2, width: 2.8, target: other });
        }
      }
      return doors;
    }

    rebuildScene() {
      const state = this.store.state;
      if (this.useFallback) return;

      const THREE = global.THREE;
      while (this.worldGroup.children.length > 0) this.worldGroup.remove(this.worldGroup.children[0]);
      while (this.ceilGroup.children.length > 0) this.ceilGroup.remove(this.ceilGroup.children[0]);
      this.interactiveMeshes = [];
      this.colliders = [];

      const themes = global.VietBacData.ROOM_THEMES;

      // Dựng cảnh quan núi đá vôi & rừng tre Việt Bắc 1947 bao quanh khu bảo tàng
      this.buildExteriorVietBacTerrain(state.rooms);

      state.rooms.forEach((room) => {
        const theme = themes[room.theme] || themes.cave_atk;
        const archType = theme.archType || 'cave_hut';
        const h = room.height || 4.8;
        const cx = room.x + room.width / 2;
        const cz = room.z + room.depth / 2;

        // Mặt nền phòng (Đá hoa cương sáng bóng hoặc thảm rạp trang nghiêm)
        const isFormalArch = ['museum_theater', 'museum_hall', 'gallery'].includes(archType);
        const repX = isFormalArch ? Math.max(4, Math.round(room.width / 2.2)) : 6;
        const repZ = isFormalArch ? Math.max(3, Math.round(room.depth / 2.2)) : 5;
        const floorTex = this.getSurfaceTexture(theme.floorPattern, theme.floorColor, repX, repZ);
        const floorMat = new THREE.MeshStandardMaterial({
          map: floorTex,
          bumpMap: floorTex,
          bumpScale: theme.floorPattern === 'marble_grand' ? 0.5 : 1.2,
          roughness: theme.floorPattern === 'marble_grand' ? 0.26 : theme.floorPattern === 'marble_carpet' ? 0.95 : 0.9,
          metalness: theme.floorPattern === 'marble_grand' ? 0.12 : 0.02
        });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(room.width, room.depth), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(cx, 0, cz);
        this.worldGroup.add(floor);

        // Vật liệu tường đặc trưng cho Khán phòng / Đại sảnh Bảo tàng / Hang đá / Lán nứa
        const wallTexKind =
          archType === 'museum_theater'
            ? 'theater_acoustic'
            : archType === 'museum_hall'
              ? 'museum_wall_linen'
              : archType === 'tent'
                ? 'tent_canvas'
                : archType === 'hut'
                  ? 'bamboo_wall'
                  : archType === 'gallery'
                    ? 'terrazzo'
                    : 'rock_wall';

        const wallTex = this.getSurfaceTexture(wallTexKind, theme.wallColor, isFormalArch ? 1 : 4, isFormalArch ? 1 : 2);
        const wallMat = new THREE.MeshStandardMaterial({
          map: wallTex,
          bumpMap: wallTex,
          bumpScale: archType === 'museum_theater' ? 1.6 : 0.8,
          roughness: isFormalArch ? 0.9 : 0.92
        });
        const trimMat = new THREE.MeshStandardMaterial({
          color: theme.trimColor,
          roughness: isFormalArch ? 0.36 : 0.72,
          metalness: isFormalArch ? 0.48 : 0.15
        });
        const doors = this.computeDoorsForRoom(room, state.rooms);

        this.buildWallWithDoors('north', room, doors.north, wallMat, trimMat, h, archType);
        this.buildWallWithDoors('south', room, doors.south, wallMat, trimMat, h, archType);
        this.buildWallWithDoors('west', room, doors.west, wallMat, trimMat, h, archType);
        this.buildWallWithDoors('east', room, doors.east, wallMat, trimMat, h, archType);

        // Dựng kiến trúc trần giật cấp, cột bổ trụ, thảm nghi lễ hoặc hang đá/lán trại
        this.buildRoomSpecificAtmosphere(room, theme, archType, doors, h);

        // Hệ thống chiếu sáng bảo tàng ấm áp, phân bổ đều toàn phòng
        if (isFormalArch) {
          if (room.width >= 22) {
            const range = Math.max(room.width * 0.65, room.depth * 1.45);
            const intens = (room.ambient ?? 0.92) * 0.78;
            const xs = [cx - room.width * 0.33, cx, cx + room.width * 0.33];
            const zs = [cz - room.depth * 0.24, cz + room.depth * 0.24];
            xs.forEach((lx) => {
              zs.forEach((lz) => {
                const pLight = new THREE.PointLight(0xffe9c6, intens, range);
                pLight.position.set(lx, h - 0.55, lz);
                this.worldGroup.add(pLight);
              });
            });
          } else {
            const tIntens = (room.ambient ?? 0.65) * 0.95;
            [cx - 3.6, cx + 3.6].forEach((lx) => {
              const tLight = new THREE.PointLight(0xffe2ba, tIntens, Math.max(room.width, room.depth) * 1.5);
              tLight.position.set(lx, h - 0.55, cz + 0.6);
              this.worldGroup.add(tLight);
            });
          }
        } else if (room.width >= 22) {
          const range = Math.max(room.width * 0.75, room.depth * 2.2);
          const intens = (room.ambient ?? 0.88) * 1.25;
          [cx - room.width * 0.32, cx, cx + room.width * 0.32].forEach((lx) => {
            const pLight = new THREE.PointLight(0xffcf87, intens, range);
            pLight.position.set(lx, h - 0.35, cz);
            this.worldGroup.add(pLight);
          });
        } else {
          const roomLight = new THREE.PointLight(0xffcf87, (room.ambient ?? 0.8) * 1.15, Math.max(room.width, room.depth) * 2.1);
          roomLight.position.set(cx, h - 0.85, cz);
          this.worldGroup.add(roomLight);
        }

        this.buildRoomHeaderPlaque(room, h);
      });

      state.items.forEach((item) => {
        this.buildItem3D(item);
      });
    }

    /**
     * Ngoại cảnh quảng trường đá granite & khuôn viên bảo tàng trang nghiêm (hoặc cảnh quan chiến khu cho theme hang/lán)
     */
    buildExteriorVietBacTerrain(rooms) {
      const THREE = global.THREE;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      rooms.forEach((r) => {
        minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.width);
        minZ = Math.min(minZ, r.z); maxZ = Math.max(maxZ, r.z + r.depth);
      });

      const isFormalMuseum = rooms.some((r) => {
        const t = global.VietBacData.ROOM_THEMES[r.theme];
        return t && ['museum_theater', 'museum_hall', 'gallery'].includes(t.archType);
      });

      if (isFormalMuseum) {
        const plazaCenter = [(minX + maxX) / 2, (minZ + maxZ) / 2];
        const plazaFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(96, 96),
          new THREE.MeshStandardMaterial({
            map: this.getSurfaceTexture('courtyard_stone', '#28292d', 20, 20),
            roughness: 0.78,
            metalness: 0.08
          })
        );
        plazaFloor.rotation.x = -Math.PI / 2;
        plazaFloor.position.set(plazaCenter[0], -0.14, plazaCenter[1]);
        this.worldGroup.add(plazaFloor);

        const terraceMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.65, metalness: 0.1 });
        const curbMat = new THREE.MeshStandardMaterial({ color: 0x56514b, roughness: 0.55 });
        const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xc89d47, roughness: 0.35, metalness: 0.52 });
        const planterMat = new THREE.MeshStandardMaterial({ color: 0x45413c, roughness: 0.7 });
        const shrubMat = new THREE.MeshStandardMaterial({ color: 0x264427, roughness: 0.85 });
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2d1e, roughness: 0.88 });
        const bollardLampMat = new THREE.MeshStandardMaterial({ color: 0xffe4b3, emissive: 0xffbf66, emissiveIntensity: 1.25 });

        // Bệ thềm đá hoa cương bao quanh mỗi khối nhà bảo tàng
        rooms.forEach((r) => {
          const padW = r.width + 2.8;
          const padD = r.depth + 2.8;
          const podium = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.13, padD), terraceMat);
          podium.position.set(r.x + r.width / 2, -0.075, r.z + r.depth / 2);
          const goldBand = new THREE.Mesh(new THREE.BoxGeometry(padW + 0.08, 0.025, padD + 0.08), brassTrimMat);
          goldBand.position.set(r.x + r.width / 2, -0.015, r.z + r.depth / 2);
          this.worldGroup.add(podium, goldBand);
        });

        // Bậc tam cấp sảnh đón phía Nam dẫn vào Phòng Chiếu phim
        for (let step = 0; step < 3; step++) {
          const sw = 9.2 + step * 0.7;
          const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.045, 0.55), curbMat);
          stepMesh.position.set(plazaCenter[0], -0.025 - step * 0.042, maxZ + 1.45 + step * 0.52);
          this.worldGroup.add(stepMesh);
        }

        // Trụ đèn sảnh đá & lư đồng nghi lễ hai bên bậc thềm
        [-5.3, 5.3].forEach((ux) => {
          const ped = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.68), curbMat);
          ped.position.set(ux, 0.46, maxZ + 1.65);
          const urnBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.36, 16), brassTrimMat);
          urnBody.position.set(ux, 1.1, maxZ + 1.65);
          this.worldGroup.add(ped, urnBody);
        });

        [[-4.4, maxZ + 3.4], [4.4, maxZ + 3.4], [-9.8, maxZ + 1.9], [9.8, maxZ + 1.9]].forEach(([bx, bz]) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.24), terraceMat);
          post.position.set(bx, 0.36, bz);
          const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 10), bollardLampMat);
          lantern.position.set(bx, 0.9, bz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.1, 4), brassTrimMat);
          cap.rotation.y = Math.PI / 4;
          cap.position.set(bx, 1.05, bz);
          this.worldGroup.add(post, lantern, cap);
        });

        // Bốn bồn cây cảnh cắt tỉa trang nghiêm ở 4 góc ngoài khuôn viên bảo tàng
        [
          [minX - 3.6, minZ - 2.6],
          [maxX + 3.6, minZ - 2.6],
          [minX - 3.6, maxZ + 2.2],
          [maxX + 3.6, maxZ + 2.2]
        ].forEach(([gx, gz]) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 2.2), planterMat);
          box.position.set(gx, 0.08, gz);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.8, 10), trunkMat);
          trunk.position.set(gx, 1.1, gz);
          const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.9, 10), shrubMat);
          tier1.position.set(gx, 2.25, gz);
          const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.4, 10), shrubMat);
          tier2.position.set(gx, 3.2, gz);
          this.worldGroup.add(box, trunk, tier1, tier2);
        });
        return;
      }

      const forestGround = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 90),
        new THREE.MeshStandardMaterial({
          map: this.getSurfaceTexture('jungle_earth', '#1d261a', 18, 18),
          roughness: 0.96
        })
      );
      forestGround.rotation.x = -Math.PI / 2;
      forestGround.position.set((minX + maxX) / 2, -0.04, (minZ + maxZ) / 2);
      this.worldGroup.add(forestGround);

      const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b3a36, roughness: 0.95 });
      const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4f7634, roughness: 0.72 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a4f23, roughness: 0.88 });

      // Các khối núi đá vôi & khóm tre bao quanh bên ngoài tường chu vi
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const rx = (minX + maxX) / 2 + Math.cos(ang) * ((maxX - minX) / 2 + 3.2 + (i % 3) * 1.4);
        const rz = (minZ + maxZ) / 2 + Math.sin(ang) * ((maxZ - minZ) / 2 + 3.2 + ((i + 1) % 3) * 1.4);

        if (i % 2 === 0) {
          const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + (i % 3) * 0.7, 0), rockMat);
          crag.scale.set(1.2, 2.2 + (i % 2) * 0.9, 1.1);
          crag.position.set(rx, 1.4, rz);
          crag.rotation.y = i * 0.6;
          this.worldGroup.add(crag);
        } else {
          // Bụi tre Việt Bắc 3 thân
          for (let b = 0; b < 3; b++) {
            const bx = rx + (b - 1) * 0.42;
            const bz = rz + ((b % 2) - 0.5) * 0.35;
            const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 5.4, 7), stalkMat);
            stalk.position.set(bx, 2.7, bz);
            stalk.rotation.z = (b - 1) * 0.07;
            const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.7, 7), leafMat);
            canopy.position.set(bx, 5.3, bz);
            this.worldGroup.add(stalk, canopy);
          }
        }
      }
    }

    /**
     * Kiến trúc đặc thù từng phòng: Vách đá & nhũ đá (Hang), Mái cọ & Cột tre (Lán), Mái bạt & Cọc lều (Lều chỉ huy)
     */
    buildRoomSpecificAtmosphere(room, theme, archType, doors, h) {
      const THREE = global.THREE;
      const cx = room.x + room.width / 2;
      const cz = room.z + room.depth / 2;
      const bambooMat = new THREE.MeshStandardMaterial({ color: 0x8d723b, roughness: 0.72 });
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x433f3a, roughness: 0.94 });
      const stalactiteMat = new THREE.MeshStandardMaterial({ color: 0x524c44, roughness: 0.9 });
      const lanternGlassMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9b26, emissiveIntensity: 1.5 });

      const isNearDoorOrDisplay = (px, pz) => {
        for (const d of doors.north) if (Math.abs(pz - room.z) < 1.3 && Math.abs(px - d.center) < 1.9) return true;
        for (const d of doors.south) if (Math.abs(pz - (room.z + room.depth)) < 1.3 && Math.abs(px - d.center) < 1.9) return true;
        for (const d of doors.west) if (Math.abs(px - room.x) < 1.3 && Math.abs(pz - d.center) < 1.9) return true;
        for (const d of doors.east) if (Math.abs(px - (room.x + room.width)) < 1.3 && Math.abs(pz - d.center) < 1.9) return true;

        // Tránh đặt cột tre hay khối đá chắn trước màn chiếu hoặc tranh tư liệu treo tường
        const items = this.store.state.items;
        for (const it of items) {
          if (it.roomId !== room.id) continue;
          if (it.type === 'cinema_screen' || it.type === 'wall_art') {
            const rot = it.rotation || 0;
            const spanX = Math.abs(Math.cos(rot)) * ((it.w || 3) / 2 + 0.6) + Math.abs(Math.sin(rot)) * 1.1;
            const spanZ = Math.abs(Math.sin(rot)) * ((it.w || 3) / 2 + 0.6) + Math.abs(Math.cos(rot)) * 1.1;
            if (Math.abs(px - it.x) < spanX && Math.abs(pz - it.z) < spanZ) return true;
          }
        }
        return false;
      };

      // 1. Trần phòng thuộc ceilGroup (tự ẩn khi sang Toàn cảnh 3D / Từ trên cao)
      if (archType === 'museum_theater') {
        const cofferTex = this.getSurfaceTexture('coffered_ceiling', theme.ceilingColor, 4, 3);
        const theaterCeil = new THREE.Mesh(
          new THREE.PlaneGeometry(room.width, room.depth),
          new THREE.MeshStandardMaterial({ map: cofferTex, roughness: 0.75 })
        );
        theaterCeil.rotation.x = Math.PI / 2;
        theaterCeil.position.set(cx, h, cz);
        this.ceilGroup.add(theaterCeil);

        // Viền đèn hắt trần giật cấp hổ phách dịu nhẹ trong rạp chiếu phim
        const coveMat = new THREE.MeshBasicMaterial({ color: 0xf7cf8a, transparent: true, opacity: 0.65 });
        const coveN = new THREE.Mesh(new THREE.BoxGeometry(room.width - 1.2, 0.05, 0.08), coveMat);
        coveN.position.set(cx, h - 0.08, room.z + 0.65);
        const coveS = coveN.clone();
        coveS.position.z = room.z + room.depth - 0.65;
        const coveW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, room.depth - 1.2), coveMat);
        coveW.position.set(room.x + 0.65, h - 0.08, cz);
        const coveE = coveW.clone();
        coveE.position.x = room.x + room.width - 0.65;
        this.ceilGroup.add(coveN, coveS, coveW, coveE);

        const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89f54, roughness: 0.32, metalness: 0.5 });
        const walnutMat = new THREE.MeshStandardMaterial({ color: 0x362218, roughness: 0.62 });
        const downGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc66e, emissiveIntensity: 1.1 });

        [[cx - 4.4, cz - 1.8], [cx + 4.4, cz - 1.8], [cx - 4.4, cz + 2.2], [cx + 4.4, cz + 2.2]].forEach(([dx, dz]) => {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.06, 16), brassMat);
          ring.position.set(dx, h - 0.03, dz);
          const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), downGlowMat);
          bulb.rotation.x = Math.PI / 2;
          bulb.position.set(dx, h - 0.062, dz);
          this.ceilGroup.add(ring, bulb);
        });

        // Thảm hành lang lối đi chính & thảm kết nối hai cửa vòm phòng chiếu
        const carpetMat = new THREE.MeshStandardMaterial({ color: 0x61171b, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
        const carpetTrimMat = new THREE.MeshStandardMaterial({ color: 0xc89f54, roughness: 0.45, metalness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
        const aisleCarpet = new THREE.Mesh(new THREE.PlaneGeometry(1.5, room.depth - 2.2), carpetMat);
        aisleCarpet.rotation.x = -Math.PI / 2;
        aisleCarpet.position.set(cx + 0.12, 0.008, cz + 0.65);
        this.worldGroup.add(aisleCarpet);
        [-0.75, 0.75].forEach((ox) => {
          const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.06, room.depth - 2.2), carpetTrimMat);
          edge.rotation.x = -Math.PI / 2;
          edge.position.set(cx + 0.12 + ox, 0.01, cz + 0.65);
          this.worldGroup.add(edge);
        });

        // Cột bổ trụ gỗ óc chó & đèn treo tường đồng thau dọc chu vi phòng chiếu
        [
          [room.x + 0.3, room.z + 0.3],
          [room.x + room.width - 0.3, room.z + 0.3],
          [room.x + 0.3, room.z + room.depth - 0.3],
          [room.x + room.width - 0.3, room.z + room.depth - 0.3],
          [room.x + 0.28, cz - 2.2],
          [room.x + 0.28, cz + 2.2],
          [room.x + room.width - 0.28, cz - 2.2],
          [room.x + room.width - 0.28, cz + 2.2]
        ].forEach(([px, pz]) => {
          if (isNearDoorOrDisplay(px, pz)) return;
          const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.28, h - 0.2, 0.28), walnutMat);
          pilaster.position.set(px, (h - 0.2) / 2, pz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), brassMat);
          cap.position.set(px, h - 0.24, pz);
          this.worldGroup.add(pilaster, cap);

          if (Math.abs(px - cx) > room.width * 0.4 && Math.abs(pz - cz) < room.depth * 0.35) {
            const sconceX = px < cx ? px + 0.18 : px - 0.18;
            const sconceArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.12), brassMat);
            sconceArm.position.set(sconceX, 2.55, pz);
            const sconceShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.2, 12), downGlowMat);
            sconceShade.position.set(sconceX, 2.68, pz);
            this.worldGroup.add(sconceArm, sconceShade);
          }
        });
      } else if (archType === 'museum_hall') {
        const cofferTex = this.getSurfaceTexture('coffered_ceiling', theme.ceilingColor, 9, 5);
        const hallCeil = new THREE.Mesh(
          new THREE.PlaneGeometry(room.width, room.depth),
          new THREE.MeshStandardMaterial({ map: cofferTex, roughness: 0.72 })
        );
        hallCeil.rotation.x = Math.PI / 2;
        hallCeil.position.set(cx, h, cz);
        this.ceilGroup.add(hallCeil);

        const beamMat = new THREE.MeshStandardMaterial({ color: 0x382419, roughness: 0.6 });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xcda456, roughness: 0.32, metalness: 0.5 });
        const marbleColMat = new THREE.MeshStandardMaterial({ color: 0x3a3734, roughness: 0.42, metalness: 0.08 });
        const skylightMat = new THREE.MeshStandardMaterial({
          color: 0xfff5e0,
          emissive: 0xffe4b5,
          emissiveIntensity: 0.46,
          roughness: 0.35
        });
        const sconceGlowMat = new THREE.MeshStandardMaterial({
          color: 0xfff2d6,
          emissive: 0xffc773,
          emissiveIntensity: 1.2
        });

        // Hệ dầm trần đại sảnh giật cấp & 3 giếng trời ánh sáng dịu trên mỗi khu trưng bày
        [-room.width / 3, room.width / 3].forEach((dx) => {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, room.depth - 0.4), beamMat);
          beam.position.set(cx + dx, h - 0.14, cz);
          const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, room.depth - 0.4), brassMat);
          goldStrip.position.set(cx + dx, h - 0.285, cz);
          this.ceilGroup.add(beam, goldStrip);
        });
        [-room.depth * 0.28, room.depth * 0.28].forEach((dz) => {
          const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(room.width - 0.4, 0.22, 0.32), beamMat);
          crossBeam.position.set(cx, h - 0.11, cz + dz);
          const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(room.width - 0.4, 0.025, 0.35), brassMat);
          goldStrip.position.set(cx, h - 0.225, cz + dz);
          this.ceilGroup.add(crossBeam, goldStrip);
        });

        [-10, 0, 10].forEach((sx) => {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 6.2), brassMat);
          frame.position.set(cx + sx, h - 0.06, cz);
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.85, 5.85), skylightMat);
          pane.rotation.x = Math.PI / 2;
          pane.position.set(cx + sx, h - 0.125, cz);
          this.ceilGroup.add(frame, pane);

          [-2.0, 2.0].forEach((lzOffset) => {
            const track = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 10), brassMat);
            track.position.set(cx + sx, h - 0.3, cz + lzOffset);
            const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 14), sconceGlowMat);
            lampHead.position.set(cx + sx, h - 0.52, cz + lzOffset);
            this.ceilGroup.add(track, lampHead);
          });
        });

        // Hệ thảm nhung đỏ viền chỉ vàng nghi lễ kết nối 2 cổng vòm và 3 phân khu trưng bày
        const carpetMat = new THREE.MeshStandardMaterial({
          color: 0x67191d,
          roughness: 0.88,
          polygonOffset: true,
          polygonOffsetFactor: -1
        });
        const carpetGoldMat = new THREE.MeshStandardMaterial({
          color: 0xcba152,
          roughness: 0.42,
          metalness: 0.35,
          polygonOffset: true,
          polygonOffsetFactor: -2
        });
        const addRunner = (rx, rz, rw, rd, layer = 0) => {
          const yBase = 0.007 + layer * 0.003;
          const base = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), carpetMat);
          base.rotation.x = -Math.PI / 2;
          base.position.set(rx, yBase, rz);
          const border = new THREE.Mesh(new THREE.PlaneGeometry(rw + 0.14, rd + 0.14), carpetGoldMat);
          border.rotation.x = -Math.PI / 2;
          border.position.set(rx, yBase - 0.0015, rz);
          this.worldGroup.add(border, base);
        };
        addRunner(cx, cz, room.width - 2.6, 1.85, 0); // Trục hành lang Đông - Tây nối 3 khu
        [-5.97, 5.97].forEach((px) => {
          addRunner(px, cz + room.depth * 0.25, 1.7, room.depth * 0.5 - 0.2, 1); // Thảm đón từ 2 cổng vòm Phòng 1
        });
        addRunner(cx, cz, 2.25, room.depth - 1.2, 2); // Trục trung tâm Bắc - Nam

        // Hàng cột bổ trụ đá hoa cương rãnh dọc chân đế đồng quanh chu vi & ranh giới phân khu
        const hallPilasterSpots = [
          [room.x + 0.28, room.z + 0.28],
          [room.x + room.width - 0.28, room.z + 0.28],
          [room.x + 0.28, room.z + room.depth - 0.28],
          [room.x + room.width - 0.28, room.z + room.depth - 0.28],
          [cx - 5.0, room.z + 0.28],
          [cx + 5.0, room.z + 0.28],
          [cx - 3.6, room.z + room.depth - 0.28],
          [cx + 3.6, room.z + room.depth - 0.28],
          [cx - 8.4, room.z + room.depth - 0.28],
          [cx + 8.4, room.z + room.depth - 0.28],
          [room.x + 0.28, cz - 4.5],
          [room.x + 0.28, cz + 4.5],
          [room.x + room.width - 0.28, cz - 4.5],
          [room.x + room.width - 0.28, cz + 4.5]
        ];
        hallPilasterSpots.forEach(([px, pz], idx) => {
          if (isNearDoorOrDisplay(px, pz)) return;
          const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), beamMat);
          colBase.position.set(px, 0.17, pz);
          const colBrassFoot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.48), brassMat);
          colBrassFoot.position.set(px, 0.36, pz);
          const colShaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, h - 0.68, 0.36), marbleColMat);
          colShaft.position.set(px, 0.38 + (h - 0.68) / 2, pz);
          const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), brassMat);
          colCap.position.set(px, h - 0.2, pz);
          this.worldGroup.add(colBase, colBrassFoot, colShaft, colCap);

          // Đèn tường pha lê - đồng thau trang nhã gắn trên bổ trụ
          if (idx >= 4) {
            const inwardX = Math.abs(px - room.x) < 1 ? px + 0.24 : Math.abs(px - (room.x + room.width)) < 1 ? px - 0.24 : px;
            const inwardZ = Math.abs(pz - room.z) < 1 ? pz + 0.24 : Math.abs(pz - (room.z + room.depth)) < 1 ? pz - 0.24 : pz;
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), brassMat);
            arm.position.set(inwardX, 3.05, inwardZ);
            const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.24, 12), sconceGlowMat);
            shade.position.set(inwardX, 3.22, inwardZ);
            this.worldGroup.add(arm, shade);
          }
        });
      } else if (archType === 'cave') {
        const caveCeil = new THREE.Mesh(
          new THREE.PlaneGeometry(room.width, room.depth),
          new THREE.MeshStandardMaterial({ map: this.getSurfaceTexture('rock_wall', theme.ceilingColor, 4, 4), roughness: 0.95 })
        );
        caveCeil.rotation.x = Math.PI / 2;
        caveCeil.position.set(cx, h, cz);
        this.ceilGroup.add(caveCeil);

        // Nhũ đá treo ở phần rìa hang (không che khuất màn chiếu và bảng tên giữa trần)
        for (let s = 0; s < 10; s++) {
          const sx = room.x + 1.1 + ((s * 3.1) % (room.width - 2.2));
          const sz = room.z + 1.2 + ((s * 3.7) % (room.depth - 2.4));
          if (sz < room.z + 3.2 && Math.abs(sx - cx) < 4.4) continue;
          if (Math.hypot(sx - cx, sz - cz) < 2.6) continue;
          const stal = new THREE.Mesh(new THREE.ConeGeometry(0.16 + (s % 3) * 0.06, 0.65 + (s % 2) * 0.3, 6), stalactiteMat);
          stal.rotation.x = Math.PI;
          stal.position.set(sx, h - 0.32, sz);
          this.ceilGroup.add(stal);
        }
      } else if (archType === 'hut' || archType === 'cave_hut') {
        // Mái lá cọ dốc chữ A neo khít đỉnh tường (không xệ thấp hai bên mép) + vì kèo tre & đầu hồi
        const thatchMat = new THREE.MeshStandardMaterial({
          map: this.getSurfaceTexture('thatch_roof', theme.ceilingColor, 5, 4),
          roughness: 0.94,
          side: THREE.DoubleSide
        });
        const pitchAngle = 0.20;
        const halfD = room.depth / 2;
        const slopeLen = halfD / Math.cos(pitchAngle) + 0.35;
        const rise = halfD * Math.tan(pitchAngle);
        const midY = h + rise / 2;

        const pitchLeft = new THREE.Mesh(new THREE.PlaneGeometry(room.width, slopeLen), thatchMat);
        pitchLeft.rotation.x = Math.PI / 2 + pitchAngle;
        pitchLeft.position.set(cx, midY, cz - halfD / 2);
        const pitchRight = new THREE.Mesh(new THREE.PlaneGeometry(room.width, slopeLen), thatchMat);
        pitchRight.rotation.x = Math.PI / 2 - pitchAngle;
        pitchRight.position.set(cx, midY, cz + halfD / 2);
        const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, room.width, 10), bambooMat);
        ridgeBeam.rotation.z = Math.PI / 2;
        ridgeBeam.position.set(cx, h + rise, cz);
        this.ceilGroup.add(pitchLeft, pitchRight, ridgeBeam);

        const gableShape = new THREE.Shape();
        gableShape.moveTo(-halfD, 0);
        gableShape.lineTo(halfD, 0);
        gableShape.lineTo(0, rise);
        gableShape.closePath();
        const gableGeo = new THREE.ShapeGeometry(gableShape);
        const gableMat = new THREE.MeshStandardMaterial({
          map: this.getSurfaceTexture(archType === 'hut' ? 'bamboo_wall' : 'rock_wall', theme.wallColor, 2, 1),
          roughness: 0.92,
          side: THREE.DoubleSide
        });
        [room.x + 0.11, room.x + room.width - 0.11].forEach((gx) => {
          const gable = new THREE.Mesh(gableGeo, gableMat);
          gable.rotation.y = Math.PI / 2;
          gable.position.set(gx, h, cz);
          this.ceilGroup.add(gable);
        });

        const beamOffsets = room.width >= 22 ? [-0.36, -0.18, 0.18, 0.36] : [-0.3, 0.3];
        beamOffsets.forEach((r) => {
          const bx = cx + r * room.width;
          const crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, room.depth - 0.3, 8), bambooMat);
          crossBeam.rotation.x = Math.PI / 2;
          crossBeam.position.set(bx, h - 0.12, cz);
          const kingPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, rise + 0.12, 8), bambooMat);
          kingPost.position.set(bx, h - 0.12 + (rise + 0.12) / 2, cz);
          this.ceilGroup.add(crossBeam, kingPost);
        });
      } else if (archType === 'tent') {
        // Mái bạt lều chỉ huy quân sự căng dây dốc neo khít đỉnh tường + xà nóc & đầu hồi
        const tentRoofMat = new THREE.MeshStandardMaterial({
          map: this.getSurfaceTexture('tent_canvas', theme.ceilingColor, 5, 4),
          roughness: 0.88,
          side: THREE.DoubleSide
        });
        const pitchAngle = 0.18;
        const halfD = room.depth / 2;
        const slopeLen = halfD / Math.cos(pitchAngle) + 0.3;
        const rise = halfD * Math.tan(pitchAngle);
        const midY = h + rise / 2;

        const tentL = new THREE.Mesh(new THREE.PlaneGeometry(room.width, slopeLen), tentRoofMat);
        tentL.rotation.x = Math.PI / 2 + pitchAngle;
        tentL.position.set(cx, midY, cz - halfD / 2);
        const tentR = new THREE.Mesh(new THREE.PlaneGeometry(room.width, slopeLen), tentRoofMat);
        tentR.rotation.x = Math.PI / 2 - pitchAngle;
        tentR.position.set(cx, midY, cz + halfD / 2);
        const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, room.width, 10), bambooMat);
        ridge.rotation.z = Math.PI / 2;
        ridge.position.set(cx, h + rise, cz);
        this.ceilGroup.add(tentL, tentR, ridge);

        const gableShape = new THREE.Shape();
        gableShape.moveTo(-halfD, 0);
        gableShape.lineTo(halfD, 0);
        gableShape.lineTo(0, rise);
        gableShape.closePath();
        const gableGeo = new THREE.ShapeGeometry(gableShape);
        [room.x + 0.11, room.x + room.width - 0.11].forEach((gx) => {
          const gable = new THREE.Mesh(gableGeo, tentRoofMat);
          gable.rotation.y = Math.PI / 2;
          gable.position.set(gx, h, cz);
          this.ceilGroup.add(gable);
        });
      } else {
        const ceil = new THREE.Mesh(
          new THREE.PlaneGeometry(room.width, room.depth),
          new THREE.MeshStandardMaterial({ color: theme.ceilingColor, roughness: 0.9 })
        );
        ceil.rotation.x = Math.PI / 2;
        ceil.position.set(cx, h, cz);
        this.ceilGroup.add(ceil);
      }

      // Đèn bão / Đèn lồng treo cao sát xà nóc (chỉ dùng cho kiến trúc hang đá / lán trại)
      if (!['museum_theater', 'museum_hall', 'gallery'].includes(archType)) {
        const roofApex =
          archType === 'hut' || archType === 'cave_hut'
            ? h + (room.depth / 2) * Math.tan(0.20)
            : archType === 'tent'
              ? h + (room.depth / 2) * Math.tan(0.18)
              : h;
        const lanternXs = room.width >= 22 ? [cx - room.width * 0.33, cx, cx + room.width * 0.33] : [cx];
        lanternXs.forEach((lx) => {
          const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 12), lanternGlassMat);
          lantern.position.set(lx, roofApex - 0.45, cz);
          this.ceilGroup.add(lantern);
        });
      }

      // 2. Các tảng đá vôi gồ ghề sát mép tường cho Hang đá (giữ trong 0.4m sát tường để không cản đường đi)
      if (archType === 'cave' || archType === 'cave_hut') {
        const perimeterPoints = [
          [room.x + 0.35, room.z + 0.35],
          [room.x + room.width - 0.35, room.z + 0.35],
          [room.x + 0.35, room.z + room.depth - 0.35],
          [room.x + room.width - 0.35, room.z + room.depth - 0.35],
          [room.x + room.width * 0.28, room.z + 0.28],
          [room.x + room.width * 0.72, room.z + 0.28],
          [room.x + 0.28, room.z + room.depth * 0.32],
          [room.x + room.width - 0.28, room.z + room.depth * 0.68]
        ];
        perimeterPoints.forEach(([rx, rz], idx) => {
          if (isNearDoorOrDisplay(rx, rz)) return;
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (idx % 3) * 0.14, 0), rockMat);
          rock.scale.set(1.1, 2.8 + (idx % 2) * 1.1, 1.1);
          rock.position.set(rx, 1.1, rz);
          rock.rotation.y = idx * 0.8;
          this.worldGroup.add(rock);
        });
      }

      // 3. Cột tre, cọc lều & đèn bão treo tường cho Lán nứa và Lều chỉ huy
      if (archType === 'hut' || archType === 'cave_hut' || archType === 'tent') {
        const postSpots = [
          [room.x + 0.28, room.z + 0.28],
          [room.x + room.width - 0.28, room.z + 0.28],
          [room.x + 0.28, room.z + room.depth - 0.28],
          [room.x + room.width - 0.28, room.z + room.depth - 0.28],
          [cx, room.z + 0.28],
          [cx, room.z + room.depth - 0.28]
        ];
        postSpots.forEach(([px, pz], idx) => {
          if (isNearDoorOrDisplay(px, pz)) return;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, h - 0.3, 10), bambooMat);
          post.position.set(px, (h - 0.3) / 2, pz);
          this.worldGroup.add(post);

          if (idx < 4) {
            const wallLamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), lanternGlassMat);
            wallLamp.position.set(px + (px < cx ? 0.14 : -0.14), 2.3, pz + (pz < cz ? 0.14 : -0.14));
            this.worldGroup.add(wallLamp);
          }
        });
      }

      // 4. Bụi tre xanh góc phòng Lều Chỉ Huy để tạo cảm giác lều dựng giữa rừng tre Việt Bắc
      if (archType === 'tent') {
        const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4b7433 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a27 });
        [[room.x + 0.45, room.z + 0.45], [room.x + room.width - 0.45, room.z + 0.45]].forEach(([bx, bz]) => {
          if (isNearDoorOrDisplay(bx, bz)) return;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.6, 8), stalkMat);
          stalk.position.set(bx, 1.8, bz);
          const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 7), leafMat);
          foliage.position.set(bx, 3.4, bz);
          this.worldGroup.add(stalk, foliage);
        });
      }
    }

    buildWallWithDoors(side, room, doorList, wallMat, trimMat, h, archType) {
      const THREE = global.THREE;
      const isFormalArch = ['museum_theater', 'museum_hall', 'gallery'].includes(archType);
      const thick = 0.22;
      const doorHeight = isFormalArch ? 3.25 : 3.1;

      const walnutTex = isFormalArch ? this.getSurfaceTexture('wood_walnut', '#5a3620', 1, 1) : null;
      const marbleTrimTex = isFormalArch ? this.getSurfaceTexture('marble_grand', '#6d665b', 1, 1) : null;
      const walnutMat = isFormalArch
        ? new THREE.MeshStandardMaterial({ map: walnutTex, bumpMap: walnutTex, bumpScale: 0.6, color: 0xd6c2b0, roughness: 0.5, metalness: 0.06 })
        : null;
      const plinthMat = isFormalArch
        ? new THREE.MeshStandardMaterial({ map: marbleTrimTex, color: 0x8d867c, roughness: 0.3, metalness: 0.1 })
        : null;
      const pilasterMat = isFormalArch
        ? new THREE.MeshStandardMaterial({ map: marbleTrimTex, color: 0xcfc8bc, roughness: 0.32, metalness: 0.08 })
        : null;
      const thresholdMat = isFormalArch
        ? new THREE.MeshStandardMaterial({ color: 0xc89e4e, roughness: 0.35, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 })
        : null;

      const isHorizontal = side === 'north' || side === 'south';
      const startCoord = isHorizontal ? room.x : room.z;
      const endCoord = isHorizontal ? room.x + room.width : room.z + room.depth;
      const fixedCoord =
        side === 'north'
          ? room.z + thick / 2
          : side === 'south'
            ? room.z + room.depth - thick / 2
            : side === 'west'
              ? room.x + thick / 2
              : room.x + room.width - thick / 2;

      const sorted = [...doorList].sort((a, b) => a.center - b.center);
      let cursor = startCoord;

      const addSegment = (segStart, segEnd, segHeight, yOffset) => {
        const len = segEnd - segStart;
        if (len <= 0.05) return;
        const mid = (segStart + segEnd) / 2;
        const geo = isHorizontal
          ? new THREE.BoxGeometry(len, segHeight, thick)
          : new THREE.BoxGeometry(thick, segHeight, len);
        const mesh = new THREE.Mesh(geo, wallMat);
        if (isFormalArch) this.scaleBoxUV(geo, len / 2.6, segHeight / 2.6);
        mesh.position.set(isHorizontal ? mid : fixedCoord, yOffset + segHeight / 2, isHorizontal ? fixedCoord : mid);
        this.worldGroup.add(mesh);

        if (isFormalArch) {
          // Phào chỉ trần giật cấp trên mọi đoạn tường
          const crownGeo = isHorizontal
            ? new THREE.BoxGeometry(len, 0.18, thick + 0.12)
            : new THREE.BoxGeometry(thick + 0.12, 0.18, len);
          const crown = new THREE.Mesh(crownGeo, walnutMat);
          crown.position.set(mesh.position.x, h - 0.09, mesh.position.z);
          const crownTrimGeo = isHorizontal
            ? new THREE.BoxGeometry(len, 0.035, thick + 0.14)
            : new THREE.BoxGeometry(thick + 0.14, 0.035, len);
          const crownTrim = new THREE.Mesh(crownTrimGeo, trimMat);
          crownTrim.position.set(mesh.position.x, h - 0.195, mesh.position.z);
          this.worldGroup.add(crown, crownTrim);

          if (yOffset === 0) {
            // Len chân tường đá + lam gỗ gụ ốp tường + chỉ đồng thau trang nghiêm
            const plinthGeo = isHorizontal
              ? new THREE.BoxGeometry(len, 0.14, thick + 0.07)
              : new THREE.BoxGeometry(thick + 0.07, 0.14, len);
            const plinth = new THREE.Mesh(plinthGeo, plinthMat);
            plinth.position.set(mesh.position.x, 0.07, mesh.position.z);

            const wainscotGeo = isHorizontal
              ? new THREE.BoxGeometry(len, 0.82, thick + 0.045)
              : new THREE.BoxGeometry(thick + 0.045, 0.82, len);
            const wainscot = new THREE.Mesh(wainscotGeo, walnutMat);
            this.scaleBoxUV(wainscotGeo, len / 1.6, 0.82 / 1.6);
            wainscot.position.set(mesh.position.x, 0.55, mesh.position.z);

            const railGeo = isHorizontal
              ? new THREE.BoxGeometry(len, 0.045, thick + 0.065)
              : new THREE.BoxGeometry(thick + 0.065, 0.045, len);
            const rail = new THREE.Mesh(railGeo, trimMat);
            rail.position.set(mesh.position.x, 0.98, mesh.position.z);
            this.worldGroup.add(plinth, wainscot, rail);
          }
        } else if (yOffset === 0) {
          // Chân tường đá / thanh nẹp tre ngang
          const baseGeo = isHorizontal
            ? new THREE.BoxGeometry(len, 0.22, thick + 0.04)
            : new THREE.BoxGeometry(thick + 0.04, 0.22, len);
          const baseMesh = new THREE.Mesh(baseGeo, trimMat);
          baseMesh.position.set(mesh.position.x, 0.11, mesh.position.z);
          this.worldGroup.add(baseMesh);
        }
      };

      sorted.forEach((d) => {
        const dStart = Math.max(startCoord + 0.4, d.center - d.width / 2);
        const dEnd = Math.min(endCoord - 0.4, d.center + d.width / 2);
        addSegment(cursor, dStart, h, 0);
        addSegment(dStart, dEnd, h - doorHeight, doorHeight);

        if (isFormalArch) {
          const portalMid = (dStart + dEnd) / 2;
          const portalSpan = dEnd - dStart;
          const lintelGeo = isHorizontal
            ? new THREE.BoxGeometry(portalSpan + 0.36, 0.28, thick + 0.16)
            : new THREE.BoxGeometry(thick + 0.16, 0.28, portalSpan + 0.36);
          const lintel = new THREE.Mesh(lintelGeo, walnutMat);
          lintel.position.set(isHorizontal ? portalMid : fixedCoord, doorHeight + 0.05, isHorizontal ? fixedCoord : portalMid);

          const lintelGoldGeo = isHorizontal
            ? new THREE.BoxGeometry(portalSpan + 0.4, 0.045, thick + 0.18)
            : new THREE.BoxGeometry(thick + 0.18, 0.045, portalSpan + 0.4);
          const lintelGold = new THREE.Mesh(lintelGoldGeo, trimMat);
          lintelGold.position.set(lintel.position.x, doorHeight + 0.21, lintel.position.z);

          const sillGeo = isHorizontal
            ? new THREE.PlaneGeometry(portalSpan, thick + 0.08)
            : new THREE.PlaneGeometry(thick + 0.08, portalSpan);
          const sill = new THREE.Mesh(sillGeo, thresholdMat);
          sill.rotation.x = -Math.PI / 2;
          sill.position.set(isHorizontal ? portalMid : fixedCoord, 0.012, isHorizontal ? fixedCoord : portalMid);
          this.worldGroup.add(lintel, lintelGold, sill);

          // Hai trụ đá hoa cương - gỗ gụ hai bên cổng thông phòng
          [dStart, dEnd].forEach((edgePos) => {
            const px = isHorizontal ? edgePos : fixedCoord;
            const pz = isHorizontal ? fixedCoord : edgePos;
            const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), plinthMat);
            pBase.position.set(px, 0.12, pz);
            const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, doorHeight - 0.3, 0.28), pilasterMat);
            pShaft.position.set(px, 0.24 + (doorHeight - 0.3) / 2, pz);
            const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.38), trimMat);
            pCap.position.set(px, doorHeight - 0.06, pz);
            this.worldGroup.add(pBase, pShaft, pCap);
          });
        } else {
          // Khung cửa vòm đá hoặc cổng tre buộc lạt
          const lintelGeo = isHorizontal
            ? new THREE.BoxGeometry(dEnd - dStart + 0.22, 0.22, thick + 0.14)
            : new THREE.BoxGeometry(thick + 0.14, 0.22, dEnd - dStart + 0.22);
          const lintel = new THREE.Mesh(lintelGeo, trimMat);
          lintel.position.set(isHorizontal ? (dStart + dEnd) / 2 : fixedCoord, doorHeight, isHorizontal ? fixedCoord : (dStart + dEnd) / 2);
          this.worldGroup.add(lintel);

          // Hai trụ tre / đá hai bên cửa thông phòng
          [dStart, dEnd].forEach((edgePos) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, doorHeight, 8), trimMat);
            post.position.set(isHorizontal ? edgePos : fixedCoord, doorHeight / 2, isHorizontal ? fixedCoord : edgePos);
            this.worldGroup.add(post);
          });
        }

        cursor = dEnd;
      });

      addSegment(cursor, endCoord, h, 0);
    }

    buildRoomHeaderPlaque(room, h) {
      const THREE = global.THREE;
      const theme = global.VietBacData.ROOM_THEMES[room.theme] || {};
      const isFormalArch = ['museum_theater', 'museum_hall', 'gallery'].includes(theme.archType);

      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 144;
      const ctx = c.getContext('2d');
      ctx.fillStyle = isFormalArch ? '#171416' : '#241a12';
      ctx.fillRect(0, 0, 768, 144);
      ctx.strokeStyle = '#d9b061';
      ctx.lineWidth = isFormalArch ? 5 : 6;
      ctx.strokeRect(8, 8, 752, 128);
      if (isFormalArch) {
        ctx.strokeStyle = 'rgba(217, 176, 97, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(15, 15, 738, 114);
      }

      const titleStr = room.code.toUpperCase() + ': ' + room.name.toUpperCase();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8da96';
      let titleSize = 28;
      ctx.font = `700 ${titleSize}px "Playfair Display", Georgia, serif`;
      while (ctx.measureText(titleStr).width > 700 && titleSize > 16) {
        titleSize -= 2;
        ctx.font = `700 ${titleSize}px "Playfair Display", Georgia, serif`;
      }
      ctx.fillText(titleStr, 384, 62, 710);

      const subStr = room.subtitle || '';
      ctx.fillStyle = '#ded5c3';
      let subSize = 18;
      ctx.font = `400 ${subSize}px "Be Vietnam Pro", sans-serif`;
      while (ctx.measureText(subStr).width > 700 && subSize > 12) {
        subSize -= 1;
        ctx.font = `400 ${subSize}px "Be Vietnam Pro", sans-serif`;
      }
      ctx.fillText(subStr, 384, 104, 710);

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;

      const signGroup = new THREE.Group();
      const signW = 3.6;
      const signH = 0.68;
      const boardThick = 0.06;

      // Bảng gỗ/đồng treo 2 mặt độc lập (mặt trước và mặt sau đều đọc thuận chiều từ trái sang phải)
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(signW + 0.08, signH + 0.08, boardThick),
        new THREE.MeshStandardMaterial({
          color: isFormalArch ? 0x2a1d15 : 0x3b2818,
          roughness: isFormalArch ? 0.45 : 0.78,
          metalness: isFormalArch ? 0.25 : 0
        })
      );
      signGroup.add(board);

      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), faceMat);
      frontFace.position.z = boardThick / 2 + 0.005;
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), faceMat);
      backFace.position.z = -(boardThick / 2 + 0.005);
      backFace.rotation.y = Math.PI;
      signGroup.add(frontFace, backFace);

      // Hai ty treo đồng thau mảnh lên trần (hoặc dây treo mái dốc cho kiến trúc lán)
      const isPitched = ['hut', 'cave_hut', 'tent'].includes(theme.archType);
      const slopeTan = theme.archType === 'tent' ? Math.tan(0.18) : Math.tan(0.20);
      const roofHeightAtZ = (wz) => {
        if (!isPitched) return h;
        const halfD = room.depth / 2;
        const distFromCenterZ = Math.min(halfD, Math.abs(wz - (room.z + halfD)));
        return h + (halfD - distFromCenterZ) * slopeTan;
      };

      const signY = h >= 5.8 ? Math.min(5.15, h - 1.45) : Math.min(3.72, h - 1.05);
      const ropeLen = Math.max(0.35, roofHeightAtZ(room.z + room.depth / 2) - signY - signH / 2);
      const ropeMat = new THREE.MeshStandardMaterial({
        color: isFormalArch ? 0xc89d47 : 0x8d723b,
        roughness: isFormalArch ? 0.35 : 0.85,
        metalness: isFormalArch ? 0.52 : 0
      });
      [-signW * 0.38, signW * 0.38].forEach((rx) => {
        const rope = new THREE.Mesh(
          new THREE.CylinderGeometry(isFormalArch ? 0.012 : 0.018, isFormalArch ? 0.012 : 0.018, ropeLen, 8),
          ropeMat
        );
        rope.position.set(rx, signH / 2 + ropeLen / 2, 0);
        signGroup.add(rope);
      });

      // Xoay bảng vuông góc với hướng vào phòng để đọc rõ ngay từ cả 2 đầu phòng
      const spawnYaw = room.spawn?.yaw ?? 0;
      signGroup.rotation.y = Math.abs(Math.sin(spawnYaw)) > 0.7 ? Math.PI / 2 : 0;
      signGroup.position.set(room.x + room.width / 2, signY, room.z + room.depth / 2);
      this.ceilGroup.add(signGroup);

      // Các bảng phân khu 2 mặt bên trong đại sảnh trưng bày tổng hợp
      if (Array.isArray(room.subZones)) {
        const zoneY = h >= 5.8 ? Math.min(4.78, h - 1.8) : Math.min(3.62, h - 1.15);
        const zoneW = 2.4;
        const zoneH = 0.44;
        const zoneThick = 0.045;
        room.subZones.forEach((sz) => {
          const zRopeLen = Math.max(0.3, roofHeightAtZ(sz.z) - zoneY - zoneH / 2);
          const zc = document.createElement('canvas');
          zc.width = 512;
          zc.height = 92;
          const zctx = zc.getContext('2d');
          zctx.fillStyle = isFormalArch ? '#171416' : '#2a1d12';
          zctx.fillRect(0, 0, 512, 92);
          zctx.strokeStyle = '#d9b061';
          zctx.lineWidth = 4;
          zctx.strokeRect(5, 5, 502, 82);
          zctx.fillStyle = '#f8da96';
          zctx.textAlign = 'center';
          zctx.textBaseline = 'middle';
          let fSize = 21;
          zctx.font = `700 ${fSize}px "Be Vietnam Pro", sans-serif`;
          while (zctx.measureText(sz.title).width > 470 && fSize > 13) {
            fSize -= 1;
            zctx.font = `700 ${fSize}px "Be Vietnam Pro", sans-serif`;
          }
          zctx.fillText(sz.title, 256, 47, 476);

          const zTex = new THREE.CanvasTexture(zc);
          zTex.encoding = THREE.sRGBEncoding;
          const zGrp = new THREE.Group();
          const zBoard = new THREE.Mesh(
            new THREE.BoxGeometry(zoneW + 0.06, zoneH + 0.06, zoneThick),
            new THREE.MeshStandardMaterial({
              color: isFormalArch ? 0x2a1d15 : 0x3b2818,
              roughness: isFormalArch ? 0.45 : 0.78,
              metalness: isFormalArch ? 0.25 : 0
            })
          );
          const zFaceMat = new THREE.MeshBasicMaterial({ map: zTex });
          const zFront = new THREE.Mesh(new THREE.PlaneGeometry(zoneW, zoneH), zFaceMat);
          zFront.position.z = zoneThick / 2 + 0.004;
          const zBack = new THREE.Mesh(new THREE.PlaneGeometry(zoneW, zoneH), zFaceMat);
          zBack.position.z = -(zoneThick / 2 + 0.004);
          zBack.rotation.y = Math.PI;
          zGrp.add(zBoard, zFront, zBack);

          [-zoneW * 0.36, zoneW * 0.36].forEach((rx) => {
            const zRope = new THREE.Mesh(
              new THREE.CylinderGeometry(isFormalArch ? 0.011 : 0.014, isFormalArch ? 0.011 : 0.014, zRopeLen, 8),
              ropeMat
            );
            zRope.position.set(rx, zoneH / 2 + zRopeLen / 2, 0);
            zGrp.add(zRope);
          });
          zGrp.position.set(sz.x, zoneY, sz.z);
          this.ceilGroup.add(zGrp);
        });
      }
    }

    makeTextLabelTexture(title, year) {
      const c = document.createElement('canvas');
      c.width = 384;
      c.height = 96;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#171314';
      ctx.fillRect(0, 0, 384, 96);
      ctx.strokeStyle = '#d4aa5b';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, 378, 90);
      ctx.fillStyle = '#e7c375';
      ctx.font = '600 16px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(year || '1947', 192, 28);
      ctx.fillStyle = '#f6f0e4';
      ctx.font = '600 19px "Be Vietnam Pro", sans-serif';
      const shortTitle = title.length > 32 ? title.slice(0, 30) + '…' : title;
      ctx.fillText(shortTitle, 192, 64);
      return new global.THREE.CanvasTexture(c);
    }

    buildRealisticCinemaRow(group, item, isFormalRoom, matTimber, matBrass) {
      const THREE = global.THREE;
      const rw = item.w || 4.8;
      const seats = Math.max(2, Math.round(rw / 1.05));
      const pitch = rw / seats;
      const velvetTex = this.getSurfaceTexture('velvet_red', '#7a1c22', 4, 4);
      const seatMat = new THREE.MeshStandardMaterial({
        map: velvetTex,
        bumpMap: velvetTex,
        bumpScale: 0.4,
        color: isFormalRoom ? 0xffffff : 0xd9a090,
        roughness: 0.94,
        metalness: 0
      });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d1c1e, roughness: 0.42, metalness: 0.8 });
      const label = `${item.title} \u2014 Nh\u1ea5p \u0111\u1ec3 ng\u1ed3i xem phim`;
      const mk = (geo, mat, x, y, z, rx) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        group.add(m);
        return m;
      };

      this.addBlobShadow(group, rw + 0.7, (item.d || 0.85) + 0.55, 0.85);

      for (let i = 0; i < seats; i++) {
        const sx = -rw / 2 + (i + 0.5) * pitch;
        const sw = pitch - 0.13;
        const cushion = mk(this.roundedBoxGeo(sw, 0.14, 0.54, 0.05), seatMat, sx, 0.47, -0.03, 0.05);
        const back = mk(this.roundedBoxGeo(sw, 0.72, 0.11, 0.045), seatMat, sx, 0.9, 0.27, 0.13);
        cushion.userData = { itemId: item.id, label, isSeat: true };
        back.userData = { itemId: item.id, label, isSeat: true };
        this.interactiveMeshes.push(cushion, back);
        // Khung sắt dưới ghế & tấm ốp gỗ lưng ghế
        mk(this.roundedBoxGeo(sw - 0.06, 0.3, 0.05, 0.015), ironMat, sx, 0.22, 0.24, 0);
        mk(this.roundedBoxGeo(sw - 0.1, 0.5, 0.025, 0.012), matTimber, sx, 0.86, 0.335, 0.13);
        const plate = mk(new THREE.BoxGeometry(0.08, 0.035, 0.008), matBrass, sx, 1.08, 0.335, 0.13);
        plate.position.z += 0.012;
      }

      for (let i = 0; i <= seats; i++) {
        const ax = -rw / 2 + i * pitch;
        const isEnd = i === 0 || i === seats;
        // Tay vịn gỗ óc chó + trụ chống bằng sắt
        mk(this.roundedBoxGeo(0.075, 0.055, 0.52, 0.025), matTimber, ax, 0.68, -0.02, 0);
        mk(this.roundedBoxGeo(0.05, 0.5, 0.56, 0.015), isEnd ? matTimber : ironMat, ax, 0.25, 0.0, 0);
        mk(this.roundedBoxGeo(0.05, 0.14, 0.08, 0.015), ironMat, ax, 0.6, -0.17, 0);
        if (isEnd) {
          mk(this.roundedBoxGeo(0.06, 0.98, 0.14, 0.02), matTimber, ax, 0.62, 0.3, 0.13);
        }
        mk(this.roundedBoxGeo(0.13, 0.025, 0.58, 0.01), ironMat, ax, 0.0125, 0.0, 0);
      }
    }

    buildRealisticBench(group, item, isFormalRoom, matTimber, matBrass) {
      const THREE = global.THREE;
      const bw = item.w || 2.0;
      const bd = item.d || 0.65;
      const leatherTex = this.getSurfaceTexture('leather_brown', '#5d2d22', 4, 3);
      const seatMat = new THREE.MeshStandardMaterial({
        map: leatherTex,
        bumpMap: leatherTex,
        bumpScale: 0.7,
        color: isFormalRoom ? 0xe0c4b4 : 0xb89478,
        roughness: 0.58,
        metalness: 0.02
      });
      const label = `${item.title} \u2014 Nh\u1ea5p \u0111\u1ec3 ng\u1ed3i ngh\u1ec9`;
      this.addBlobShadow(group, bw + 0.6, bd + 0.6, 0.8);
      const seat = new THREE.Mesh(this.roundedBoxGeo(bw, 0.13, bd, 0.05), seatMat);
      seat.position.y = 0.5;
      seat.userData = { itemId: item.id, label, isSeat: true };
      group.add(seat);
      this.interactiveMeshes.push(seat);

      const apron = new THREE.Mesh(this.roundedBoxGeo(bw - 0.06, 0.08, bd - 0.06, 0.02), matTimber);
      apron.position.y = 0.39;
      apron.userData = { itemId: item.id, label, isSeat: true };
      group.add(apron);
      this.interactiveMeshes.push(apron);

      const legGeo = new THREE.CylinderGeometry(0.03, 0.05, 0.37, 12);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        const leg = new THREE.Mesh(legGeo, matTimber);
        leg.position.set(sx * (bw / 2 - 0.13), 0.185, sz * (bd / 2 - 0.1));
        leg.userData = { itemId: item.id, label, isSeat: true };
        group.add(leg);
        this.interactiveMeshes.push(leg);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 12), matBrass);
        cap.position.set(leg.position.x, 0.006, leg.position.z);
        group.add(cap);
      });
      const stretcher = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.36, 0.035, 0.04), matTimber);
      stretcher.position.set(0, 0.16, 0);
      group.add(stretcher);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.005, 0.012, bd + 0.005), matBrass);
      trim.position.y = 0.44;
      group.add(trim);
    }

    buildItem3D(item) {
      const THREE = global.THREE;
      const group = new THREE.Group();
      group.position.set(item.x, 0, item.z);
      group.rotation.y = item.rotation || 0;

      const itemRoom = this.store.state.rooms.find((r) => r.id === item.roomId);
      const itemArch = (itemRoom && global.VietBacData.ROOM_THEMES[itemRoom.theme]?.archType) || '';
      const isFormalRoom = ['museum_theater', 'museum_hall', 'gallery'].includes(itemArch);

      const woodTex = this.getSurfaceTexture('wood_walnut', '#5a3620', 1, 1);
      const matTimber = new THREE.MeshStandardMaterial({
        map: woodTex,
        bumpMap: woodTex,
        bumpScale: 0.5,
        color: isFormalRoom ? 0xd2bfae : 0x9a7a5a,
        roughness: isFormalRoom ? 0.5 : 0.78,
        metalness: isFormalRoom ? 0.06 : 0.04
      });
      const matBamboo = new THREE.MeshStandardMaterial({
        color: isFormalRoom ? 0xc89d47 : 0x997c42,
        roughness: isFormalRoom ? 0.36 : 0.74,
        metalness: isFormalRoom ? 0.48 : 0
      });
      const matStone = new THREE.MeshStandardMaterial({
        color: isFormalRoom ? 0x262528 : 0x2f2d2a,
        roughness: isFormalRoom ? 0.48 : 0.88,
        metalness: isFormalRoom ? 0.12 : 0
      });
      const matBrass = new THREE.MeshStandardMaterial({ color: 0xcda456, roughness: 0.32, metalness: 0.55 });
      const matGlass = new THREE.MeshStandardMaterial({ color: 0xdcf4ff, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1 });

      if (item.type === 'cinema_screen') {
        // Màn chiếu đúng chuẩn tỷ lệ 16:9 với khung gỗ gụ - viền đồng & rèm nhung đỏ trang nghiêm
        const aspect = 16 / 9;
        const maxH = 4.05;
        const rawW = item.w || 7.2;
        const sh = Math.min(maxH, Math.max(1.8, rawW / aspect));
        const sw = sh * aspect;
        const screenY = 2.38;

        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(sw + 0.38, sh + 0.38, 0.18),
          matTimber
        );
        frame.position.set(0, screenY, 0);
        group.add(frame);

        if (isFormalRoom) {
          const goldInner = new THREE.Mesh(
            new THREE.BoxGeometry(sw + 0.22, sh + 0.22, 0.05),
            matBrass
          );
          goldInner.position.set(0, screenY, 0.075);
          group.add(goldInner);

          // Rèm nhung đỏ rủ hai bên cánh gà màn chiếu (nằm gọn ngoài mép màn, không che 2 cửa vòm)
          const curtainMat = new THREE.MeshStandardMaterial({ color: 0x69151a, roughness: 0.85 });
          [-sw / 2 - 0.36, sw / 2 + 0.36].forEach((cxSide) => {
            for (let fold = -1; fold <= 1; fold++) {
              const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, sh + 0.45, 10), curtainMat);
              drape.position.set(cxSide + fold * 0.11, screenY, 0.09);
              group.add(drape);
            }
          });
        }

        const mask = new THREE.Mesh(
          new THREE.BoxGeometry(sw + 0.08, sh + 0.08, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x08080b, roughness: 0.95 })
        );
        mask.position.set(0, screenY, 0.085);
        group.add(mask);

        [-sw / 2 - 0.16, sw / 2 + 0.16].forEach((px) => {
          const supportPost = new THREE.Mesh(
            isFormalRoom ? new THREE.BoxGeometry(0.22, 4.65, 0.22) : new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10),
            isFormalRoom ? matTimber : matBamboo
          );
          supportPost.position.set(px, 2.3, 0.04);
          group.add(supportPost);
        });

        const screenMat = new THREE.MeshBasicMaterial({ map: this.cinemaTexture, toneMapped: false });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat);
        screen.position.set(0, screenY, 0.11);
        screen.userData = { itemId: item.id, label: 'Màn chiếu Phim Tư liệu 16:9 (Nhấp để mở rạp)' };
        group.add(screen);
        this.interactiveMeshes.push(screen);

        const screenGlow = new THREE.PointLight(0xffdfb0, 0.9, 9.5);
        screenGlow.position.set(0, screenY, 2.0);
        group.add(screenGlow);
      } else if (item.type === 'cinema_row') {
        this.buildRealisticCinemaRow(group, item, isFormalRoom, matTimber, matBrass);
        this.colliders.push({ x: item.x, z: item.z, hw: (item.w || 4.8) / 2, hd: (item.d || 0.85) / 2 });
      } else if (item.type === 'cinema_row_legacy') {
        // Ghế rạp bọc nhung đỏ có tay vịn gỗ óc chó & nẹp đồng trang nhã
        const rw = item.w || 4.8;
        const seats = Math.max(2, Math.round(rw / 1.05));
        const seatMat = new THREE.MeshStandardMaterial({ color: isFormalRoom ? 0x7b1a1e : 0x73201c, roughness: 0.78 });
        for (let i = 0; i < seats; i++) {
          const sx = -rw / 2 + (i + 0.5) * (rw / seats);
          const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.56), seatMat);
          cushion.position.set(sx, 0.45, 0);
          cushion.userData = { itemId: item.id, label: `${item.title} — Nhấp để ngồi xem phim`, isSeat: true };
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 0.11), isFormalRoom ? seatMat : matTimber);
          back.position.set(sx, 0.74, 0.23);
          back.userData = { itemId: item.id, label: `${item.title} — Nhấp để ngồi xem phim`, isSeat: true };
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.38), matTimber);
          leg.position.set(sx, 0.2, 0);
          group.add(cushion, back, leg);
          if (isFormalRoom) {
            const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.6, 0.03), matTimber);
            backShell.position.set(sx, 0.74, 0.285);
            group.add(backShell);
            [-0.38, 0.38].forEach((ax) => {
              const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.48), matTimber);
              arm.position.set(sx + ax, 0.62, 0.02);
              const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.06), matBrass);
              armPost.position.set(sx + ax, 0.5, 0.14);
              group.add(arm, armPost);
            });
          }
          this.interactiveMeshes.push(cushion, back);
        }
        this.colliders.push({ x: item.x, z: item.z, hw: rw / 2, hd: (item.d || 0.85) / 2 });
      } else if (item.type === 'wall_art') {
        // Khung tranh bảo tàng gỗ óc chó giật cấp viền đồng & đèn rọi tranh trang nhã
        const aw = item.w || 3.2;
        const ah = Math.min(2.4, aw * 0.58);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(aw + 0.26, ah + 0.26, 0.12), matTimber);
        frame.position.set(0, 2.25, 0);
        group.add(frame);

        if (isFormalRoom) {
          const innerMatte = new THREE.Mesh(new THREE.BoxGeometry(aw + 0.12, ah + 0.12, 0.05), matBrass);
          innerMatte.position.set(0, 2.25, 0.045);
          group.add(innerMatte);
        }

        let artMat;
        if (item.image) {
          const tex = this.getImageTexture(item.image);
          artMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        } else {
          artMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c });
        }
        const painting = new THREE.Mesh(new THREE.PlaneGeometry(aw, ah), artMat);
        painting.position.set(0, 2.25, 0.074);
        painting.userData = { itemId: item.id, label: item.title };
        group.add(painting);
        this.interactiveMeshes.push(painting);

        const lightBar = new THREE.Mesh(new THREE.BoxGeometry(aw * 0.42, 0.055, 0.22), isFormalRoom ? matBrass : matBamboo);
        lightBar.position.set(0, 2.25 + ah / 2 + 0.22, 0.16);
        group.add(lightBar);

        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.28),
          new THREE.MeshBasicMaterial({ map: this.makeTextLabelTexture(item.title, item.year) })
        );
        plaque.position.set(0, 0.92, 0.07);
        group.add(plaque);
      } else if (item.type === 'map_table') {
        const mapGroup = global.VietBacArtifacts3D.buildArtifactMesh('map_table', item.image, this.textureLoader);
        if (mapGroup) {
          mapGroup.traverse((child) => {
            if (child.isMesh) {
              child.userData = { itemId: item.id, label: item.title };
              this.interactiveMeshes.push(child);
            }
          });
          group.add(mapGroup);
        }
        this.colliders.push({ x: item.x, z: item.z, hw: (item.w || 2.6) / 2, hd: (item.d || 1.8) / 2 });
      } else if (item.type === 'partition') {
        const pw = item.w || 3.0;
        const pd = item.d || 0.35;
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(pw, 2.9, pd),
          new THREE.MeshStandardMaterial({
            map: this.getSurfaceTexture(isFormalRoom ? 'museum_wall_linen' : 'bamboo_wall', isFormalRoom ? '#32353d' : '#6b5535', 2, 2),
            roughness: 0.85
          })
        );
        wall.position.y = 1.45;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.06, 0.12, pd + 0.06), isFormalRoom ? matBrass : matBamboo);
        cap.position.y = 2.92;
        wall.userData = { itemId: item.id, label: item.title };
        group.add(wall, cap);
        this.interactiveMeshes.push(wall);
        this.colliders.push({ x: item.x, z: item.z, hw: pw / 2, hd: pd / 2 });
      } else if (item.type === 'bench') {
        this.buildRealisticBench(group, item, isFormalRoom, matTimber, matBrass);
        this.colliders.push({ x: item.x, z: item.z, hw: (item.w || 2.0) / 2, hd: (item.d || 0.65) / 2 });
      } else if (item.type === 'bench_legacy') {
        const bw = item.w || 2.0;
        const bd = item.d || 0.65;
        const seatMat = isFormalRoom
          ? new THREE.MeshStandardMaterial({ color: 0x621a1e, roughness: 0.72 })
          : matBamboo;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.11, bd), seatMat);
        seat.position.y = 0.49;
        seat.userData = { itemId: item.id, label: `${item.title} — Nhấp để ngồi nghỉ`, isSeat: true };
        const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, bd * 0.85), matTimber);
        leg1.position.set(-bw / 2 + 0.2, 0.23, 0);
        leg1.userData = { itemId: item.id, label: `${item.title} — Nhấp để ngồi nghỉ`, isSeat: true };
        const leg2 = leg1.clone();
        leg2.position.set(bw / 2 - 0.2, 0.23, 0);
        leg2.userData = { itemId: item.id, label: `${item.title} — Nhấp để ngồi nghỉ`, isSeat: true };
        group.add(seat, leg1, leg2);
        if (isFormalRoom) {
          const apron = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, 0.05, bd + 0.04), matTimber);
          apron.position.y = 0.42;
          const trimRail = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.05, 0.02, bd + 0.05), matBrass);
          trimRail.position.y = 0.445;
          group.add(apron, trimRail);
        }
        this.interactiveMeshes.push(seat, leg1, leg2);
        this.colliders.push({ x: item.x, z: item.z, hw: bw / 2, hd: bd / 2 });
      } else if (item.type === 'spotlight') {
        const bulb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.18, 0.24, 12),
          new THREE.MeshStandardMaterial({ color: 0xffdf99, emissive: 0xffba42, emissiveIntensity: 1.4 })
        );
        bulb.position.y = 4.25;
        group.add(bulb);

        const light = new THREE.PointLight(0xffcf87, item.lightIntensity || 1.35, 9.0);
        light.position.y = 3.9;
        group.add(light);

        const halo = new THREE.Mesh(
          new THREE.CircleGeometry(0.75, 24),
          new THREE.MeshBasicMaterial({ color: 0xffe4a3, transparent: true, opacity: 0.12 })
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.015;
        group.add(halo);
      } else if (item.pedestalStyle === 'ground') {
        // Đặt hiện vật trực tiếp trên nền bảo tàng, không có bục hay tủ kính
        const pw = Math.min(2.1, item.w || 1.55);
        const pd = Math.min(1.85, item.d || 1.4);

        const artifactMesh = global.VietBacArtifacts3D.buildArtifactMesh(
          item.model || 'document',
          item.image,
          this.textureLoader
        );
        if (artifactMesh) {
          artifactMesh.position.y = 0;
          artifactMesh.traverse((child) => {
            if (child.isMesh) {
              child.userData = { itemId: item.id, label: item.title };
              this.interactiveMeshes.push(child);
            }
          });
          group.add(artifactMesh);
        }

        const stakePost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 8), matTimber);
        stakePost.position.set(0, 0.12, pd / 2 + 0.06);
        group.add(stakePost);

        const plaqueBoard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.025), matTimber);
        plaqueBoard.position.set(0, 0.24, pd / 2 + 0.075);
        plaqueBoard.rotation.x = -0.35;
        plaqueBoard.userData = { itemId: item.id, label: item.title };
        group.add(plaqueBoard);
        this.interactiveMeshes.push(plaqueBoard);

        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(0.64, 0.17),
          new THREE.MeshBasicMaterial({ map: this.makeTextLabelTexture(item.title, item.year) })
        );
        plaque.position.set(0, 0.246, pd / 2 + 0.09);
        plaque.rotation.x = -0.35;
        plaque.userData = { itemId: item.id, label: item.title };
        group.add(plaque);
        this.interactiveMeshes.push(plaque);

        this.colliders.push({ x: item.x, z: item.z, hw: pw / 2 + 0.08, hd: pd / 2 + 0.08 });
      } else {
        // Bục trưng bày bảo tàng sang trọng (chân đá hoa cương, thân gỗ gụ chỉ đồng & nỉ nhung đỏ)
        const pw = Math.min(1.85, item.w || 1.25);
        const pd = Math.min(1.85, item.d || 1.25);
        const baseH = 0.92;

        const plinthFoot = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.12, 0.13, pd + 0.12), matStone);
        plinthFoot.position.y = 0.065;
        group.add(plinthFoot);

        const base = new THREE.Mesh(new THREE.BoxGeometry(pw, baseH - 0.14, pd), matTimber);
        base.position.y = 0.13 + (baseH - 0.14) / 2;
        base.userData = { itemId: item.id, label: item.title };
        group.add(base);
        this.interactiveMeshes.push(base);

        if (isFormalRoom) {
          const midBrassBand = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.025, 0.025, pd + 0.025), matBrass);
          midBrassBand.position.y = 0.22;
          group.add(midBrassBand);
        }

        const rim = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.05, 0.045, pd + 0.05), isFormalRoom ? matBrass : matBamboo);
        rim.position.y = baseH + 0.015;
        group.add(rim);

        const velvetDeck = new THREE.Mesh(
          new THREE.BoxGeometry(pw * 0.88, 0.02, pd * 0.88),
          new THREE.MeshStandardMaterial({ color: 0x5c1719, roughness: 0.88 })
        );
        velvetDeck.position.y = baseH + 0.042;
        group.add(velvetDeck);

        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(0.95, pw * 0.8), 0.24),
          new THREE.MeshBasicMaterial({ map: this.makeTextLabelTexture(item.title, item.year) })
        );
        plaque.position.set(0, 0.62, pd / 2 + 0.01);
        group.add(plaque);

        const artifactMesh = global.VietBacArtifacts3D.buildArtifactMesh(
          item.model || 'document',
          item.image,
          this.textureLoader
        );
        if (artifactMesh) {
          artifactMesh.position.y = baseH + 0.052;
          if (item.model === 'drum') {
            const fitScale = Math.min(1, (pw * 0.88) / 1.76);
            artifactMesh.scale.setScalar(fitScale);
          }
          artifactMesh.traverse((child) => {
            if (child.isMesh) {
              child.userData = { itemId: item.id, label: item.title };
              this.interactiveMeshes.push(child);
            }
          });
          group.add(artifactMesh);
        }

        if (item.pedestalStyle !== 'open') {
          const gw = pw * 0.9;
          const gh = 0.95;
          const gd = pd * 0.9;
          const glassBox = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), matGlass);
          glassBox.position.y = baseH + 0.04 + gh / 2;
          glassBox.userData = { itemId: item.id, label: item.title };
          group.add(glassBox);

          [[-gw / 2, -gd / 2], [gw / 2, -gd / 2], [-gw / 2, gd / 2], [gw / 2, gd / 2]].forEach(([mx, mz]) => {
            const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.022, gh, 0.022), matBrass);
            mullion.position.set(mx, baseH + 0.04 + gh / 2, mz);
            group.add(mullion);
          });
          const topCap = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.03, 0.025, gd + 0.03), matBrass);
          topCap.position.y = baseH + 0.04 + gh;
          group.add(topCap);
        }

        this.colliders.push({ x: item.x, z: item.z, hw: pw / 2 + 0.12, hd: pd / 2 + 0.12 });
      }

      this.worldGroup.add(group);
    }

    sitOnSeat(itemId) {
      const seat = this.store.state.items.find(
        (i) => i.id === itemId && (i.type === 'cinema_row' || i.type === 'bench')
      );
      if (!seat) return false;
      if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
        this.setCameraMode('first');
      }
      if (!this.player.seatedItemId) {
        this.player.standingPos = { x: this.player.x, z: this.player.z };
      }
      this.player.seatedItemId = seat.id;
      this.player.x = seat.x;
      this.player.z = seat.z - (seat.type === 'cinema_row' ? 0.04 : 0);
      this.player.y = seat.type === 'cinema_row' ? 1.14 : 1.18;

      if (seat.type === 'cinema_row') {
        const screen = this.store.state.items.find((i) => i.type === 'cinema_screen');
        if (screen) {
          const distToScreen = Math.max(2.5, Math.hypot(this.player.x - screen.x, this.player.z - screen.z));
          this.player.yaw = Math.atan2(this.player.x - screen.x, this.player.z - screen.z);
          this.player.pitch = Math.min(0.34, Math.atan2(2.38 - this.player.y, distToScreen));
        } else {
          this.player.yaw = seat.rotation || 0;
          this.player.pitch = 0.06;
        }
      } else {
        // Trên ghế nghỉ phòng trưng bày: quay mặt nhìn vào trung tâm phòng hoặc trung tâm cánh trưng bày tương ứng
        const room = this.store.findRoomAtPoint(seat.x, seat.z);
        if (room) {
          const rcx = room.x + room.width / 2;
          const rcz = room.z + room.depth / 2;
          const targetX = Math.abs(seat.x - rcx) > 4 ? seat.x : rcx;
          this.player.yaw = Math.atan2(this.player.x - targetX, this.player.z - rcz);
        } else {
          this.player.yaw = seat.rotation || 0;
        }
        this.player.pitch = -0.02;
      }
      this.thirdOrbit.yawOffset = 0;
      this.updateCurrentRoom();
      if (this.callbacks.onSeatChange) this.callbacks.onSeatChange(seat);
      return true;
    }

    standUp() {
      if (!this.player.seatedItemId) return false;
      const seat = this.store.state.items.find((i) => i.id === this.player.seatedItemId);
      this.player.seatedItemId = null;
      this.player.y = 1.68;
      this.player.pitch = -0.04;
      if (this.player.standingPos && this.isPositionInsideMuseum(this.player.standingPos.x, this.player.standingPos.z)) {
        this.player.x = this.player.standingPos.x;
        this.player.z = this.player.standingPos.z;
      } else if (seat) {
        const candidates = [
          [seat.x, seat.z - 0.95],
          [seat.x, seat.z + 0.95],
          [seat.x - 1.2, seat.z],
          [seat.x + 1.2, seat.z]
        ];
        for (const [cx, cz] of candidates) {
          if (this.isPositionInsideMuseum(cx, cz)) {
            this.player.x = cx;
            this.player.z = cz;
            break;
          }
        }
      }
      this.player.standingPos = null;
      if (this.callbacks.onSeatChange) this.callbacks.onSeatChange(null);
      return true;
    }

    teleportToRoom(roomId) {
      this.player.seatedItemId = null;
      this.player.y = 1.68;
      this.player.standingPos = null;
      if (this.callbacks.onSeatChange) this.callbacks.onSeatChange(null);
      const room = this.store.state.rooms.find((r) => r.id === roomId);
      if (!room) return;
      const sp = room.spawn || {
        x: room.x + room.width / 2,
        z: room.z + room.depth / 2,
        yaw: 0
      };
      this.player.x = sp.x;
      this.player.z = sp.z;
      this.player.yaw = sp.yaw || 0;
      this.player.pitch = -0.05;
      this.thirdOrbit.yawOffset = 0;

      if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
        this.aerialOrbit.targetX = room.x + room.width / 2;
        this.aerialOrbit.targetZ = room.z + room.depth / 2;
      }
      this.updateCurrentRoom();
    }

    updateCurrentRoom() {
      const found = this.store.findRoomAtPoint(this.player.x, this.player.z);
      if (found && found.id !== this.currentRoomId) {
        this.currentRoomId = found.id;
        if (this.callbacks.onRoomChange) {
          this.callbacks.onRoomChange(found);
        }
      }
    }

    isPositionInsideMuseum(nx, nz) {
      const margin = 0.45;
      let inRoom = false;
      for (const r of this.store.state.rooms) {
        if (
          nx >= r.x + margin &&
          nx <= r.x + r.width - margin &&
          nz >= r.z + margin &&
          nz <= r.z + r.depth - margin
        ) {
          inRoom = true;
          break;
        }
      }
      if (!inRoom) {
        for (const r of this.store.state.rooms) {
          const doors = this.computeDoorsForRoom(r, this.store.state.rooms);
          for (const d of doors.north) {
            if (Math.abs(nz - r.z) < 0.65 && Math.abs(nx - d.center) < d.width / 2 - 0.3) inRoom = true;
          }
          for (const d of doors.south) {
            if (Math.abs(nz - (r.z + r.depth)) < 0.65 && Math.abs(nx - d.center) < d.width / 2 - 0.3) inRoom = true;
          }
          for (const d of doors.west) {
            if (Math.abs(nx - r.x) < 0.65 && Math.abs(nz - d.center) < d.width / 2 - 0.3) inRoom = true;
          }
          for (const d of doors.east) {
            if (Math.abs(nx - (r.x + r.width)) < 0.65 && Math.abs(nz - d.center) < d.width / 2 - 0.3) inRoom = true;
          }
        }
      }
      if (!inRoom) return false;

      for (const col of this.colliders) {
        if (Math.abs(nx - col.x) < col.hw + 0.25 && Math.abs(nz - col.z) < col.hd + 0.25) {
          return false;
        }
      }
      return true;
    }

    bindEvents() {
      window.addEventListener('keydown', (e) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        if (e.code === 'Space' && this.player.seatedItemId) {
          e.preventDefault();
          this.standUp();
          return;
        }
        this.keys[e.code] = true;
        if (e.code === 'KeyE' && this.hoveredItemId && this.callbacks.onInspectItem) {
          this.callbacks.onInspectItem(this.hoveredItemId);
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      const targetCanvas = this.useFallback ? this.fallbackCanvas : this.canvas;
      targetCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
      targetCanvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
      }, { passive: false });

      const applyLookDelta = (dx, dy, isTouch = false) => {
        const gain = isTouch ? 1.35 : 1.0;
        if (this.cameraMode === 'first') {
          this.player.yaw -= dx * 0.0045 * gain;
          this.player.pitch = Math.max(-0.85, Math.min(0.85, this.player.pitch - dy * 0.0038 * gain));
        } else if (this.cameraMode === 'third') {
          this.player.yaw -= dx * 0.0045 * gain;
          this.thirdOrbit.pitch = Math.max(0.05, Math.min(0.65, this.thirdOrbit.pitch + dy * 0.0035 * gain));
        } else {
          this.aerialOrbit.yaw -= dx * 0.005 * gain;
          const minPitch = this.cameraMode === 'top' ? 1.1 : 0.25;
          this.aerialOrbit.pitch = Math.max(minPitch, Math.min(1.48, this.aerialOrbit.pitch + dy * 0.004 * gain));
        }
      };

      const applyPinchDelta = (distDelta) => {
        if (this.cameraMode === 'third') {
          this.thirdOrbit.dist = Math.max(1.8, Math.min(5.5, this.thirdOrbit.dist + distDelta * 0.012));
        } else if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
          this.aerialOrbit.dist = Math.max(7, Math.min(42, this.aerialOrbit.dist + distDelta * 0.06));
        }
      };

      const triggerTapAt = (clientX, clientY, isTouch = false) => {
        const rect = targetCanvas.getBoundingClientRect();
        if (
          clientX < rect.left ||
          clientX > rect.right ||
          clientY < rect.top ||
          clientY > rect.bottom
        ) {
          return;
        }
        if (this.useFallback) {
          this.pickFallbackItem(clientX, clientY);
          return;
        }
        const hitId = this.pickItemAtPointer(clientX, clientY);
        if (isTouch) {
          this.hoveredItemId = null;
          if (this.callbacks.onHoverItem) this.callbacks.onHoverItem(null);
        }
        if (hitId && this.callbacks.onInspectItem) {
          this.callbacks.onInspectItem(hitId);
        }
      };

      targetCanvas.addEventListener('wheel', (e) => {
        if (this.cameraMode === 'third') {
          e.preventDefault();
          this.thirdOrbit.dist = Math.max(1.8, Math.min(5.5, this.thirdOrbit.dist + e.deltaY * 0.003));
        } else if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
          e.preventDefault();
          this.aerialOrbit.dist = Math.max(7, Math.min(42, this.aerialOrbit.dist + e.deltaY * 0.015));
        }
      }, { passive: false });

      if ('PointerEvent' in global) {
        const getTwoPointDist = () => {
          const pts = Array.from(this.activePointers.values());
          if (pts.length < 2) return 0;
          return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        };

        targetCanvas.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (e.pointerType !== 'mouse') e.preventDefault();
          try {
            targetCanvas.setPointerCapture(e.pointerId);
          } catch (_) {
            // một số trình duyệt nhúng không cho capture pointer
          }

          this.activePointers.set(e.pointerId, {
            x: e.clientX,
            y: e.clientY,
            pointerType: e.pointerType || 'mouse'
          });

          if (this.activePointers.size === 1) {
            this.lookPointerId = e.pointerId;
            this.isDraggingLook = true;
            this.dragMoved = false;
            this.lastPointer = { x: e.clientX, y: e.clientY };
            this.downPointer = { x: e.clientX, y: e.clientY };
          } else if (this.activePointers.size === 2) {
            this.dragMoved = true;
            this.pinchLastDist = getTwoPointDist();
          }
        });

        targetCanvas.addEventListener('pointermove', (e) => {
          if (this.activePointers.has(e.pointerId)) {
            const prev = this.activePointers.get(e.pointerId);
            this.activePointers.set(e.pointerId, {
              x: e.clientX,
              y: e.clientY,
              pointerType: prev.pointerType
            });

            if (this.activePointers.size >= 2) {
              const newDist = getTwoPointDist();
              if (this.pinchLastDist > 0) {
                applyPinchDelta(this.pinchLastDist - newDist);
              }
              this.pinchLastDist = newDist;
              return;
            }

            if (e.pointerId === this.lookPointerId && this.isDraggingLook) {
              const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
              const dx = e.clientX - this.lastPointer.x;
              const dy = e.clientY - this.lastPointer.y;
              if (Math.hypot(e.clientX - this.downPointer.x, e.clientY - this.downPointer.y) > (isTouch ? 10 : 4)) {
                this.dragMoved = true;
              }
              applyLookDelta(dx, dy, isTouch);
              this.lastPointer = { x: e.clientX, y: e.clientY };
            }
          } else if (!this.useFallback && e.pointerType === 'mouse' && !this.isDraggingLook) {
            this.pickItemAtPointer(e.clientX, e.clientY);
          }
        });

        const endPointer = (e) => {
          if (!this.activePointers.has(e.pointerId)) return;
          const isTapCandidate =
            e.type === 'pointerup' &&
            e.pointerId === this.lookPointerId &&
            !this.dragMoved &&
            this.activePointers.size === 1;
          const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';

          if (isTapCandidate) {
            triggerTapAt(e.clientX, e.clientY, isTouch);
          }

          this.activePointers.delete(e.pointerId);

          if (this.activePointers.size === 1) {
            const [nextId, nextPt] = Array.from(this.activePointers.entries())[0];
            this.lookPointerId = nextId;
            this.lastPointer = { x: nextPt.x, y: nextPt.y };
            this.dragMoved = true;
            this.pinchLastDist = 0;
          } else if (this.activePointers.size === 0) {
            this.isDraggingLook = false;
            this.lookPointerId = null;
            this.pinchLastDist = 0;
          }
        };

        targetCanvas.addEventListener('pointerup', endPointer);
        targetCanvas.addEventListener('pointercancel', endPointer);
        targetCanvas.addEventListener('lostpointercapture', endPointer);
      } else {
        targetCanvas.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          this.isDraggingLook = true;
          this.dragMoved = false;
          this.lastPointer = { x: e.clientX, y: e.clientY };
          this.downPointer = { x: e.clientX, y: e.clientY };
        });

        window.addEventListener('mousemove', (e) => {
          if (this.isDraggingLook) {
            const dx = e.clientX - this.lastPointer.x;
            const dy = e.clientY - this.lastPointer.y;
            if (Math.hypot(e.clientX - this.downPointer.x, e.clientY - this.downPointer.y) > 4) {
              this.dragMoved = true;
            }
            applyLookDelta(dx, dy, false);
            this.lastPointer = { x: e.clientX, y: e.clientY };
          } else if (!this.useFallback && e.target === this.canvas) {
            this.pickItemAtPointer(e.clientX, e.clientY);
          }
        });

        window.addEventListener('mouseup', (e) => {
          if (this.isDraggingLook && !this.dragMoved && e.target === targetCanvas) {
            triggerTapAt(e.clientX, e.clientY, false);
          }
          this.isDraggingLook = false;
        });

        let touchLookId = null;
        let touchPinchDist = 0;

        targetCanvas.addEventListener('touchstart', (e) => {
          e.preventDefault();
          if (e.touches.length === 1) {
            const t = e.touches[0];
            touchLookId = t.identifier;
            this.isDraggingLook = true;
            this.dragMoved = false;
            this.lastPointer = { x: t.clientX, y: t.clientY };
            this.downPointer = { x: t.clientX, y: t.clientY };
          } else if (e.touches.length >= 2) {
            this.dragMoved = true;
            const [t1, t2] = [e.touches[0], e.touches[1]];
            touchPinchDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
          }
        }, { passive: false });

        targetCanvas.addEventListener('touchmove', (e) => {
          e.preventDefault();
          if (e.touches.length >= 2) {
            const [t1, t2] = [e.touches[0], e.touches[1]];
            const newDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
            if (touchPinchDist > 0) applyPinchDelta(touchPinchDist - newDist);
            touchPinchDist = newDist;
            return;
          }
          if (e.touches.length === 1 && this.isDraggingLook) {
            const t = Array.from(e.touches).find((x) => x.identifier === touchLookId) || e.touches[0];
            const dx = t.clientX - this.lastPointer.x;
            const dy = t.clientY - this.lastPointer.y;
            if (Math.hypot(t.clientX - this.downPointer.x, t.clientY - this.downPointer.y) > 10) {
              this.dragMoved = true;
            }
            applyLookDelta(dx, dy, true);
            this.lastPointer = { x: t.clientX, y: t.clientY };
          }
        }, { passive: false });

        const endTouch = (e) => {
          if (e.type === 'touchend' && e.touches.length === 0 && !this.dragMoved && e.changedTouches[0]) {
            const t = e.changedTouches[0];
            triggerTapAt(t.clientX, t.clientY, true);
          }
          if (e.touches.length === 1) {
            touchLookId = e.touches[0].identifier;
            this.lastPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            this.dragMoved = true;
            touchPinchDist = 0;
          } else if (e.touches.length === 0) {
            this.isDraggingLook = false;
            touchLookId = null;
            touchPinchDist = 0;
          }
        };
        targetCanvas.addEventListener('touchend', endTouch);
        targetCanvas.addEventListener('touchcancel', endTouch);
      }
    }

    pickItemAtScreenCenter() {
      if (this.useFallback || !this.camera || !this.interactiveMeshes.length) return null;
      const THREE = global.THREE;
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      raycaster.far = this.cameraMode === 'iso' || this.cameraMode === 'top' ? 65 : 18;
      const hits = raycaster.intersectObjects(this.interactiveMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.itemId) {
        return hits[0].object.userData.itemId;
      }
      return null;
    }

    pickItemAtPointer(clientX, clientY) {
      if (this.useFallback || !this.camera || !this.interactiveMeshes.length) return null;
      const THREE = global.THREE;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;

      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, this.camera);
      raycaster.far = this.cameraMode === 'iso' || this.cameraMode === 'top' ? 65 : 18;
      const hits = raycaster.intersectObjects(this.interactiveMeshes, false);

      if (hits.length > 0 && hits[0].object.userData?.itemId) {
        const { itemId, label } = hits[0].object.userData;
        this.hoveredItemId = itemId;
        this.canvas.style.cursor = 'pointer';
        if (this.callbacks.onHoverItem) this.callbacks.onHoverItem(label);
        return itemId;
      } else {
        this.hoveredItemId = null;
        this.canvas.style.cursor = this.isDraggingLook ? 'grabbing' : 'grab';
        if (this.callbacks.onHoverItem) this.callbacks.onHoverItem(null);
        return null;
      }
    }

    pickFallbackItem(clientX, clientY) {
      const rect = this.fallbackCanvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      if (!this._fallbackHitBoxes) return;
      for (const box of this._fallbackHitBoxes) {
        if (Math.hypot(px - box.sx, py - box.sy) < 26) {
          if (this.callbacks.onInspectItem) this.callbacks.onInspectItem(box.itemId);
          return;
        }
      }
    }

    resize() {
      const target = this.useFallback ? this.fallbackCanvas : this.canvas;
      const parent = target.parentElement;
      if (!parent) return;
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      if (this.useFallback) {
        this.fallbackCanvas.width = w;
        this.fallbackCanvas.height = h;
      } else if (this.renderer && this.camera) {
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
      }
    }

    update(dt) {
      let forward = 0;
      let strafe = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp'] || this.movePad.forward) forward += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown'] || this.movePad.backward) forward -= 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft'] || this.movePad.left) strafe -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight'] || this.movePad.right) strafe += 1;

      const isMoving = forward !== 0 || strafe !== 0;

      if (isMoving) {
        if (this.cameraMode === 'iso' || this.cameraMode === 'top') {
          const len = Math.hypot(forward, strafe);
          const nf = forward / len;
          const ns = strafe / len;
          const sinY = Math.sin(this.aerialOrbit.yaw);
          const cosY = Math.cos(this.aerialOrbit.yaw);
          const panSpeed = 9.5 * dt;
          this.aerialOrbit.targetX = Math.max(-18, Math.min(18, this.aerialOrbit.targetX + (-sinY * nf + cosY * ns) * panSpeed));
          this.aerialOrbit.targetZ = Math.max(-16, Math.min(18, this.aerialOrbit.targetZ + (-cosY * nf - sinY * ns) * panSpeed));
        } else {
          if (this.player.seatedItemId) {
            this.standUp();
          }
          const len = Math.hypot(forward, strafe);
          forward /= len;
          strafe /= len;
          const sinY = Math.sin(this.player.yaw);
          const cosY = Math.cos(this.player.yaw);

          const dx = (-sinY * forward + cosY * strafe) * this.player.speed * dt;
          const dz = (-cosY * forward - sinY * strafe) * this.player.speed * dt;

          if (this.isPositionInsideMuseum(this.player.x + dx, this.player.z)) {
            this.player.x += dx;
          }
          if (this.isPositionInsideMuseum(this.player.x, this.player.z + dz)) {
            this.player.z += dz;
          }
          this.avatarWalkPhase += dt * 9;
          this.updateCurrentRoom();
        }
      }

      if (this.useFallback) {
        this.renderFallback25D();
      } else {
        if (this.cinemaTexture) this.cinemaTexture.needsUpdate = true;

        if (this.avatarMesh) {
          const isSeated = Boolean(this.player.seatedItemId);
          const sitOffset = isSeated ? -0.34 : 0;
          this.avatarMesh.position.set(this.player.x, sitOffset, this.player.z);
          this.avatarMesh.rotation.y = this.player.yaw;
          const swing =
            isMoving && !isSeated && this.cameraMode !== 'iso' && this.cameraMode !== 'top'
              ? Math.sin(this.avatarWalkPhase) * 0.36
              : 0;
          const parts = this.avatarMesh.userData;
          if (parts) {
            if (isSeated) {
              parts.hipL.rotation.x = Math.PI / 2.15;
              parts.hipR.rotation.x = Math.PI / 2.15;
              parts.kneeL.rotation.x = -Math.PI / 2.15;
              parts.kneeR.rotation.x = -Math.PI / 2.15;
              parts.armL.rotation.x = 0.42;
              parts.armR.rotation.x = 0.42;
            } else {
              parts.hipL.rotation.x = swing;
              parts.hipR.rotation.x = -swing;
              parts.kneeL.rotation.x = swing < 0 ? swing * 0.4 : 0;
              parts.kneeR.rotation.x = swing > 0 ? -swing * 0.4 : 0;
              parts.armL.rotation.x = -swing * 0.72;
              parts.armR.rotation.x = swing * 0.72;
            }
          }
        }

        if (this.cameraMode === 'first') {
          this.camera.position.set(this.player.x, this.player.y, this.player.z);
          this.camera.rotation.order = 'YXZ';
          this.camera.rotation.y = this.player.yaw;
          this.camera.rotation.x = this.player.pitch;
        } else if (this.cameraMode === 'third') {
          const p = this.thirdOrbit.pitch;
          const totalYaw = this.player.yaw + this.thirdOrbit.yawOffset;
          const targetY = this.player.seatedItemId ? 1.15 : 1.5;
          let effDist = this.thirdOrbit.dist;
          while (effDist > 0.75) {
            const tx = this.player.x + Math.sin(totalYaw) * Math.cos(p) * effDist;
            const tz = this.player.z + Math.cos(totalYaw) * Math.cos(p) * effDist;
            const r = this.store.findRoomAtPoint(tx, tz);
            if (r && tx >= r.x + 0.45 && tx <= r.x + r.width - 0.45 && tz >= r.z + 0.45 && tz <= r.z + r.depth - 0.45) {
              break;
            }
            effDist -= 0.25;
          }
          const camX = this.player.x + Math.sin(totalYaw) * Math.cos(p) * effDist;
          const camZ = this.player.z + Math.cos(totalYaw) * Math.cos(p) * effDist;
          const curRoom = this.store.findRoomAtPoint(this.player.x, this.player.z);
          const maxCamY = (curRoom?.height || 4.8) - 0.55;
          const camY = Math.min(maxCamY, Math.max(0.9, targetY + Math.sin(p) * effDist));
          this.camera.position.set(camX, camY, camZ);
          this.camera.lookAt(this.player.x, targetY - 0.1, this.player.z);
        } else {
          const { targetX, targetZ, yaw, pitch, dist } = this.aerialOrbit;
          const camX = targetX + Math.sin(yaw) * Math.cos(pitch) * dist;
          const camZ = targetZ + Math.cos(yaw) * Math.cos(pitch) * dist;
          const camY = Math.sin(pitch) * dist;
          this.camera.position.set(camX, camY, camZ);
          this.camera.lookAt(targetX, 0.8, targetZ);
        }

        this.renderer.render(this.scene, this.camera);
      }
    }

    renderFallback25D() {
      const ctx = this.fallbackCanvas.getContext('2d');
      const W = this.fallbackCanvas.width;
      const H = this.fallbackCanvas.height;
      ctx.fillStyle = '#0c0e13';
      ctx.fillRect(0, 0, W, H);

      const scale = Math.min(W / 32, H / 26);
      const ox = W / 2 - this.player.x * scale * 0.35;
      const oy = H / 2 - this.player.z * scale * 0.35;

      const themes = global.VietBacData.ROOM_THEMES;
      this.store.state.rooms.forEach((r) => {
        const theme = themes[r.theme] || themes.cave_atk;
        const rx = ox + r.x * scale;
        const ry = oy + r.z * scale;
        ctx.fillStyle = theme.floorColor;
        ctx.fillRect(rx, ry, r.width * scale, r.depth * scale);
        ctx.strokeStyle = '#dfb86c';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(rx, ry, r.width * scale, r.depth * scale);

        ctx.fillStyle = 'rgba(245, 211, 136, 0.85)';
        ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(r.shortName, rx + 10, ry + 22);
      });

      this._fallbackHitBoxes = [];
      this.store.state.items.forEach((item) => {
        const sx = ox + item.x * scale;
        const sy = oy + item.z * scale;
        if (item.type === 'cinema_screen') {
          ctx.drawImage(this.cinema.canvas, sx - 65, sy - 20, 130, 72);
        } else {
          ctx.fillStyle = item.type === 'wall_art' ? '#dfb86c' : '#8b2e24';
          ctx.beginPath();
          ctx.arc(sx, sy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.stroke();
        }
        this._fallbackHitBoxes.push({ itemId: item.id, sx, sy });
      });

      const px = ox + this.player.x * scale;
      const py = oy + this.player.z * scale;
      ctx.fillStyle = '#48c78e';
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  global.MuseumEngine3D = MuseumEngine3D;
})(window);
