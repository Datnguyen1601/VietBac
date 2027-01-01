(function (global) {
  'use strict';

  /**
   * Thư viện tạo hiện vật 3D bảo tàng độ chi tiết cao (LatheGeometry, ExtrudeGeometry,
   * CanvasTexture độ phân giải cao) cho Bảo tàng Số Việt Bắc 1947.
   */
  const _texCache = new Map();

  function makeCanvasTex(key, width, height, drawFn) {
    if (_texCache.has(key)) return _texCache.get(key);
    const THREE = global.THREE;
    if (!THREE) return null;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    _texCache.set(key, tex);
    return tex;
  }

  function getWoodTexture(base = '#6b4226', grain = '#361c0c') {
    return makeCanvasTex(`wood2_${base}_${grain}`, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 65; i++) {
        ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,215,170,0.08)' : grain;
        ctx.globalAlpha = 0.14 + (i % 4) * 0.06;
        ctx.lineWidth = 1 + (i % 3) * 0.8;
        ctx.beginPath();
        const y = (i / 65) * h;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.35, y + Math.sin(i * 0.9) * 9, w * 0.65, y - Math.cos(i * 0.7) * 9, w, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  function getWovenTexture() {
    return makeCanvasTex('woven_bamboo_hd', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#92733a';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) {
        for (let x = 0; x < w; x += 12) {
          const even = ((x + y) / 12) % 2 === 0;
          ctx.fillStyle = even ? '#b99958' : '#715628';
          ctx.fillRect(x + 1, y + 1, 10, 10);
          ctx.fillStyle = even ? 'rgba(255,240,200,0.18)' : 'rgba(0,0,0,0.15)';
          ctx.fillRect(x + 1, y + 1, 10, 3);
        }
      }
    });
  }

  function getThatchTexture() {
    return makeCanvasTex('thatch_roof', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#755e33';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = (i * 47) % w;
        const y = (i * 29) % h;
        ctx.strokeStyle = i % 3 === 0 ? '#987e49' : i % 3 === 1 ? '#574523' : '#866f3e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (i % 5) - 2, y + 22);
        ctx.stroke();
      }
    });
  }

  function getWaterTexture() {
    return makeCanvasTex('song_lo_water_hd', 512, 512, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#136b5e');
      grad.addColorStop(0.5, '#1e917d');
      grad.addColorStop(1, '#0d4e44');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(205, 250, 240, 0.25)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 48; i++) {
        const y = (i * 14) % h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + Math.sin(i) * 10, w * 0.7, y - Math.cos(i) * 10, w, y);
        ctx.stroke();
      }
    });
  }

  function getArchivalMeterTexture() {
    return makeCanvasTex('archival_half_meter', 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ebe2ca';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#332d26';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w / 2, h - 14, 92, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      for (let t = 0; t <= 10; t++) {
        const a = Math.PI * 1.1 + (t / 10) * Math.PI * 0.8;
        ctx.lineWidth = t % 2 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * 76, h - 14 + Math.sin(a) * 76);
        ctx.lineTo(w / 2 + Math.cos(a) * 90, h - 14 + Math.sin(a) * 90);
        ctx.stroke();
      }
      ctx.strokeStyle = '#b52f24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w / 2, h - 14);
      ctx.lineTo(w / 2 + 34, 34);
      ctx.stroke();
    });
  }

  function getThuKhenTexture() {
    return makeCanvasTex('thu_khen_song_lo_hd', 384, 512, (ctx, w, h) => {
      ctx.fillStyle = '#e6cf9f';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        const gx = (i * 89) % w;
        const gy = (i * 127) % h;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 55);
        g.addColorStop(0, 'rgba(155, 110, 52, 0.17)');
        g.addColorStop(1, 'rgba(155, 110, 52, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(120, 82, 36, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#2a1e13';
      ctx.textAlign = 'center';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText('THƯ KHEN', w / 2, 72);
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText('CHIẾN SĨ SÔNG LÔ', w / 2, 102);

      for (let r = 0; r < 14; r++) {
        ctx.fillStyle = 'rgba(42, 31, 20, 0.55)';
        ctx.fillRect(42, 140 + r * 18, 296 - (r % 4) * 28, 4);
      }

      ctx.strokeStyle = '#a6261d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(285, 428, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(178, 36, 26, 0.25)';
      ctx.fill();
    });
  }

  function getMedalRibbonTexture() {
    return makeCanvasTex('medal_ribbon_stripes', 128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#9e1f1c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dfb146';
      ctx.fillRect(22, 0, 18, h);
      ctx.fillRect(w - 40, 0, 18, h);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 0; y < h; y += 6) {
        ctx.fillRect(0, y, w, 2);
      }
    });
  }

  function getRoute4MapTexture() {
    return makeCanvasTex('route_4_tactical_map_hd', 512, 384, (ctx, w, h) => {
      ctx.fillStyle = '#dcd0b4';
      ctx.fillRect(0, 0, w, h);
      // Đường đồng mức địa hình và lưới bản đồ
      ctx.strokeStyle = 'rgba(110, 92, 66, 0.24)';
      ctx.lineWidth = 1.2;
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let c = 0; c < 18; c++) {
        ctx.beginPath();
        ctx.ellipse((c * 73) % w, (c * 59) % h, 40 + (c % 5) * 18, 22 + (c % 4) * 12, c * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Đường số 4 ngoằn ngoèo
      ctx.strokeStyle = '#6c241b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(140, 60);
      ctx.bezierCurveTo(220, 140, 260, 220, 340, 320);
      ctx.stroke();

      // Mũi tên tiến công xanh & đỏ
      ctx.strokeStyle = '#b82e24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(120, 190);
      ctx.lineTo(220, 175);
      ctx.stroke();
      ctx.strokeStyle = '#255c9e';
      ctx.beginPath();
      ctx.moveTo(310, 220);
      ctx.lineTo(235, 200);
      ctx.stroke();

      ctx.fillStyle = '#231d17';
      ctx.font = 'bold 16px serif';
      ctx.fillText('CAO BANG', 110, 210);
      ctx.fillText('DONG KHE', 210, 255);
      ctx.fillText('LANG SON', 310, 315);
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('ROUTE 4 — 1947', 42, 348);
    });
  }

  function getNewspaperTexture() {
    return makeCanvasTex('bao_cuu_quoc_hd_v2', 384, 384, (ctx, w, h) => {
      ctx.fillStyle = '#dec492';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = 'rgba(130, 92, 48, 0.08)';
        ctx.fillRect((i * 71) % w, (i * 113) % h, 18, 12);
      }
      ctx.strokeStyle = '#5c4932';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      // Hộp năm 1947 hai góc
      ctx.strokeRect(18, 20, 44, 32);
      ctx.strokeRect(w - 62, 20, 44, 32);
      ctx.fillStyle = '#2d241b';
      ctx.font = 'bold 12px serif';
      ctx.textAlign = 'center';
      ctx.fillText('1947', 40, 40);
      ctx.fillText('1947', w - 40, 40);

      ctx.fillStyle = '#281d14';
      ctx.font = 'bold 31px Georgia, serif';
      ctx.fillText('BÁO CỨU QUỐC', w / 2, 46);
      ctx.font = 'bold 14px serif';
      ctx.fillText('VIỆT BẮC THU - ĐÔNG 1947 • QUYẾT THẮNG', w / 2, 74);
      ctx.fillStyle = '#3c3024';
      for (let col = 0; col < 3; col++) {
        const cx = 22 + col * 116;
        for (let row = 0; row < 20; row++) {
          ctx.fillRect(cx, 96 + row * 13, 102 - (row % 3) * 12, 5);
        }
      }
    });
  }

  function getChippedIronTexture() {
    return makeCanvasTex('chipped_iron_press', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#252729';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        const x = (i * 59) % w;
        const y = (i * 89) % h;
        ctx.fillStyle =
          i % 4 === 0
            ? 'rgba(118, 78, 46, 0.5)'
            : i % 3 === 0
              ? 'rgba(110, 114, 118, 0.45)'
              : 'rgba(16, 17, 18, 0.45)';
        ctx.fillRect(x, y, 3 + (i % 10), 2 + (i % 5));
      }
    });
  }

  function getCustomBrassPlaqueTexture(key, text) {
    return makeCanvasTex(key, 384, 64, (ctx, w, h) => {
      ctx.fillStyle = '#8b733e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#47391c';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#1b160d';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, w / 2, 40);
    });
  }

  function getChippedGreenMetalTexture() {
    return makeCanvasTex('chipped_green_metal', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#2d4034';
      ctx.fillRect(0, 0, w, h);
      // Vết xước sơn, lớp thép lộ ra và gỉ sét phong hóa tự nhiên
      for (let i = 0; i < 240; i++) {
        const x = (i * 53) % w;
        const y = (i * 97) % h;
        ctx.fillStyle =
          i % 4 === 0
            ? 'rgba(110, 74, 44, 0.55)'
            : i % 3 === 0
              ? 'rgba(84, 90, 92, 0.5)'
              : 'rgba(22, 32, 26, 0.42)';
        ctx.fillRect(x, y, 3 + (i % 9), 2 + (i % 5));
      }
    });
  }

  function getLanternPlaqueTexture() {
    return makeCanvasTex('lantern_plaque_1947', 192, 64, (ctx, w, h) => {
      ctx.fillStyle = '#33291f';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b9964f';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#e8cf8e';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VIET BAC 1947', w / 2, 30);
      ctx.font = '11px monospace';
      ctx.fillText('CHIEN KHU H.Q.', w / 2, 48);
    });
  }

  function getDirectiveTexture() {
    return makeCanvasTex('chi_thi_1947_hd_v2', 512, 640, (ctx, w, h) => {
      ctx.fillStyle = '#e5cfa5';
      ctx.fillRect(0, 0, w, h);
      // Vệt ố thời gian và nếp gấp giấy cũ
      for (let i = 0; i < 26; i++) {
        const gx = (i * 97) % w;
        const gy = (i * 131) % h;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 65 + (i % 50));
        g.addColorStop(0, 'rgba(166, 122, 66, 0.16)');
        g.addColorStop(1, 'rgba(166, 122, 66, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(130, 92, 44, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.fillStyle = '#241c14';
      ctx.font = 'bold 23px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Phá tan cuộc tiến công mùa Đông', w / 2, 265);
      ctx.font = '20px Georgia, serif';
      ctx.fillText('15/10/1947 — Chiến dịch Việt Bắc', w / 2, 302);

      // Các dòng chữ đánh máy mờ bên dưới
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = 'rgba(42, 33, 24, 0.36)';
        ctx.fillRect(68, 342 + r * 20, 360 - (r % 3) * 48, 4);
      }

      // Con dấu tròn đỏ góc dưới phải
      ctx.save();
      ctx.translate(345, 425);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(182, 46, 36, 0.82)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(182, 46, 36, 0.84)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('BAN THƯỜNG VỤ', 0, -6);
      ctx.fillText('TRUNG ƯƠNG', 0, 12);
      ctx.restore();
    });
  }

  function getPrimerTexture() {
    return makeCanvasTex('binh_dan_hoc_vu_hd', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#efe4ca';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#3d3022';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, 12);
      ctx.lineTo(w / 2, h - 12);
      ctx.stroke();
      ctx.fillStyle = '#8b241c';
      ctx.font = 'bold 15px serif';
      ctx.textAlign = 'center';
      ctx.fillText('BÌNH DÂN', w * 0.25, 42);
      ctx.fillText('HỌC VỤ', w * 0.25, 62);
      ctx.fillStyle = '#24201b';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('I  T  O  A', w * 0.75, 48);
      for (let r = 0; r < 10; r++) {
        ctx.fillStyle = 'rgba(40,35,30,0.7)';
        ctx.fillRect(18, 86 + r * 13, 92, 3);
        ctx.fillRect(142, 74 + r * 14, 94, 3);
      }
    });
  }

  function getRadioDialTexture() {
    return makeCanvasTex('radio_dial_hd', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#17120b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f4cf7a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 128, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f6d887';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('41m  SW', 128, 86);
      ctx.fillText('ATK-VOV', 128, 182);
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        ctx.lineWidth = a % 2 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(ang) * 82, 128 + Math.sin(ang) * 82);
        ctx.lineTo(128 + Math.cos(ang) * 100, 128 + Math.sin(ang) * 100);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e0523c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(176, 76);
      ctx.stroke();
    });
  }

  function getSpeakerClothTexture() {
    return makeCanvasTex('speaker_cloth', 128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#2d241b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#15100c';
      for (let y = 0; y < h; y += 6) {
        for (let x = 0; x < w; x += 6) {
          ctx.fillRect(x + (y % 12 === 0 ? 0 : 2), y, 3, 3);
        }
      }
    });
  }

  function getCompassDialTexture() {
    return makeCanvasTex('compass_rose_hd', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f2e6c8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2a2219';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(128, 128, 110, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2;
        ctx.lineWidth = a % 3 === 0 ? 3 : 1;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(ang) * 90, 128 + Math.sin(ang) * 90);
        ctx.lineTo(128 + Math.cos(ang) * 106, 128 + Math.sin(ang) * 106);
        ctx.stroke();
      }
      ctx.fillStyle = '#b82e24';
      ctx.font = 'bold 28px serif';
      ctx.textAlign = 'center';
      ctx.fillText('B', 128, 56);
      ctx.fillStyle = '#222';
      ctx.fillText('N', 128, 218);
      ctx.fillText('Đ', 206, 138);
      ctx.fillText('T', 50, 138);
    });
  }

  function getFlagTexture() {
    return makeCanvasTex('vn_flag_hd', 256, 170, (ctx, w, h) => {
      ctx.fillStyle = '#c4241c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f7cf46';
      ctx.beginPath();
      const cx = w / 2, cy = h / 2, rOut = 44, rIn = 18;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    });
  }

  function getKhakiCanvasTexture() {
    return makeCanvasTex('mu_nan_khaki_canvas', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#6d7049';
      ctx.fillRect(0, 0, w, h);
      // Dệt chéo vải bạt quân sự
      ctx.strokeStyle = 'rgba(40, 44, 24, 0.18)';
      ctx.lineWidth = 1.5;
      for (let i = -h; i < w + h; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(220, 224, 185, 0.09)';
      for (let i = 0; i < w; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      // Đường chỉ khâu ghép múi vải
      ctx.strokeStyle = 'rgba(42, 44, 25, 0.48)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  function getHutForestMoundTexture() {
    return makeCanvasTex('hut_mound_earth_hd', 512, 512, (ctx, w, h) => {
      // Nền đất rêu rừng ẩm & lối mòn đất đỏ uốn lượn tới chân cầu thang bên trái
      ctx.fillStyle = '#3c4927';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = (i * 67) % w;
        const y = (i * 113) % h;
        ctx.fillStyle =
          i % 4 === 0
            ? 'rgba(84, 102, 46, 0.45)'
            : i % 3 === 0
              ? 'rgba(72, 54, 34, 0.45)'
              : 'rgba(38, 48, 22, 0.35)';
        ctx.beginPath();
        ctx.arc(x, y, 4 + (i % 12), 0, Math.PI * 2);
        ctx.fill();
      }
      // Đường mòn đất đỏ nâu từ phía trước vào bậc thang trái
      ctx.save();
      ctx.strokeStyle = '#8b5736';
      ctx.lineWidth = 64;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.98);
      ctx.quadraticCurveTo(w * 0.44, h * 0.78, w * 0.30, h * 0.62);
      ctx.stroke();

      ctx.strokeStyle = '#a46b44';
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.98);
      ctx.quadraticCurveTo(w * 0.44, h * 0.78, w * 0.30, h * 0.62);
      ctx.stroke();
      ctx.restore();
    });
  }

  function getShaggyThatchTexture() {
    return makeCanvasTex('shaggy_thatch_hd', 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#6c5432';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1200; i++) {
        const x = (i * 53) % w;
        const y = (i * 29) % h;
        ctx.strokeStyle =
          i % 4 === 0 ? '#9c7e4c' : i % 3 === 0 ? '#503d22' : i % 2 === 0 ? '#876c40' : '#b2945e';
        ctx.lineWidth = 1.6 + (i % 2);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + ((i % 7) - 3) * 2.2, y + 28 + (i % 14));
        ctx.stroke();
      }
    });
  }

  function buildFernCluster(THREE, matFernDark, matFernBright) {
    const fern = new THREE.Group();
    const fronds = 7;
    for (let i = 0; i < fronds; i++) {
      const ang = (i / fronds) * Math.PI * 2 + (i % 2) * 0.15;
      const bladeHolder = new THREE.Group();
      bladeHolder.rotation.y = ang;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.21, 4),
        i % 2 === 0 ? matFernBright : matFernDark
      );
      blade.scale.set(1.2, 1, 0.22);
      blade.rotation.x = 1.05 + (i % 2) * 0.18;
      blade.position.set(0, 0.045, 0.085);
      bladeHolder.add(blade);
      fern.add(bladeHolder);
    }
    return fern;
  }

  function getMuNanStandLabelTexture() {
    return makeCanvasTex('mu_nan_stand_label', 384, 72, (ctx, w, h) => {
      ctx.fillStyle = '#e5dcc8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5c4b37';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#1f1c18';
      ctx.font = 'bold 21px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MŨ NAN — VIỆT BẮC 1947', w / 2, 44);
    });
  }

  function buildOakLeafMesh(THREE, material) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.018, 0.03);
    s.lineTo(0.038, 0.04);
    s.lineTo(0.022, 0.068);
    s.lineTo(0.046, 0.092);
    s.lineTo(0.02, 0.115);
    s.lineTo(0.034, 0.14);
    s.lineTo(0, 0.17);
    s.lineTo(-0.034, 0.14);
    s.lineTo(-0.02, 0.115);
    s.lineTo(-0.046, 0.092);
    s.lineTo(-0.022, 0.068);
    s.lineTo(-0.038, 0.04);
    s.lineTo(-0.018, 0.03);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, material);
    // Tạo độ cong nhẹ tự nhiên cho lá khô
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      pos.setZ(i, pos.getZ(i) + Math.sin(y * 16) * 0.01 + Math.abs(x) * 0.12);
    }
    geo.computeVertexNormals();
    return mesh;
  }

  function buildBambooLeafMesh(THREE, material) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.022, 0.08, 0, 0.21);
    s.quadraticCurveTo(-0.022, 0.08, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, pos.getZ(i) - Math.pow(y * 2.2, 2) * 0.14);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }

  function buildStarMesh(THREE, radius, thickness, material) {
    const shape = new THREE.Shape();
    const rIn = radius * 0.4;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? radius : rIn;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: thickness * 0.35,
      bevelSize: radius * 0.06,
      bevelSegments: 2
    });
    geo.center();
    return new THREE.Mesh(geo, material);
  }

  function buildArtifactMesh(modelType, customImage, textureLoader) {
    const THREE = global.THREE;
    if (!THREE) return null;

    const group = new THREE.Group();

    const matWood = new THREE.MeshStandardMaterial({ map: getWoodTexture('#72492b', '#3b2110'), roughness: 0.62, metalness: 0.08 });
    const matDarkWood = new THREE.MeshStandardMaterial({ map: getWoodTexture('#432a18', '#1d1007'), roughness: 0.72, metalness: 0.06 });
    const matBamboo = new THREE.MeshStandardMaterial({ color: 0xb19550, roughness: 0.68 });
    const matWoven = new THREE.MeshStandardMaterial({ map: getWovenTexture(), roughness: 0.85 });
    const matThatch = new THREE.MeshStandardMaterial({ map: getThatchTexture(), roughness: 0.94 });
    const matMetal = new THREE.MeshStandardMaterial({ color: 0x525a64, roughness: 0.32, metalness: 0.86 });
    const matGunMetal = new THREE.MeshStandardMaterial({ color: 0x282d32, roughness: 0.28, metalness: 0.9 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd9af52, roughness: 0.22, metalness: 0.92 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xa6241d, roughness: 0.62 });
    const matOlive = new THREE.MeshStandardMaterial({ color: 0x45583a, roughness: 0.64, metalness: 0.28 });
    const matPaper = new THREE.MeshStandardMaterial({ color: 0xf0e3c6, roughness: 0.85 });
    const matClothWhite = new THREE.MeshStandardMaterial({ color: 0xebe8df, roughness: 0.78, side: THREE.DoubleSide });
    const matLeather = new THREE.MeshStandardMaterial({ color: 0x563218, roughness: 0.68 });

    switch (modelType) {
      case 'hut': {
        // SA BÀN LÁN NÀ NƯA KÍCH THƯỚC LỚN (dựng chi tiết sát ảnh thật: gò đất đỏ, bụi dương xỉ, khóm tre, hiên bàn ghế, mái cọ nẹp chéo)
        const matMound = new THREE.MeshStandardMaterial({ map: getHutForestMoundTexture(), roughness: 0.94 });
        const matShaggyThatch = new THREE.MeshStandardMaterial({ map: getShaggyThatchTexture(), roughness: 0.95, side: THREE.DoubleSide });
        const matBambooGreen = new THREE.MeshStandardMaterial({ color: 0x5d823b, roughness: 0.72 });
        const matFernBright = new THREE.MeshStandardMaterial({ color: 0x4b7731, roughness: 0.85, side: THREE.DoubleSide });
        const matFernDark = new THREE.MeshStandardMaterial({ color: 0x355823, roughness: 0.88, side: THREE.DoubleSide });

        // 1. Nền gò đất rừng dốc nhẹ về phía trước (1.66m x 1.66m - giữ nguyên kích thước lớn)
        const moundGeo = new THREE.BoxGeometry(1.66, 0.12, 1.66, 12, 1, 12);
        const mPos = moundGeo.attributes.position;
        for (let i = 0; i < mPos.count; i++) {
          if (mPos.getY(i) > 0) {
            const vx = mPos.getX(i);
            const vz = mPos.getZ(i);
            const hill = Math.max(0, 0.055 * (1 - (vz + 0.83) / 1.66)) + Math.cos(vx * 2.1) * 0.02;
            mPos.setY(i, 0.055 + hill);
          }
        }
        moundGeo.computeVertexNormals();
        const terrain = new THREE.Mesh(moundGeo, matMound);
        terrain.position.y = 0.055;
        group.add(terrain);

        // 2. Sàn nhà sàn tre nâng cao + hiên mở phía trước
        const deckY = 0.25;
        const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.86), matWoven);
        floorDeck.position.set(0, deckY, 0.02);
        group.add(floorDeck);

        // Các thanh đà tre bo viền sàn và dát tre hiên trước
        const frontBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.12, 10), matBamboo);
        frontBeam.rotation.z = Math.PI / 2;
        frontBeam.position.set(0, deckY - 0.015, 0.44);
        const backBeam = frontBeam.clone();
        backBeam.position.z = -0.4;
        [-0.49, 0.49].forEach((sx) => {
          const sideBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.94, 10), matBamboo);
          sideBeam.rotation.x = Math.PI / 2;
          sideBeam.position.set(sx, deckY - 0.022, 0.02);
          group.add(sideBeam);
        });
        group.add(frontBeam, backBeam);

        // 6 cột tre chống sàn lên tới mái + đốt tre
        [
          [-0.47, -0.38, 0.72],
          [0, -0.38, 0.72],
          [0.47, -0.38, 0.72],
          [-0.47, 0.14, 0.74],
          [0.47, 0.14, 0.74],
          [-0.47, 0.43, 0.68],
          [0.47, 0.43, 0.68]
        ].forEach(([cx, cz, ch]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, ch, 10), matBamboo);
          post.position.set(cx, 0.08 + ch / 2, cz);
          const node = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.005, 6, 12), matDarkWood);
          node.rotation.x = Math.PI / 2;
          node.position.set(cx, 0.44, cz);
          group.add(post, node);
        });

        // 3. Thang tre 4 bậc đặt nghiêng phía TRƯỚC BÊN TRÁI (khớp ảnh thật)
        const ladderGroup = new THREE.Group();
        ladderGroup.position.set(-0.33, 0.17, 0.54);
        ladderGroup.rotation.x = 0.62;
        [-0.075, 0.075].forEach((lx) => {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.34, 8), matBamboo);
          rail.position.x = lx;
          ladderGroup.add(rail);
        });
        for (let r = 0; r < 4; r++) {
          const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8), matBamboo);
          rung.rotation.z = Math.PI / 2;
          rung.position.y = -0.11 + r * 0.072;
          ladderGroup.add(rung);
        }
        group.add(ladderGroup);

        // 4. Khoang nhà chính bằng phên nứa đan có khung tre dọc ngang & cửa mở phía trái + cửa sổ bên phải
        const cabinH = 0.46;
        const cabinY = deckY + 0.02 + cabinH / 2;
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.94, cabinH, 0.028), matWoven);
        backWall.position.set(0, cabinY, -0.39);
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.028, cabinH, 0.54), matWoven);
        leftWall.position.set(-0.47, cabinY, -0.12);
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.028, cabinH, 0.54), matWoven);
        rightWall.position.set(0.47, cabinY, -0.12);
        // Mặt trước khoang nhà: bên phải kín sau bàn làm việc, bên trái chừa cửa ra vào tối ấm
        const frontRightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.48, cabinH, 0.028), matWoven);
        frontRightPanel.position.set(0.23, cabinY, 0.14);
        const frontLeftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, cabinH, 0.028), matWoven);
        frontLeftPanel.position.set(-0.38, cabinY, 0.14);
        const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.03), matWoven);
        doorLintel.position.set(-0.15, deckY + 0.02 + cabinH - 0.05, 0.14);
        const interiorShade = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, cabinH - 0.04, 0.48),
          new THREE.MeshStandardMaterial({ color: 0x261d14, roughness: 0.95, side: THREE.BackSide })
        );
        interiorShade.position.set(0, cabinY, -0.12);
        group.add(backWall, leftWall, rightWall, frontRightPanel, frontLeftPanel, doorLintel, interiorShade);

        // Cửa sổ song tre bên vách hồi phải (khớp ảnh thật)
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.18), matDarkWood);
        winFrame.position.set(0.475, cabinY + 0.04, -0.12);
        group.add(winFrame);

        // 5. Bàn làm việc gỗ & Ghế đẩu trên hiên trước bên PHẢI (khớp ảnh thật)
        const deskGroup = new THREE.Group();
        deskGroup.position.set(0.18, deckY + 0.02, 0.27);
        const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.18), matDarkWood);
        deskTop.position.y = 0.15;
        deskGroup.add(deskTop);
        [[-0.13, -0.07], [0.13, -0.07], [-0.13, 0.07], [0.13, 0.07]].forEach(([dx, dz]) => {
          const dLeg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.02), matDarkWood);
          dLeg.position.set(dx, 0.075, dz);
          deskGroup.add(dLeg);
        });
        const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.07), matPaper);
        notebook.position.set(-0.04, 0.166, 0);
        notebook.rotation.y = 0.15;
        const smallBook = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.06), matPaper);
        smallBook.position.set(0.07, 0.166, 0.01);
        deskGroup.add(notebook, smallBook);

        // Ghế đẩu gỗ 4 chân trước bàn
        const stoolTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.09), matDarkWood);
        stoolTop.position.set(0.01, 0.09, 0.1);
        deskGroup.add(stoolTop);
        [[-0.04, 0.065], [0.06, 0.065], [-0.04, 0.135], [0.06, 0.135]].forEach(([sx, sz]) => {
          const sLeg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.09, 0.014), matDarkWood);
          sLeg.position.set(sx, 0.045, sz);
          deskGroup.add(sLeg);
        });
        group.add(deskGroup);

        // 6. Mái lá cọ hai mái dốc xù dày + mái hồi phụ + 5 chạc tre nẹp nóc mái (khớp ảnh thật)
        const roofCenterY = 0.86;
        const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 0.66), matShaggyThatch);
        roofLeft.position.set(0, roofCenterY, -0.22);
        roofLeft.rotation.x = -0.66;
        const roofRight = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 0.7), matShaggyThatch);
        roofRight.position.set(0, roofCenterY - 0.01, 0.25);
        roofRight.rotation.x = 0.64;

        // Đầu hồi tam giác lấp dưới mái chữ A
        const gableShape = new THREE.Shape();
        gableShape.moveTo(-0.43, 0);
        gableShape.lineTo(0.43, 0);
        gableShape.lineTo(0, 0.34);
        gableShape.closePath();
        const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.025, bevelEnabled: false });
        gableGeo.rotateY(Math.PI / 2);
        [-0.48, 0.455].forEach((gx) => {
          const gable = new THREE.Mesh(gableGeo, matWoven);
          gable.position.set(gx, 0.73, 0.01);
          group.add(gable);
        });

        // Mái phụ che hồi bên trái và phải (giống ảnh thật)
        [-0.58, 0.58].forEach((ex) => {
          const sideAwning = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.66), matShaggyThatch);
          sideAwning.position.set(ex, 0.74, -0.02);
          sideAwning.rotation.z = ex < 0 ? 0.38 : -0.38;
          group.add(sideAwning);
        });

        // Đòn nóc & 5 chạc tre nẹp chữ X nhô lên dọc đỉnh mái
        const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.28, 10), matBamboo);
        ridge.rotation.z = Math.PI / 2;
        ridge.position.set(0, 1.07, 0.01);
        group.add(roofLeft, roofRight, ridge);

        [-0.46, -0.23, 0, 0.23, 0.46].forEach((px) => {
          [-0.45, 0.45].forEach((ang) => {
            const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 6), matBamboo);
            peg.position.set(px, 1.09, 0.01);
            peg.rotation.x = ang;
            group.add(peg);
          });
        });

        // 7. Hai khóm tre xanh cao hai bên lán & Bụi dương xỉ rừng quanh lối đi
        const addBambooClump = (cx, cz, count, baseH) => {
          for (let b = 0; b < count; b++) {
            const ang = (b / count) * Math.PI * 2;
            const rad = 0.05 + (b % 3) * 0.045;
            const bx = cx + Math.cos(ang) * rad;
            const bz = cz + Math.sin(ang) * rad;
            const h = baseH + (b % 3) * 0.12;
            const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, h, 7), matBambooGreen);
            stalk.position.set(bx, 0.1 + h / 2, bz);
            stalk.rotation.z = (bx - cx) * 0.45;
            stalk.rotation.x = (bz - cz) * 0.45;
            group.add(stalk);

            for (let l = 0; l < 3; l++) {
              const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), l % 2 === 0 ? matFernBright : matFernDark);
              tuft.position.set(bx + (bx - cx) * 0.15, 0.1 + h * (0.68 + l * 0.14), bz);
              group.add(tuft);
            }
          }
        };
        addBambooClump(-0.62, 0.02, 5, 0.96);
        addBambooClump(0.63, 0.05, 7, 1.04);

        // 8 bụi dương xỉ tỏa lá quanh dốc đất & hai bên đường mòn
        [
          [-0.56, 0.48, 1.15],
          [-0.44, 0.64, 0.95],
          [-0.12, 0.56, 1.0],
          [0.14, 0.52, 1.1],
          [0.44, 0.58, 1.05],
          [0.58, 0.42, 0.95],
          [-0.64, -0.35, 1.1],
          [0.64, -0.35, 1.15]
        ].forEach(([fx, fz, sc]) => {
          const fern = buildFernCluster(THREE, matFernDark, matFernBright);
          fern.position.set(fx, 0.09, fz);
          fern.scale.set(sc, sc, sc);
          group.add(fern);
        });

        // Bụi cây rừng xanh rậm phía sau lán
        [
          [-0.6, -0.58, 0.24],
          [0.62, -0.56, 0.26],
          [-0.28, -0.64, 0.2],
          [0.28, -0.64, 0.22]
        ].forEach(([bx, bz, br]) => {
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), matFernDark);
          bush.position.set(bx, 0.22 + br * 0.6, bz);
          group.add(bush);
        });
        break;
      }

      case 'bazooka': {
        // SÚNG PHÓNG LỰU BAZOOKA & ĐẠN LÕM QUÂN GIỚI 1947 (khớp ảnh mẫu trưng bày trên giá gỗ 2 tầng)
        const matChippedOlive = new THREE.MeshStandardMaterial({
          map: getChippedGreenMetalTexture(),
          roughness: 0.52,
          metalness: 0.58
        });
        const matPlaqueBrass = new THREE.MeshStandardMaterial({
          map: getCustomBrassPlaqueTexture('plaque_bazooka_1947', 'Bazooka & Đạn Lõm - Quân Giới 1947'),
          roughness: 0.4,
          metalness: 0.5
        });

        // 1. Đế gỗ gụ vát bậc & bảng tên đồng phía trước
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.052, 0.44), matWood);
        plinth.position.y = 0.026;
        const plinthStep = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.026, 0.39), matDarkWood);
        plinthStep.position.y = 0.065;
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.044, 0.01), matPlaqueBrass);
        plaque.position.set(0.06, 0.045, 0.218);
        plaque.rotation.x = -0.22;
        group.add(plinth, plinthStep, plaque);

        // 2. Hai trụ đỡ cao phía sau nâng thân ống Bazooka
        [-0.24, 0.22].forEach((px) => {
          const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.14), matDarkWood);
          baseFoot.position.set(px, 0.088, -0.04);
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, 0.085), matWood);
          col.position.set(px, 0.23, -0.04);
          const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.11), matDarkWood);
          saddle.position.set(px, 0.37, -0.04);
          group.add(baseFoot, col, saddle);
        });

        // 3. Thân ống phóng Bazooka (hướng nòng sang trái -X giống ảnh mẫu)
        const baz = new THREE.Group();
        baz.position.set(0, 0.425, -0.04);

        const tubePts = [
          new THREE.Vector2(0.076, -0.47),
          new THREE.Vector2(0.076, -0.44),
          new THREE.Vector2(0.060, -0.42),
          new THREE.Vector2(0.056, 0.38),
          new THREE.Vector2(0.064, 0.42)
        ];
        const tube = new THREE.Mesh(new THREE.LatheGeometry(tubePts, 28), matChippedOlive);
        tube.rotation.z = -Math.PI / 2; // đầu nòng -0.47 ở bên TRÁI (-X)
        baz.add(tube);

        // Vòng đai khớp nối giữa ống, đai sau & chốt khóa dưới nòng
        [-0.1, 0.28].forEach((rx) => {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.028, 24), matGunMetal);
          ring.rotation.z = Math.PI / 2;
          ring.position.x = rx;
          baz.add(ring);
        });
        const muzzleLatch = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 8, 14), matGunMetal);
        muzzleLatch.position.set(-0.44, -0.072, 0);
        baz.add(muzzleLatch);

        // Tay cầm cò màu nâu sẫm, vành cò & cò súng
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.14, 0.042), matDarkWood);
        grip.position.set(-0.01, -0.115, 0);
        grip.rotation.z = 0.16;
        const triggerHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.04), matGunMetal);
        triggerHousing.position.set(-0.04, -0.062, 0);
        const guard = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16), matGunMetal);
        guard.position.set(-0.065, -0.085, 0);
        baz.add(grip, triggerHousing, guard);

        // Thước ngắm gập thẳng đứng ở trên giữa + tai ngắm sau
        const sightBase = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.03), matGunMetal);
        sightBase.position.set(-0.01, 0.064, 0);
        const sightLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.075, 0.024), matGunMetal);
        sightLeaf.position.set(0.01, 0.105, 0);
        const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.045, 0.026), matGunMetal);
        rearSight.position.set(0.25, 0.08, 0);
        baz.add(sightBase, sightLeaf, rearSight);

        // Đế tỳ vai thép cong phía đuôi & thanh giằng chéo
        const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.19, 0.085), matChippedOlive);
        buttPad.position.set(0.42, -0.045, 0);
        buttPad.rotation.z = -0.12;
        const braceRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 10), matGunMetal);
        braceRod.position.set(0.35, -0.09, 0);
        braceRod.rotation.z = 0.85;
        baz.add(buttPad, braceRod);

        group.add(baz);

        // 4. Hai giá gỗ thấp phía trước & Quả đạn lõm 4 cánh đuôi nằm bên dưới
        [-0.08, 0.18].forEach((cx) => {
          const block = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.09), matWood);
          block.position.set(cx, 0.108, 0.08);
          group.add(block);
        });

        const shell = new THREE.Group();
        shell.position.set(0.06, 0.158, 0.08);
        const shellPts = [
          new THREE.Vector2(0.004, -0.25),
          new THREE.Vector2(0.044, -0.15),
          new THREE.Vector2(0.044, -0.09),
          new THREE.Vector2(0.024, -0.02),
          new THREE.Vector2(0.022, 0.24)
        ];
        const shellMesh = new THREE.Mesh(new THREE.LatheGeometry(shellPts, 24), matChippedOlive);
        shellMesh.rotation.z = -Math.PI / 2;
        const silverTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 16), matMetal);
        silverTip.rotation.z = Math.PI / 2;
        silverTip.position.x = -0.23;
        shell.add(shellMesh, silverTip);

        // 4 cánh đuôi ổn định lớn góc vát xuôi ra sau
        for (let f = 0; f < 4; f++) {
          const finShape = new THREE.Shape();
          finShape.moveTo(-0.04, 0.018);
          finShape.lineTo(0.06, 0.072);
          finShape.lineTo(0.08, 0.018);
          finShape.closePath();
          const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.006, bevelEnabled: false });
          finGeo.translate(0, 0, -0.003);
          const fin = new THREE.Mesh(finGeo, matChippedOlive);
          fin.position.x = 0.2;
          fin.rotation.x = Math.PI / 4 + (f * Math.PI) / 2;
          shell.add(fin);
        }
        group.add(shell);
        break;
      }

      case 'radio': {
        // MÁY PHÁT SÓNG ĐÀI TIẾNG NÓI VIỆT NAM & ĐIỆN ĐÀI ATK (khớp ảnh mẫu: 2 khối thép, 5 bóng đèn chân không phát sáng, 3 cuộn đồng xoắn, tai nghe & khóa Morse)
        const matIron = new THREE.MeshStandardMaterial({
          map: getChippedIronTexture(),
          roughness: 0.48,
          metalness: 0.68
        });
        const matCopper = new THREE.MeshStandardMaterial({ color: 0xc27742, roughness: 0.28, metalness: 0.88 });
        const matMeter = new THREE.MeshStandardMaterial({ map: getArchivalMeterTexture(), roughness: 0.4 });
        const matWire = new THREE.MeshStandardMaterial({ color: 0x262420, roughness: 0.8 });

        // 1. Khối máy phát trái (có 5 đèn điện tử chân không phát sáng & cuộn đồng đứng)
        const leftUnit = new THREE.Group();
        leftUnit.position.set(-0.26, 0, -0.06);
        leftUnit.rotation.y = 0.22;

        const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.175, 0.23), matIron);
        lBox.position.y = 0.088;
        leftUnit.add(lBox);

        // Mặt đồng hồ bán nguyệt & 6 núm vặn
        const lMeter = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.056), matMeter);
        lMeter.position.set(0, 0.115, 0.117);
        leftUnit.add(lMeter);
        [-0.13, -0.07, 0, 0.07, 0.13].forEach((kx) => {
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.018, 12), matGunMetal);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(kx, 0.048, 0.12);
          leftUnit.add(knob);
        });

        // Hộp biến thế nhỏ phía sau trái & Cuộn dây đồng đứng bên trên
        const subBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.1), matIron);
        subBox.position.set(-0.1, 0.22, -0.04);
        leftUnit.add(subBox);
        for (let c = 0; c < 10; c++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 18), matCopper);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(-0.1, 0.28 + c * 0.0095, -0.04);
          leftUnit.add(ring);
        }

        // 5 bóng đèn điện tử chân không phát sáng ấm trên mặt máy trái
        [
          [-0.14, 0.04, 0.075],
          [-0.07, 0.04, 0.11],
          [0.01, 0.04, 0.07],
          [0.08, 0.04, 0.095],
          [0.15, 0.04, 0.135]
        ].forEach(([tx, tz, th], idx) => {
          const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.024, 12), matGunMetal);
          socket.position.set(tx, 0.185, tz);
          const bulb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.016, 0.022, th, 14),
            new THREE.MeshStandardMaterial({
              color: 0xffe4b8,
              emissive: 0xff9d2e,
              emissiveIntensity: idx === 1 || idx === 4 ? 1.5 : 0.7,
              transparent: true,
              opacity: 0.78
            })
          );
          bulb.position.set(tx, 0.195 + th / 2, tz);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), matWire);
          cap.position.set(tx, 0.195 + th, tz);
          leftUnit.add(socket, bulb, cap);
        });
        group.add(leftUnit);

        // 2. Khối máy thu/khuếch đại phải (lớn hơn + 2 cuộn đồng xoắn cỡ lớn trên nóc)
        const rightUnit = new THREE.Group();
        rightUnit.position.set(0.22, 0, 0.02);
        rightUnit.rotation.y = -0.18;

        const rBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.215, 0.26), matIron);
        rBox.position.y = 0.108;
        rightUnit.add(rBox);

        const rMeter = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.072), matMeter);
        rMeter.position.set(0, 0.145, 0.132);
        rightUnit.add(rMeter);
        [-0.15, -0.07, 0, 0.07, 0.15].forEach((kx) => {
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.022, 14), matGunMetal);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(kx, 0.058, 0.136);
          rightUnit.add(knob);
        });

        // Cuộn dây đồng đứng bên trái nóc máy phải
        for (let c = 0; c < 14; c++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0055, 7, 20), matCopper);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(-0.11, 0.23 + c * 0.012, -0.03);
          rightUnit.add(ring);
        }
        const coilHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 16, Math.PI), matMetal);
        coilHandle.position.set(-0.11, 0.39, -0.03);
        rightUnit.add(coilHandle);

        // Cuộn dây đồng nằm ngang trên giá đỡ bên phải nóc máy phải
        for (let c = 0; c < 14; c++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0055, 7, 22), matCopper);
          ring.rotation.y = Math.PI / 2;
          ring.position.set(0.0 + c * 0.014, 0.315, 0.01);
          rightUnit.add(ring);
        }
        [0.02, 0.16].forEach((sx) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 8), matMetal);
          leg.position.set(sx, 0.235, 0.01);
          rightUnit.add(leg);
        });
        group.add(rightUnit);

        // 3. Tai nghe kim loại bọc da (trước trái), Khóa Morse (trước giữa) & Dây nối uốn lượn
        const hpGroup = new THREE.Group();
        hpGroup.position.set(-0.28, 0.025, 0.24);
        hpGroup.rotation.y = 0.5;
        const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.007, 8, 20, Math.PI), matMetal);
        hpBand.rotation.x = Math.PI / 2;
        hpBand.position.set(0, 0.02, -0.03);
        [-0.06, 0.06].forEach((ex) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.026, 16), matMetal);
          cup.rotation.z = Math.PI / 2;
          cup.position.set(ex, 0.018, 0.02);
          hpGroup.add(cup);
        });
        group.add(hpGroup);

        const morseBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.08), matDarkWood);
        morseBase.position.set(-0.04, 0.012, 0.26);
        morseBase.rotation.y = -0.3;
        const morseLever = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.018), matMetal);
        morseLever.position.set(-0.04, 0.038, 0.26);
        morseLever.rotation.y = -0.3;
        const morseKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), matWire);
        morseKnob.position.set(-0.08, 0.052, 0.27);
        group.add(morseBase, morseLever, morseKnob);

        const cable1 = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.42, 0.04, 0.02),
          new THREE.Vector3(-0.44, 0.01, 0.2),
          new THREE.Vector3(-0.32, 0.01, 0.24),
          new THREE.Vector3(-0.06, 0.01, 0.25),
          new THREE.Vector3(0.45, 0.01, 0.16),
          new THREE.Vector3(0.42, 0.05, 0.02)
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(cable1, 28, 0.005, 6, false), matWire));
        break;
      }

      case 'press': {
        // MÁY IN TYPO QUAY TAY & BÁO CỨU QUỐC 1947 (khớp ảnh mẫu: khung gang vòm, đĩa tán mực tròn, bánh đà 6 nan, ngăn kéo báo)
        const matIron = new THREE.MeshStandardMaterial({
          map: getChippedIronTexture(),
          roughness: 0.48,
          metalness: 0.72
        });

        // 1. Khung gang đúc vòm 2 bên
        const frameShape = new THREE.Shape();
        frameShape.moveTo(-0.22, 0);
        frameShape.lineTo(-0.14, 0);
        frameShape.lineTo(-0.11, 0.28);
        frameShape.lineTo(0.14, 0.28);
        frameShape.lineTo(0.18, 0);
        frameShape.lineTo(0.25, 0);
        frameShape.lineTo(0.23, 0.44);
        frameShape.lineTo(-0.2, 0.44);
        frameShape.closePath();
        const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: 0.04, bevelEnabled: false });

        [-0.21, 0.17].forEach((fx) => {
          const side = new THREE.Mesh(frameGeo, matIron);
          side.rotation.y = Math.PI / 2;
          side.position.set(fx, 0, 0);
          group.add(side);
        });

        // Bàn ép phẳng & Khay chữ chì đúc nổi bên trên
        const bedPlate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.44), matIron);
        bedPlate.position.set(0, 0.34, 0.05);
        const typeBed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.26), matGunMetal);
        typeBed.position.set(0, 0.37, 0.08);
        group.add(bedPlate, typeBed);
        for (let rz = 0; rz < 6; rz++) {
          for (let rx = 0; rx < 5; rx++) {
            const block = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.028), matMetal);
            block.position.set(-0.095 + rx * 0.048, 0.388, -0.01 + rz * 0.036);
            group.add(block);
          }
        }

        // Hai trục lô lăn mực thép bóng phía trên bàn chữ
        [0.01, -0.05].forEach((rz) => {
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.4, 18), matMetal);
          roller.rotation.z = Math.PI / 2;
          roller.position.set(0, 0.445, rz);
          group.add(roller);
        });

        // Đĩa tán mực tròn lớn đặt nghiêng phía sau trên (đặc trưng máy Typo trong ảnh)
        const inkDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 28), matIron);
        inkDisk.position.set(0, 0.56, -0.14);
        inkDisk.rotation.x = 0.65;
        const diskStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 12), matIron);
        diskStem.position.set(0, 0.48, -0.16);
        group.add(inkDisk, diskStem);

        // Bánh đà lớn 6 nan bên TRÁI (-X) kèm tay quay gỗ dưới & tay nắm gỗ phụ trên
        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(-0.24, 0.25, -0.02);
        const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 12, 32), matMetal);
        wheelRim.rotation.y = Math.PI / 2;
        const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16), matIron);
        wheelHub.rotation.z = Math.PI / 2;
        wheelGroup.add(wheelRim, wheelHub);
        for (let sp = 0; sp < 6; sp++) {
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.36, 8), matIron);
          spoke.position.x = 0;
          spoke.rotation.x = (sp * Math.PI) / 3;
          wheelGroup.add(spoke);
        }
        // Tay quay gỗ phía dưới và tay cầm phụ phía trên
        const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.025), matIron);
        crankArm.position.set(-0.04, -0.12, 0.08);
        crankArm.rotation.x = 0.6;
        const crankWood = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.12, 12), matWood);
        crankWood.rotation.z = Math.PI / 2;
        crankWood.position.set(-0.1, -0.17, 0.12);

        const topHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.12, 12), matWood);
        topHandle.rotation.z = Math.PI / 2;
        topHandle.position.set(-0.1, 0.21, -0.06);
        wheelGroup.add(crankArm, crankWood, topHandle);
        group.add(wheelGroup);

        // Hộp bánh răng / bánh đà tròn sơn sờn bên PHẢI (+X)
        const rightDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.065, 28), matIron);
        rightDrum.rotation.z = Math.PI / 2;
        rightDrum.position.set(0.24, 0.26, -0.05);
        group.add(rightDrum);

        // Ngăn kéo gỗ nhô ra phía trước chứa chồng Báo Cứu Quốc 1947
        const drawerGroup = new THREE.Group();
        drawerGroup.position.set(0, 0.12, 0.26);
        drawerGroup.rotation.x = 0.14;
        const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.34), matWood);
        const drawerPull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.025), matIron);
        drawerPull.position.set(0, -0.005, 0.175);
        const paperStack = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.028, 0.29), matPaper);
        paperStack.position.y = 0.032;
        const topPaper = new THREE.Mesh(
          new THREE.PlaneGeometry(0.3, 0.28),
          new THREE.MeshStandardMaterial({ map: getNewspaperTexture(), roughness: 0.86 })
        );
        topPaper.rotation.x = -Math.PI / 2;
        topPaper.position.y = 0.048;
        drawerGroup.add(drawerBox, drawerPull, paperStack, topPaper);
        group.add(drawerGroup);
        break;
      }

      case 'lantern': {
        // 1. BÊN TRÁI: KẸP GỖ SỒI PHONG HÓA & VĂN KIỆN CHỈ THỊ 15/10/1947 ĐÓNG DẤU ĐỎ
        const clipHolder = new THREE.Group();
        clipHolder.position.set(-0.22, 0.01, 0.05);
        clipHolder.rotation.y = 0.22;

        // Giá đỡ gỗ nghiêng phía sau để dựng tấm bảng kẹp hướng thẳng mặt về phía trước (+Z)
        const easelProp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.04), matDarkWood);
        easelProp.position.set(0, 0.11, -0.09);
        easelProp.rotation.x = -0.35;
        clipHolder.add(easelProp);

        const boardTilt = new THREE.Group();
        boardTilt.position.set(0, 0.21, 0.02);
        boardTilt.rotation.x = 0.96;

        // Tấm kẹp gỗ 3 thanh ghép sẫm màu
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.024, 0.48), matDarkWood);
        boardTilt.add(board);
        [-0.08, 0.08].forEach((sx) => {
          const seam = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.48), matGunMetal);
          seam.position.x = sx;
          boardTilt.add(seam);
        });

        // 2 tờ giấy cũ xếp hơi lệch góc
        const sheetBottom = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.006, 0.4), matPaper);
        sheetBottom.position.set(0.004, 0.015, 0.02);
        sheetBottom.rotation.y = -0.028;
        const sheetTop = new THREE.Mesh(
          new THREE.PlaneGeometry(0.305, 0.395),
          new THREE.MeshStandardMaterial({ map: getDirectiveTexture(), roughness: 0.88 })
        );
        sheetTop.rotation.x = -Math.PI / 2;
        sheetTop.position.set(0, 0.02, 0.022);
        boardTilt.add(sheetBottom, sheetTop);

        // Khóa kẹp đồng cổ điển ở đầu trên bảng gỗ
        const matAgedBrass = new THREE.MeshStandardMaterial({ color: 0x9b8042, roughness: 0.42, metalness: 0.78 });
        const clipPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.055), matAgedBrass);
        clipPlate.position.set(0, 0.028, -0.175);
        const clipEar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.014, 16), matAgedBrass);
        clipEar.position.set(0, 0.034, -0.215);
        const clipHole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 12), matDarkWood);
        clipHole.position.set(0, 0.034, -0.218);
        const clipHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 12), matAgedBrass);
        clipHinge.rotation.z = Math.PI / 2;
        clipHinge.position.set(0, 0.038, -0.195);
        boardTilt.add(clipPlate, clipEar, clipHole, clipHinge);

        clipHolder.add(boardTilt);
        group.add(clipHolder);

        // 2. BÊN PHẢI: ĐÈN BÃO THÉP SƠN XANH RÊU SỜN GỈ (sát ảnh thật)
        const matGreenSteel = new THREE.MeshStandardMaterial({
          map: getChippedGreenMetalTexture(),
          roughness: 0.56,
          metalness: 0.48
        });
        const matWireSteel = new THREE.MeshStandardMaterial({ color: 0x5c6062, roughness: 0.45, metalness: 0.78 });

        const lantern = new THREE.Group();
        lantern.position.set(0.24, 0, -0.03);
        lantern.rotation.y = -0.25;

        // Bầu dầu phân bậc xanh rêu LatheGeometry
        const tankPts = [
          new THREE.Vector2(0.155, 0),
          new THREE.Vector2(0.152, 0.016),
          new THREE.Vector2(0.135, 0.025),
          new THREE.Vector2(0.132, 0.088),
          new THREE.Vector2(0.105, 0.125),
          new THREE.Vector2(0.056, 0.138)
        ];
        const tank = new THREE.Mesh(new THREE.LatheGeometry(tankPts, 28), matGreenSteel);
        lantern.add(tank);

        // Bảng đồng nhỏ gắn mặt trước bầu dầu
        const lPlaque = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.038, 0.008),
          new THREE.MeshStandardMaterial({ map: getLanternPlaqueTexture(), roughness: 0.45, metalness: 0.4 })
        );
        lPlaque.position.set(0, 0.055, 0.134);
        lantern.add(lPlaque);

        // Nắp bình dầu bằng đồng có khía & núm vặn chỉnh bấc bên phải
        const fillerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 16), matBrass);
        fillerNeck.position.set(0, 0.118, 0.095);
        fillerNeck.rotation.x = 0.42;
        const fillerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 18), matBrass);
        fillerCap.position.set(0, 0.13, 0.102);
        fillerCap.rotation.x = 0.42;
        const wickStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.085, 8), matBrass);
        wickStem.rotation.z = Math.PI / 2;
        wickStem.rotation.y = -0.35;
        wickStem.position.set(0.065, 0.124, 0.045);
        const wickKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), matBrass);
        wickKnob.rotation.z = Math.PI / 2;
        wickKnob.rotation.y = -0.35;
        wickKnob.position.set(0.105, 0.124, 0.06);
        lantern.add(fillerNeck, fillerCap, wickStem, wickKnob);

        // Cổ đồng giữ bầu kính & đầu đốt bên trong
        const burnerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.04, 24), matBrass);
        burnerCollar.position.y = 0.155;
        const burnerDome = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), matGunMetal);
        burnerDome.position.y = 0.185;
        const wickGlow = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 10), new THREE.MeshBasicMaterial({ color: 0xffeb99 }));
        wickGlow.position.y = 0.21;
        lantern.add(burnerCollar, burnerDome, wickGlow);

        // Bầu kính trong suốt dáng quả lê LatheGeometry
        const globePts = [
          new THREE.Vector2(0.064, 0.175),
          new THREE.Vector2(0.102, 0.22),
          new THREE.Vector2(0.104, 0.275),
          new THREE.Vector2(0.072, 0.39)
        ];
        const globe = new THREE.Mesh(
          new THREE.LatheGeometry(globePts, 28),
          new THREE.MeshStandardMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.12, side: THREE.DoubleSide })
        );
        lantern.add(globe);

        // Lồng dây thép đan chéo chữ X bảo vệ bầu kính + vòng dây giữa
        const midWireRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.004, 8, 28), matWireSteel);
        midWireRing.rotation.x = Math.PI / 2;
        midWireRing.position.y = 0.265;
        lantern.add(midWireRing);

        [
          [[-0.085, 0.19, 0.065], [0, 0.265, 0.108], [0.085, 0.345, 0.065]],
          [[0.085, 0.19, 0.065], [0, 0.265, 0.108], [-0.085, 0.345, 0.065]],
          [[-0.085, 0.19, -0.065], [0, 0.265, -0.108], [0.085, 0.345, -0.065]],
          [[0.085, 0.19, -0.065], [0, 0.265, -0.108], [-0.085, 0.345, -0.065]]
        ].forEach((pts) => {
          const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
          lantern.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0038, 6, false), matWireSteel));
        });

        // Hai ống dẫn khí hai bên uốn cong đối xứng (xanh rêu)
        [-1, 1].forEach((side) => {
          const tubeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.125, 0.095, 0),
            new THREE.Vector3(side * 0.168, 0.12, 0),
            new THREE.Vector3(side * 0.17, 0.29, 0),
            new THREE.Vector3(side * 0.162, 0.43, 0),
            new THREE.Vector3(side * 0.075, 0.465, 0)
          ]);
          const airTube = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 20, 0.016, 10, false), matGreenSteel);
          lantern.add(airTube);
        });

        // Cần gạt nâng bầu kính bên ống trái
        const liftLever = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.018), matWireSteel);
        liftLever.position.set(-0.15, 0.2, 0.02);
        lantern.add(liftLever);

        // Chụp ống khói trên, vành che mưa loe, mũ thông gió có lỗ và quai xách thép cong
        const upperNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 24), matGunMetal);
        upperNeck.position.y = 0.41;
        const rainSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.112, 0.036, 28), matGreenSteel);
        rainSkirt.position.y = 0.438;
        const chimneyDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.078, 0.07, 24), matGreenSteel);
        chimneyDrum.position.y = 0.485;
        const ventBand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 20), matGunMetal);
        ventBand.position.y = 0.525;
        const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.088, 0.024, 24), matGreenSteel);
        topCap.position.y = 0.545;
        const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.004, 8, 18), matWireSteel);
        topLoop.position.y = 0.576;

        const bailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.152, 0.44, 0),
          new THREE.Vector3(-0.11, 0.55, 0),
          new THREE.Vector3(0, 0.59, 0),
          new THREE.Vector3(0.11, 0.55, 0),
          new THREE.Vector3(0.152, 0.44, 0)
        ]);
        const bailHandle = new THREE.Mesh(new THREE.TubeGeometry(bailCurve, 22, 0.0045, 6, false), matWireSteel);

        lantern.add(upperNeck, rainSkirt, chimneyDrum, ventBand, topCap, topLoop, bailHandle);
        group.add(lantern);
        break;
      }

      case 'boat': {
        // SA BÀN TRẬN PHÁO KÍCH SÔNG LÔ 1947 (khớp ảnh mẫu: đế gỗ gụ có bảng đồng, 2 vách núi đá vôi phủ tre xanh, 3 ụ pháo nổ súng khói lửa, 5 tàu chiến Pháp bốc cháy trên sông ngọc bích)
        const matCliff = new THREE.MeshStandardMaterial({ color: 0x4f5349, roughness: 0.94 });
        const matMoss = new THREE.MeshStandardMaterial({ color: 0x4c682d, roughness: 0.92 });
        const matTree = new THREE.MeshStandardMaterial({ color: 0x355c24, roughness: 0.88 });
        const matBambooGr = new THREE.MeshStandardMaterial({ color: 0x628b3b, roughness: 0.72 });
        const matFire = new THREE.MeshBasicMaterial({ color: 0xff7718 });
        const matFlameCore = new THREE.MeshBasicMaterial({ color: 0xffd24d });
        const matSmoke = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.95, transparent: true, opacity: 0.88 });

        // 1. Đế gỗ gụ vát bậc & bảng đồng "TRẬN PHÁO KÍCH SÔNG LÔ 1947"
        const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.055, 0.96), matDarkWood);
        plinth1.position.y = 0.028;
        const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.9), matWood);
        plinth2.position.y = 0.075;
        const plaqueMat = new THREE.MeshStandardMaterial({
          map: getCustomBrassPlaqueTexture('plaque_song_lo_1947', 'TRẬN PHÁO KÍCH SÔNG LÔ 1947'),
          roughness: 0.4,
          metalness: 0.5
        });
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.042, 0.01), plaqueMat);
        plaque.position.set(0, 0.068, 0.455);
        group.add(plinth1, plinth2, plaque);

        // 2. Dòng sông Lô xanh ngọc bích ở giữa hai triền núi đá
        const river = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.05, 0.84),
          new THREE.MeshStandardMaterial({ map: getWaterTexture(), roughness: 0.2, metalness: 0.35 })
        );
        river.position.y = 0.12;
        group.add(river);

        const riverTag = new THREE.Mesh(
          new THREE.PlaneGeometry(0.16, 0.045),
          new THREE.MeshBasicMaterial({
            map: makeCanvasTex('song_lo_water_tag', 128, 36, (ctx, w, h) => {
              ctx.fillStyle = 'rgba(20, 72, 62, 0.85)';
              ctx.fillRect(0, 0, w, h);
              ctx.strokeStyle = '#d4efe6';
              ctx.strokeRect(2, 2, w - 4, h - 4);
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 18px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('SÔNG LÔ', w / 2, 24);
            })
          })
        );
        riverTag.rotation.x = -Math.PI / 2;
        riverTag.position.set(-0.04, 0.148, 0.24);
        group.add(riverTag);

        // 3. Vách núi đá vôi bờ trái & bờ phải (tạo hẻm sông ở giữa)
        const addCliffMass = (cx, cz, sx, sy, sz) => {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), matCliff);
          rock.scale.set(sx, sy, sz);
          rock.position.set(cx, 0.14 + sy * 0.11, cz);
          rock.rotation.y = cx * 3 + cz;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.22, 0.04, sz * 0.22), matMoss);
          cap.position.set(cx, 0.14 + sy * 0.23, cz);
          group.add(rock, cap);
        };
        // Bờ trái (dài và cao)
        [
          [-0.44, -0.22, 1.5, 1.4, 1.5],
          [-0.24, -0.2, 1.1, 1.3, 1.2],
          [-0.46, 0.04, 1.5, 1.1, 1.3],
          [-0.26, 0.02, 1.1, 1.0, 1.1]
        ].forEach((c) => addCliffMass(c[0], c[1], c[2], c[3], c[4]));
        // Bờ phải
        [
          [0.44, -0.18, 1.4, 1.3, 1.4],
          [0.25, -0.22, 1.0, 1.2, 1.1],
          [0.44, 0.14, 1.4, 1.0, 1.3]
        ].forEach((c) => addCliffMass(c[0], c[1], c[2], c[3], c[4]));

        // Rừng tre & cây xanh trên hai đỉnh núi
        [
          [-0.5, -0.3],
          [-0.36, -0.32],
          [-0.54, -0.1],
          [0.48, -0.28],
          [0.34, -0.3],
          [0.52, 0.06]
        ].forEach(([tx, tz], i) => {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.16, 6), matBambooGr);
          trunk.position.set(tx, 0.44, tz);
          const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075 + (i % 2) * 0.02, 1), i % 2 === 0 ? matTree : matBambooGr);
          crown.position.set(tx, 0.54, tz);
          group.add(trunk, crown);
        });

        // 4. Ba trận địa pháo 75mm đang khai hỏa với khói trắng & chớp lửa
        const addArtillery = (ax, az, ay, yaw) => {
          const art = new THREE.Group();
          art.position.set(ax, ay, az);
          art.rotation.y = yaw;
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.16, 10), matGunMetal);
          bar.rotation.z = -Math.PI / 2;
          bar.position.set(0.04, 0.025, 0);
          const sh = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.08), matOlive);
          sh.position.set(0.02, 0.03, 0);
          const flash = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 8), matFire);
          flash.rotation.z = -Math.PI / 2;
          flash.position.set(0.14, 0.025, 0);
          const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), matSmoke);
          puff1.position.set(0.17, 0.03, 0);
          const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), matSmoke);
          puff2.position.set(0.21, 0.04, 0.01);
          art.add(bar, sh, flash, puff1, puff2);
          group.add(art);
        };
        addArtillery(-0.24, -0.04, 0.34, -0.45);
        addArtillery(-0.18, -0.18, 0.38, -0.2);
        addArtillery(0.38, 0.06, 0.33, 2.75);

        // 5. Năm con tàu trên Sông Lô (gồm 3 tàu bốc cháy dữ dội)
        const addShip = (sx, sz, yaw, burning, scale = 1) => {
          const s = new THREE.Group();
          s.position.set(sx, 0.15, sz);
          s.rotation.y = yaw;
          s.scale.set(scale, scale, scale);
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.068), matMetal);
          const bow = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.065, 4), matMetal);
          bow.rotation.z = -Math.PI / 2;
          bow.rotation.x = Math.PI / 4;
          bow.position.x = 0.13;
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.048), matGunMetal);
          bridge.position.set(-0.02, 0.035, 0);
          s.add(hull, bow, bridge);
          if (burning) {
            const flame1 = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 7), matFire);
            flame1.position.set(0.03, 0.065, 0);
            const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 7), matFlameCore);
            flame2.position.set(0.03, 0.06, 0);
            const smk1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), matSmoke);
            smk1.position.set(0.01, 0.13, 0);
            const smk2 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matSmoke);
            smk2.position.set(-0.02, 0.17, 0.01);
            s.add(flame1, flame2, smk1, smk2);
          }
          group.add(s);
        };
        addShip(-0.4, 0.28, 0.12, true, 0.95);
        addShip(-0.14, 0.24, 0.35, true, 0.95);
        addShip(0.14, 0.14, 1.15, true, 0.9);
        addShip(0.04, 0.02, 1.25, false, 0.85);
        addShip(0.09, -0.16, 1.65, false, 0.8);
        break;
      }

      case 'rifle': {
        // SÚNG TRƯỜNG K44 & MAS-36 TRẬN ĐÈO BÔNG LAU 1947 (khớp ảnh mẫu: giá gỗ 2 tầng rãnh khuyết + bảng đồng + dây da chùng)
        const matRiflePlaque = new THREE.MeshStandardMaterial({
          map: getCustomBrassPlaqueTexture('plaque_bong_lau_1947', 'Đèo Bông Lau - 1947'),
          roughness: 0.4,
          metalness: 0.5
        });

        // 1. Đế hộp gỗ rỗng lòng & bảng đồng "Đèo Bông Lau - 1947"
        const baseBottom = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.28), matDarkWood);
        baseBottom.position.y = 0.015;
        const frontRail = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 0.032), matWood);
        frontRail.position.set(0, 0.055, 0.124);
        const backRail = frontRail.clone();
        backRail.position.z = -0.124;
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.048, 0.01), matRiflePlaque);
        plaque.position.set(0, 0.056, 0.142);
        group.add(baseBottom, frontRail, backRail, plaque);

        // Hai thanh đứng có khuyết rãnh đỡ súng (ExtrudeGeometry)
        const uprightShape = new THREE.Shape();
        uprightShape.moveTo(-0.14, 0);
        uprightShape.lineTo(0.14, 0);
        uprightShape.lineTo(0.14, 0.18);
        uprightShape.lineTo(0.08, 0.18);
        uprightShape.lineTo(0.08, 0.15);
        uprightShape.lineTo(0.02, 0.15);
        uprightShape.lineTo(0.02, 0.46);
        uprightShape.lineTo(-0.04, 0.46);
        uprightShape.lineTo(-0.04, 0.36);
        uprightShape.lineTo(-0.09, 0.36);
        uprightShape.lineTo(-0.09, 0.44);
        uprightShape.lineTo(-0.14, 0.44);
        uprightShape.closePath();
        const uprightGeo = new THREE.ExtrudeGeometry(uprightShape, { depth: 0.032, bevelEnabled: false });
        [-0.36, 0.31].forEach((ux) => {
          const post = new THREE.Mesh(uprightGeo, matWood);
          post.rotation.y = Math.PI / 2;
          post.position.set(ux, 0.03, 0);
          group.add(post);
        });

        // 2. Súng trường báng gỗ dài K44 / Mas-36 nằm ngang trên giá
        const rifle = new THREE.Group();
        rifle.position.set(0.04, 0.215, 0.05);

        const stockShape = new THREE.Shape();
        stockShape.moveTo(-0.56, -0.075);
        stockShape.lineTo(-0.56, 0.02);
        stockShape.lineTo(-0.34, 0.032);
        stockShape.lineTo(-0.26, 0.048);
        stockShape.lineTo(0.28, 0.045);
        stockShape.lineTo(0.28, 0.005);
        stockShape.lineTo(-0.24, -0.005);
        stockShape.lineTo(-0.34, -0.035);
        stockShape.closePath();
        const stockGeo = new THREE.ExtrudeGeometry(stockShape, {
          depth: 0.042,
          bevelEnabled: true,
          bevelThickness: 0.005,
          bevelSize: 0.005,
          bevelSegments: 2
        });
        stockGeo.translate(0, 0, -0.021);
        const stock = new THREE.Mesh(stockGeo, matWood);

        // Nòng thép kéo dài, khóa nòng có tay kéo gập xuống, thước ngắm & đầu ruồi
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.94, 16), matGunMetal);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.06, 0.048, 0);
        const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.22, 14), matGunMetal);
        receiver.rotation.z = Math.PI / 2;
        receiver.position.set(-0.2, 0.048, 0);
        const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8), matMetal);
        boltStem.position.set(-0.22, 0.03, 0.028);
        boltStem.rotation.x = 0.6;
        const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), matMetal);
        boltKnob.position.set(-0.22, 0.006, 0.044);

        const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.018), matGunMetal);
        rearSight.position.set(0.04, 0.064, 0);
        const frontBand = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12), matGunMetal);
        frontBand.rotation.z = Math.PI / 2;
        frontBand.position.set(0.24, 0.034, 0);
        const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.018), matGunMetal);
        frontSight.position.set(0.49, 0.062, 0);
        const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 8, 16), matGunMetal);
        triggerGuard.position.set(-0.21, -0.022, 0);

        // Dây đeo da thuộc rủ cong mềm mại dưới thân súng
        const slingCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.46, -0.055, 0),
          new THREE.Vector3(-0.26, -0.095, 0.018),
          new THREE.Vector3(0, -0.09, 0.022),
          new THREE.Vector3(0.22, -0.01, 0.015)
        ]);
        const sling = new THREE.Mesh(new THREE.TubeGeometry(slingCurve, 22, 0.0085, 6, false), matLeather);
        const slingLoop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.022), matLeather);
        slingLoop.position.set(-0.08, -0.092, 0.02);

        rifle.add(stock, barrel, receiver, boltStem, boltKnob, rearSight, frontBand, frontSight, triggerGuard, sling, slingLoop);
        group.add(rifle);
        break;
      }

      case 'compass': {
        // ĐỊA BÀN QUÂN SỰ & ỐNG NHÒM CHỈ HUY TRÊN BẢN ĐỒ ĐƯỜNG SỐ 4 (khớp ảnh mẫu: bản đồ Cao Bằng - Đông Khê - Lạng Sơn, địa bàn nắp đứng có kính ngắm, ống nhòm bọc da + dây đeo, bao da & vỏ đạn)
        const mapPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.84, 0.64),
          new THREE.MeshStandardMaterial({ map: getRoute4MapTexture(), roughness: 0.86 })
        );
        mapPlane.rotation.x = -Math.PI / 2;
        mapPlane.position.set(0, 0.008, 0.02);
        group.add(mapPlane);

        // 1. Địa bàn đồng mở nắp đứng có rãnh ngắm & thị kính bên phải
        const comp = new THREE.Group();
        comp.position.set(-0.22, 0.015, 0.06);
        comp.rotation.y = 0.45;
        const compBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.16), matBrass);
        const compRing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.074, 0.022, 24), matBrass);
        compRing.position.y = 0.018;
        const compCard = new THREE.Mesh(
          new THREE.CircleGeometry(0.062, 24),
          new THREE.MeshBasicMaterial({ map: getCompassDialTexture() })
        );
        compCard.rotation.x = -Math.PI / 2;
        compCard.position.y = 0.031;

        // Nắp đồng dựng đứng bên trái có khe ngắm dọc
        const lidGroup = new THREE.Group();
        lidGroup.position.set(-0.075, 0.024, 0);
        lidGroup.rotation.z = -0.18;
        const lidFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.055), matBrass);
        lidFrameL.position.set(0, 0.08, -0.042);
        const lidFrameR = lidFrameL.clone();
        lidFrameR.position.z = 0.042;
        const lidTop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.025, 0.14), matBrass);
        lidTop.position.set(0, 0.155, 0);
        const hairWire = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.14, 6), matMetal);
        hairWire.position.set(0, 0.08, 0);
        lidGroup.add(lidFrameL, lidFrameR, lidTop, hairWire);

        // Thị kính dựng đối diện
        const eyepiece = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.09, 0.045), matBrass);
        eyepiece.position.set(0.085, 0.055, 0);
        eyepiece.rotation.z = 0.15;
        comp.add(compBase, compRing, compCard, lidGroup, eyepiece);
        group.add(comp);

        // 2. Ống nhòm đôi sơn ô-liu bọc da đen & dây đeo da cong trên bản đồ
        const bino = new THREE.Group();
        bino.position.set(0.16, 0.065, 0.02);
        bino.rotation.y = -0.45;
        const matBlackWrap = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.88 });
        [-0.062, 0.062].forEach((oz) => {
          const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.044, 0.14, 20), matBlackWrap);
          shoulder.rotation.z = Math.PI / 2;
          shoulder.position.set(0.03, 0, oz);
          const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.11, 20), matOlive);
          frontBell.rotation.z = Math.PI / 2;
          frontBell.position.set(-0.09, -0.004, oz);
          const eyeCup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.05, 16), matOlive);
          eyeCup.rotation.z = Math.PI / 2;
          eyeCup.position.set(0.125, 0.005, oz);
          const lens = new THREE.Mesh(
            new THREE.CircleGeometry(0.032, 16),
            new THREE.MeshStandardMaterial({ color: 0x204d70, roughness: 0.1, metalness: 0.85 })
          );
          lens.rotation.y = -Math.PI / 2;
          lens.position.set(-0.146, -0.004, oz);
          bino.add(shoulder, frontBell, eyeCup, lens);
        });
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.14), matOlive);
        const focusWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 14), matGunMetal);
        focusWheel.rotation.z = Math.PI / 2;
        focusWheel.position.set(0.04, 0.025, 0);
        bino.add(bridge, focusWheel);
        group.add(bino);

        // Dây đeo da thuộc uốn vòng qua bản đồ phía trước
        const strapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.05, 0.07, 0.05),
          new THREE.Vector3(0.1, 0.02, 0.23),
          new THREE.Vector3(0.28, 0.015, 0.24),
          new THREE.Vector3(0.37, 0.025, 0.11),
          new THREE.Vector3(0.29, 0.07, -0.01)
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 22, 0.008, 6, false), matLeather));

        // 3. Bao da đựng ống nhòm phía sau trái & sổ tay + vỏ đạn phía sau phải
        const leatherCase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.085, 0.15), matLeather);
        leatherCase.position.set(-0.04, 0.048, -0.22);
        leatherCase.rotation.y = 0.08;
        const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.2), matPaper);
        notebook.position.set(0.34, 0.018, -0.15);
        notebook.rotation.y = -0.2;
        group.add(leatherCase, notebook);
        [
          [0.24, -0.25],
          [0.28, -0.27],
          [0.32, -0.24]
        ].forEach(([cx, cz], i) => {
          const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.055, 8), matBrass);
          casing.rotation.z = Math.PI / 2;
          casing.rotation.y = i * 0.7;
          casing.position.set(cx, 0.012, cz);
          group.add(casing);
        });
        break;
      }

      case 'medal': {
        // HUÂN CHƯƠNG QUÂN CÔNG & THƯ KHEN CHIẾN SĨ SÔNG LÔ (khớp ảnh mẫu: tấm nhung đỏ tía, Huân chương sao vàng đa tia dải lụa kẻ, Thư khen dấu sáp đỏ, bút máy & mũ cối sao vàng)
        const matVelvet = new THREE.MeshStandardMaterial({ color: 0x4f0f1a, roughness: 0.92 });
        const matRibbon = new THREE.MeshStandardMaterial({ map: getMedalRibbonTexture(), roughness: 0.72, side: THREE.DoubleSide });

        // 1. Tấm nhung đỏ tía trải chéo dưới hiện vật
        const velvetMat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.016, 0.44), matVelvet);
        velvetMat.position.set(-0.04, 0.008, 0.05);
        velvetMat.rotation.y = 0.28;
        group.add(velvetMat);

        // 2. Thư khen Chiến sĩ Sông Lô (giấy cũ đặt nghiêng bên phải giữa + dấu sáp đỏ nổi)
        const letterGroup = new THREE.Group();
        letterGroup.position.set(0.08, 0.022, 0.06);
        letterGroup.rotation.y = 0.35;
        const letterPaper = new THREE.Mesh(
          new THREE.PlaneGeometry(0.32, 0.42),
          new THREE.MeshStandardMaterial({ map: getThuKhenTexture(), roughness: 0.88 })
        );
        letterPaper.rotation.x = -Math.PI / 2;
        const waxSeal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.031, 0.012, 18),
          new THREE.MeshStandardMaterial({ color: 0xa61d17, roughness: 0.3, metalness: 0.1 })
        );
        waxSeal.position.set(0.08, 0.006, 0.14);
        letterGroup.add(letterPaper, waxSeal);
        group.add(letterGroup);

        // 3. Huân chương Quân công: dải lụa ngũ giác sọc đỏ vàng + sao vàng 5 cánh tia tỏa mặt trời
        const medalGroup = new THREE.Group();
        medalGroup.position.set(-0.22, 0.024, 0.1);
        medalGroup.rotation.y = 0.28;
        const ribbonGeo = new THREE.BoxGeometry(0.14, 0.012, 0.12);
        const ribbon = new THREE.Mesh(ribbonGeo, matRibbon);
        ribbon.position.set(-0.05, 0.006, -0.09);
        ribbon.rotation.y = 0.5;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0035, 8, 16), matBrass);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.008, -0.02);

        const sunburst = buildStarMesh(THREE, 0.082, 0.012, matBrass);
        sunburst.rotation.x = -Math.PI / 2;
        sunburst.rotation.z = 0.3;
        sunburst.position.set(0.02, 0.01, 0.055);
        const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.016, 24), matBrass);
        innerDisc.position.set(0.02, 0.014, 0.055);
        const centerStar = buildStarMesh(THREE, 0.032, 0.008, matBrass);
        centerStar.rotation.x = -Math.PI / 2;
        centerStar.position.set(0.02, 0.024, 0.055);
        medalGroup.add(ribbon, ring, sunburst, innerDisc, centerStar);
        group.add(medalGroup);

        // 4. Bút máy đen nắp vàng đặt phía bên phải Thư khen
        const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.2, 12), matGunMetal);
        penBody.rotation.z = Math.PI / 2;
        penBody.rotation.y = 0.15;
        penBody.position.set(0.32, 0.016, -0.04);
        const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.032, 10), matBrass);
        penNib.rotation.z = Math.PI / 2;
        penNib.rotation.y = 0.15;
        penNib.position.set(0.21, 0.016, -0.024);
        group.add(penBody, penNib);

        // 5. Mũ cối chiến sĩ sơn ô-liu có quân hiệu sao vàng & quai da ở góc sau phải
        const pith = new THREE.Group();
        pith.position.set(0.24, 0.01, -0.22);
        pith.rotation.y = -0.35;
        const pDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.145, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
          matOlive
        );
        pDome.position.y = 0.025;
        const pBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.205, 0.035, 24, 1, true), matOlive);
        pBrim.position.y = 0.02;
        const pBand = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.018, 0.022), matLeather);
        pBand.position.set(0, 0.036, 0.155);
        const badgeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), matRed);
        badgeBack.rotation.x = Math.PI / 2;
        badgeBack.position.set(0, 0.078, 0.14);
        const badgeStar = buildStarMesh(THREE, 0.018, 0.006, matBrass);
        badgeStar.position.set(0, 0.078, 0.146);
        pith.add(pDome, pBrim, pBand, badgeBack, badgeStar);
        group.add(pith);
        break;
      }

      case 'parachute': {
        // VẢI DÙ HAI MÀU & BALO LÍNH DÙ PHÁP + CUỘN DÂY DÙ + BI-ĐÔNG + BAO SÚNG DA + BIỂN GỖ (BẮC KẠN 1947)
        const getPlankTableTex = () => makeCanvasTex('bac_kan_table_wood_v2', 512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#6c492b';
          ctx.fillRect(0, 0, w, h);
          const planks = 6;
          for (let p = 0; p < planks; p++) {
            const y = (p / planks) * h;
            const ph = h / planks;
            ctx.fillStyle = p % 2 === 0 ? '#6e4b2c' : '#634226';
            ctx.fillRect(0, y, w, ph);
            ctx.fillStyle = 'rgba(28,15,7,0.58)';
            ctx.fillRect(0, y, w, 2.5);
            for (let s = 0; s < 24; s++) {
              ctx.fillStyle = s % 3 === 0 ? 'rgba(38,20,8,0.2)' : 'rgba(155,112,68,0.14)';
              ctx.fillRect(0, y + 4 + ((s * 9 + p * 7) % Math.max(8, Math.floor(ph - 8))), w, 1.8);
            }
          }
        });

        const getBacKanPlaqueTex = () => makeCanvasTex('bac_kan_wood_plaque_v2', 512, 160, (ctx, w, h) => {
          ctx.fillStyle = '#b48f5a';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 5) {
            ctx.fillStyle = y % 10 === 0 ? 'rgba(85,55,26,0.16)' : 'rgba(235,205,155,0.12)';
            ctx.fillRect(0, y, w, 2);
          }
          ctx.strokeStyle = 'rgba(65,42,20,0.45)';
          ctx.lineWidth = 4;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#241b13';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 34px "Times New Roman", Arial, sans-serif';
          ctx.fillText('CHIẾN LỢI PHẨM BẮC KẠN', w / 2, h * 0.36);
          ctx.font = 'bold 26px "Times New Roman", Arial, sans-serif';
          ctx.fillText('(CHỢ ĐỒN - CHỢ MỚI) - 1947', w / 2, h * 0.7);
        });

        const getPackCanvasTex = () => makeCanvasTex('french_para_pack_canvas_v2', 512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#6c6f52';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 650; i++) {
            const x = (i * 193) % w;
            const y = (i * 311) % h;
            ctx.fillStyle = i % 3 === 0 ? 'rgba(42,46,30,0.18)' : 'rgba(148,148,112,0.16)';
            ctx.fillRect(x, y, 4, 2);
          }
          // Vân dệt vải bạt dày chéo
          ctx.strokeStyle = 'rgba(35,38,24,0.12)';
          ctx.lineWidth = 1;
          for (let k = -h; k < w + h; k += 8) {
            ctx.beginPath();
            ctx.moveTo(k, 0);
            ctx.lineTo(k + h, h);
            ctx.stroke();
          }
        });

        const getParachuteSilkTex = () => makeCanvasTex('french_parachute_silk_v2', 512, 512, (ctx, w, h) => {
          // 2 múi màu: xanh ô-liu & trắng ngà xám nhăn kèm vết rách/bụi chiến trường
          ctx.fillStyle = '#d9d5c8';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#4e5d3c';
          ctx.fillRect(0, 0, w, h * 0.22);
          ctx.fillRect(0, h * 0.66, w, h * 0.34);
          // Vết đường may múi dù
          ctx.strokeStyle = 'rgba(65,68,48,0.45)';
          ctx.lineWidth = 3;
          [0.22, 0.44, 0.66].forEach((t) => {
            ctx.beginPath();
            ctx.moveTo(0, h * t);
            ctx.lineTo(w, h * t);
            ctx.stroke();
          });
          for (let x = 0; x < w; x += 42) {
            ctx.strokeStyle = 'rgba(72,72,56,0.22)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 12, h);
            ctx.stroke();
          }
          // Vệt nhăn sâu và lỗ rách vải sẫm tối
          for (let r = 0; r < 110; r++) {
            const px = (r * 137) % w;
            const py = (r * 251) % h;
            ctx.fillStyle = r % 4 === 0 ? 'rgba(42,38,28,0.26)' : 'rgba(252,248,236,0.28)';
            ctx.fillRect(px, py, 26, 2);
          }
          // Hai vết rách tối màu trên vải dù trắng
          ctx.fillStyle = '#333027';
          ctx.beginPath();
          ctx.ellipse(w * 0.56, h * 0.54, 24, 15, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a5738';
          ctx.beginPath();
          ctx.moveTo(w * 0.72, h * 0.30);
          ctx.lineTo(w * 0.80, h * 0.33);
          ctx.lineTo(w * 0.75, h * 0.39);
          ctx.closePath();
          ctx.fill();
        });

        const matTablePlank = new THREE.MeshStandardMaterial({ map: getPlankTableTex(), roughness: 0.86 });
        const matParaPack = new THREE.MeshStandardMaterial({ map: getPackCanvasTex(), roughness: 0.88 });
        const matParaSilk = new THREE.MeshStandardMaterial({ map: getParachuteSilkTex(), roughness: 0.82, side: THREE.DoubleSide });
        const matStrapLeather = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.68 });
        const matDarkHolster = new THREE.MeshStandardMaterial({ color: 0x382113, roughness: 0.58 });
        const matWoolFelt = new THREE.MeshStandardMaterial({ color: 0x5d5c46, roughness: 0.96 });
        const matAluminum = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, metalness: 0.78, roughness: 0.28 });
        const matRopeWhite = new THREE.MeshStandardMaterial({ color: 0xc6bca4, roughness: 0.92 });
        const matPlaqueFace = new THREE.MeshStandardMaterial({ map: getBacKanPlaqueTex(), roughness: 0.78 });

        // 1. Mặt bàn gỗ mộc & Biển gỗ trước mặt
        const tableSlab = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.044, 0.82), matTablePlank);
        tableSlab.position.set(0, 0.022, 0);
        group.add(tableSlab);

        const plaqueGroup = new THREE.Group();
        plaqueGroup.position.set(0.03, 0.102, 0.32);
        plaqueGroup.rotation.x = -0.18;
        const plaqueBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.125, 0.022), matWood);
        const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(0.445, 0.115), matPlaqueFace);
        plaqueFront.position.z = 0.012;
        plaqueGroup.add(plaqueBody, plaqueFront);
        group.add(plaqueGroup);

        // 2. Balo quân Pháp (lính dù) đứng giữa hơi lệch phải
        const packGroup = new THREE.Group();
        packGroup.position.set(0.05, 0.044, -0.02);

        const packGeo = new THREE.BoxGeometry(0.40, 0.54, 0.24, 10, 12, 8);
        const pkPos = packGeo.attributes.position;
        for (let i = 0; i < pkPos.count; i++) {
          let vx = pkPos.getX(i), vy = pkPos.getY(i), vz = pkPos.getZ(i);
          const topTap = Math.max(0, (vy + 0.04) / 0.31);
          const arch = 1 - topTap * topTap * 0.22;
          const bulge = 1 + Math.sin(((vy + 0.27) / 0.54) * Math.PI) * 0.08;
          vx *= arch * bulge;
          vz *= arch * (1 + Math.sin(((vy + 0.27) / 0.54) * Math.PI) * 0.12);
          pkPos.setXYZ(i, vx, vy, vz);
        }
        packGeo.computeVertexNormals();
        const mainBody = new THREE.Mesh(packGeo, matParaPack);
        mainBody.position.y = 0.27;
        packGroup.add(mainBody);

        // Nắp balo uốn cong trên đỉnh & bảng tên may viền
        const topFlapGeo = new THREE.CylinderGeometry(0.155, 0.185, 0.36, 18, 1, false, -Math.PI * 0.4, Math.PI * 0.9);
        const topFlap = new THREE.Mesh(topFlapGeo, matParaPack);
        topFlap.rotation.z = Math.PI / 2;
        topFlap.scale.set(1.0, 1.0, 1.08);
        topFlap.position.set(0, 0.45, 0.01);
        const idTag = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.044, 0.012), matParaPack);
        idTag.position.set(0, 0.51, 0.126);
        idTag.rotation.x = -0.35;
        packGroup.add(topFlap, idTag);

        // Hai túi hộp mặt trước & hai túi hông phình
        [-0.095, 0.095].forEach((px) => {
          const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.21, 0.085), matParaPack);
          pocket.position.set(px, 0.125, 0.148);
          const pFlap = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.075, 0.095), matParaPack);
          pFlap.position.set(px, 0.215, 0.152);
          pFlap.rotation.x = 0.14;
          const pStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.012), matStrapLeather);
          pStrap.position.set(px, 0.14, 0.198);
          const pBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.018), matBrass);
          pBuckle.position.set(px, 0.105, 0.201);
          packGroup.add(pocket, pFlap, pStrap, pBuckle);

          // Dây da nắp trên + khóa đồng
          const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.21, 0.012), matStrapLeather);
          topStrap.position.set(px, 0.365, 0.145);
          topStrap.rotation.x = -0.08;
          const topBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.018), matBrass);
          topBuckle.position.set(px, 0.33, 0.153);
          packGroup.add(topStrap, topBuckle);
        });

        [-0.22, 0.22].forEach((sx) => {
          const sidePocket = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.15), matParaPack);
          sidePocket.position.set(sx, 0.15, 0);
          sidePocket.rotation.z = sx < 0 ? 0.08 : -0.08;
          packGroup.add(sidePocket);
        });

        // Hai dây rút cổ balo rủ xuống giữa & hai quai đeo vai mặt sau
        [-0.016, 0.016].forEach((dx) => {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.32, 6), matRopeWhite);
          cord.position.set(dx, 0.24, 0.142);
          cord.rotation.z = dx * 2.5;
          packGroup.add(cord);
        });
        [-0.095, 0.095].forEach((bx) => {
          const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.44, 0.022), matParaPack);
          shoulderStrap.position.set(bx, 0.26, -0.125);
          packGroup.add(shoulderStrap);
        });
        group.add(packGroup);

        // 3. Tấm vải dù trắng - xanh ô-liu rủ từ vai trái balo xuống góc bàn + cuộn dây dù & đai bạt
        const silkGeo = new THREE.PlaneGeometry(0.46, 0.72, 24, 24);
        const sPos = silkGeo.attributes.position;
        for (let i = 0; i < sPos.count; i++) {
          const u = (sPos.getX(i) + 0.23) / 0.46; // Ngang 0..1
          const v = (0.36 - sPos.getY(i)) / 0.72; // Dọc 0 (đỉnh) -> 1 (góc bàn)
          const wx = 0.04 - v * 0.45 + (u - 0.5) * (0.14 + v * 0.18);
          const wy = 0.62 - Math.pow(v, 0.85) * 0.54 + Math.sin(u * 14 + v * 7) * 0.022;
          const wz = -0.02 + v * 0.17 + (u - 0.5) * 0.18 + Math.cos(u * 11) * 0.018;
          sPos.setXYZ(i, wx, wy, wz);
        }
        silkGeo.computeVertexNormals();
        const silkMesh = new THREE.Mesh(silkGeo, matParaSilk);
        group.add(silkMesh);

        // Cuộn dây dù bện ở góc trái trước
        for (let c = 0; c < 6; c++) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.095 + (c % 3) * 0.015, 0.006, 6, 22), matRopeWhite);
          coil.rotation.x = Math.PI / 2 + (c % 2 === 0 ? 0.06 : -0.05);
          coil.position.set(-0.34 + (c % 3) * 0.012, 0.052 + c * 0.006, 0.19 + (c % 2) * 0.01);
          group.add(coil);
        }
        // Dây dẫn từ mép dù xuống cuộn dây
        [-0.36, -0.32, -0.28, -0.24].forEach((lx, idx) => {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.25, 6), matRopeWhite);
          cord.position.set(lx, 0.16, 0.16 + idx * 0.012);
          cord.rotation.z = -0.28;
          cord.rotation.x = 0.26;
          group.add(cord);
        });
        // Đai vải bạt cuộn bên cạnh
        const beltLoop = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 18), matParaPack);
        beltLoop.rotation.x = Math.PI / 2;
        beltLoop.scale.set(1.3, 0.85, 0.6);
        beltLoop.position.set(-0.20, 0.054, 0.23);
        group.add(beltLoop);

        // 4. Bi-đông nhôm bọc nỉ (bên phải)
        const canteenGrp = new THREE.Group();
        canteenGrp.position.set(0.38, 0.044, 0.02);
        const canteenAlum = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 16), matAluminum);
        canteenAlum.scale.set(1.0, 1.24, 0.72);
        canteenAlum.position.y = 0.095;
        const feltSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.081, 0.076, 0.105, 20), matWoolFelt);
        feltSleeve.scale.set(1.0, 1.0, 0.74);
        feltSleeve.position.y = 0.056;
        const snapStud = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), matAluminum);
        snapStud.position.set(0, 0.065, 0.06);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.028, 12), matAluminum);
        neck.position.y = 0.195;
        const screwCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12), matAluminum);
        screwCap.position.y = 0.214;
        canteenGrp.add(canteenAlum, feltSleeve, snapStud, neck, screwCap);
        group.add(canteenGrp);

        // 5. Bao da súng ngắn quân Pháp nằm góc phải trước
        const holsterGrp = new THREE.Group();
        holsterGrp.position.set(0.38, 0.062, 0.22);
        holsterGrp.rotation.y = -0.45;
        const hBody = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.036, 0.095), matDarkHolster);
        const hTip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.018, 0.08, 12), matDarkHolster);
        hTip.rotation.z = Math.PI / 2;
        hTip.scale.set(0.55, 1, 1);
        hTip.position.set(0.11, -0.002, 0);
        const hFlap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.096), matDarkHolster);
        hFlap.position.set(-0.03, 0.022, 0);
        const magPouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.034), matDarkHolster);
        magPouch.position.set(0.02, 0.006, 0.056);
        const hStrap = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.105), matStrapLeather);
        hStrap.position.set(-0.02, 0.022, 0.005);
        holsterGrp.add(hBody, hTip, hFlap, magPouch, hStrap);
        group.add(holsterGrp);
        break;
      }

      case 'supply': {
        // GÙI GẠO TIẾP TẾ, BÀN CHÔNG NGỤY TRANG LÁ KHÔ, ĐÁ RÊU, TÚI THỔ CẨM, BẦU NƯỚC, GẬY TRE & DÉP CAO SU
        const getFloorEarthTex = () => makeCanvasTex('supply_forest_floor_v2', 256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#3b2c1d';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 180; i++) {
            const x = (i * 151) % w;
            const y = (i * 239) % h;
            ctx.fillStyle = i % 3 === 0 ? '#6e4c2a' : i % 3 === 1 ? '#4e5d30' : '#261b12';
            ctx.beginPath();
            ctx.ellipse(x, y, 8, 3.5, (i * 0.7) % Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        const getMossRockTex = () => makeCanvasTex('supply_moss_rock_v2', 256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#474942';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 90; i++) {
            const rx = (i * 97) % w;
            const ry = (i * 163) % h;
            const rr = 14 + (i % 24);
            const mg = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
            mg.addColorStop(0, i % 4 === 0 ? 'rgba(60,64,56,0.6)' : 'rgba(92,118,46,0.72)');
            mg.addColorStop(1, 'rgba(72,92,38,0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(rx, ry, rr, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        const getGuiWovenTex = () => makeCanvasTex('supply_gui_woven_v2', 512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#735332';
          ctx.fillRect(0, 0, w, h);
          const step = 24;
          for (let y = 0; y < h; y += step) {
            ctx.fillStyle = '#9c784c';
            ctx.fillRect(0, y + 3, w, step - 10);
            ctx.fillStyle = 'rgba(42,26,12,0.5)';
            ctx.fillRect(0, y, w, 3);
          }
          for (let x = 0; x < w; x += step) {
            for (let y = 0; y < h; y += step * 2) {
              ctx.fillStyle = '#b48d59';
              ctx.fillRect(x + 4, y, step - 10, step);
              ctx.fillStyle = 'rgba(35,20,9,0.35)';
              ctx.fillRect(x + 2, y, 2, step);
            }
          }
        });

        const getRiceBurlapTex = () => makeCanvasTex('supply_gao_tiep_te_v4', 1024, 160, (ctx, w, h) => {
          ctx.fillStyle = '#bfa074';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 650; i++) {
            const x = (i * 173) % w;
            const y = (i * 197) % h;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(90,68,38,0.14)' : 'rgba(235,212,175,0.16)';
            ctx.fillRect(x, y, 8, 2);
          }
          ctx.fillStyle = '#2c2219';
          ctx.font = 'bold 60px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Gạo tiếp tế', w * 0.5, h * 0.52);
        });

        const getMudBoardTex = () => makeCanvasTex('supply_mud_board_v2', 256, 512, (ctx, w, h) => {
          ctx.fillStyle = '#2d2219';
          ctx.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 6) {
            ctx.fillStyle = x % 12 === 0 ? 'rgba(18,12,8,0.35)' : 'rgba(78,58,40,0.22)';
            ctx.fillRect(x, 0, 2.5, h);
          }
          for (let m = 0; m < 28; m++) {
            const mx = (m * 73) % w;
            const my = (m * 149) % h;
            ctx.fillStyle = 'rgba(72,49,29,0.52)';
            ctx.beginPath();
            ctx.arc(mx, my, 12 + (m % 16), 0, Math.PI * 2);
            ctx.fill();
          }
        });

        const getBrocadeTex = () => makeCanvasTex('supply_brocade_bag_v2', 256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#23242a';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const cols = 6;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const cx = (c + 0.5) * (w / cols);
              const cy = (r + 0.5) * (h / rows);
              ctx.strokeStyle = r % 2 === 0 ? '#b6392a' : '#d5c9af';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(cx, cy - 12);
              ctx.lineTo(cx + 14, cy);
              ctx.lineTo(cx, cy + 12);
              ctx.lineTo(cx - 14, cy);
              ctx.closePath();
              ctx.stroke();
            }
          }
        });

        const matFloor = new THREE.MeshStandardMaterial({ map: getFloorEarthTex(), roughness: 0.96 });
        const matRockMoss = new THREE.MeshStandardMaterial({ map: getMossRockTex(), roughness: 0.92 });
        const matGui = new THREE.MeshStandardMaterial({ map: getGuiWovenTex(), roughness: 0.88, side: THREE.DoubleSide });
        const matBurlap = new THREE.MeshStandardMaterial({ map: getRiceBurlapTex(), roughness: 0.92 });
        const matBurlapPlain = new THREE.MeshStandardMaterial({ color: 0xbba074, roughness: 0.94 });
        const matMudBoard = new THREE.MeshStandardMaterial({ map: getMudBoardTex(), roughness: 0.9 });
        const matSpikeWood = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.85 });
        const matDryLeaf = new THREE.MeshStandardMaterial({ color: 0x76512c, roughness: 0.88, side: THREE.DoubleSide });
        const matBrocade = new THREE.MeshStandardMaterial({ map: getBrocadeTex(), roughness: 0.88, side: THREE.DoubleSide });
        const matGourd = new THREE.MeshStandardMaterial({ color: 0x87542c, roughness: 0.56 });
        const matRubberTire = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.94, metalness: 0.02 });
        const matHempCord = new THREE.MeshStandardMaterial({ color: 0xa4895f, roughness: 0.94 });

        // 1. Nền đất lá khô & Tảng đá lớn phủ rêu làm điểm tựa phía sau
        const soilPad = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.036, 24), matFloor);
        soilPad.scale.set(1.06, 1, 0.78);
        soilPad.position.set(0.02, 0.018, 0.02);
        group.add(soilPad);

        const addBoulder = (bx, by, bz, sx, sy, sz) => {
          const rockGeo = new THREE.DodecahedronGeometry(0.24, 1);
          const rkPos = rockGeo.attributes.position;
          for (let i = 0; i < rkPos.count; i++) {
            const k = 1 + Math.sin(rkPos.getX(i) * 9 + rkPos.getZ(i) * 7) * 0.14;
            rkPos.setXYZ(i, rkPos.getX(i) * k, rkPos.getY(i) * k, rkPos.getZ(i) * k);
          }
          rockGeo.computeVertexNormals();
          const rock = new THREE.Mesh(rockGeo, matRockMoss);
          rock.position.set(bx, by, bz);
          rock.scale.set(sx, sy, sz);
          group.add(rock);
        };
        addBoulder(0.08, 0.28, -0.26, 1.5, 1.35, 0.76);
        addBoulder(-0.22, 0.18, -0.24, 1.1, 0.95, 0.72);
        addBoulder(0.32, 0.22, -0.24, 1.0, 1.12, 0.72);

        // 2. Gùi đan nan tre + dây thừng buộc chéo + Bao "Gạo tiếp tế" (trái)
        const guiGroup = new THREE.Group();
        guiGroup.position.set(-0.29, 0.036, 0.08);
        guiGroup.rotation.set(0.06, 0.18, -0.09);

        const guiPts = [
          new THREE.Vector2(0.13, 0),
          new THREE.Vector2(0.155, 0.14),
          new THREE.Vector2(0.195, 0.30),
          new THREE.Vector2(0.215, 0.43)
        ];
        const basketMesh = new THREE.Mesh(new THREE.LatheGeometry(guiPts, 24), matGui);
        basketMesh.scale.set(1.0, 1.0, 0.86);
        const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 8, 24), matBamboo);
        rimTorus.rotation.x = Math.PI / 2;
        rimTorus.scale.set(1.0, 0.86, 1.0);
        rimTorus.position.y = 0.432;
        guiGroup.add(basketMesh, rimTorus);

        // Bao tải bố tròn căng "Gạo tiếp tế" nhô lên miệng gùi
        const riceBody = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.16, 20), matBurlap);
        riceBody.scale.set(1.0, 1.0, 0.86);
        riceBody.rotation.y = Math.PI;
        riceBody.position.y = 0.49;
        const riceTop = new THREE.Mesh(new THREE.SphereGeometry(0.193, 20, 12), matBurlapPlain);
        riceTop.scale.set(1.0, 0.48, 0.86);
        riceTop.position.y = 0.555;
        const sackNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.065, 14), matBurlapPlain);
        sackNeck.position.y = 0.64;
        const chokeCord = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.008, 6, 14), matHempCord);
        chokeCord.rotation.x = Math.PI / 2;
        chokeCord.position.y = 0.62;
        guiGroup.add(riceBody, riceTop, sackNeck, chokeCord);

        // Dây thừng buộc chéo quanh thân gùi & quai đeo sau
        [0.14, 0.29].forEach((ry) => {
          const rLoop = new THREE.Mesh(new THREE.TorusGeometry(ry < 0.2 ? 0.162 : 0.196, 0.0085, 6, 22), matHempCord);
          rLoop.rotation.x = Math.PI / 2 + (ry < 0.2 ? 0.16 : -0.14);
          rLoop.scale.set(1.0, 0.88, 1.0);
          rLoop.position.y = ry;
          guiGroup.add(rLoop);
        });
        [-0.025, 0.025].forEach((bx) => {
          const bow = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 14), matHempCord);
          bow.position.set(bx, 0.23, 0.175);
          bow.rotation.y = bx * 6;
          guiGroup.add(bow);
        });
        group.add(guiGroup);

        // 3. Bàn chông tre gỗ ngâm bùn nghiêng tựa mặt trước tảng đá + lá khô ngụy trang (giữa)
        const spikeGroup = new THREE.Group();
        spikeGroup.position.set(0.06, 0.036, 0.14);
        spikeGroup.rotation.set(-0.33, 0.06, -0.04);

        const boardPlank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.04), matMudBoard);
        boardPlank.position.y = 0.31;
        spikeGroup.add(boardPlank);

        for (let row = 0; row < 6; row++) {
          for (let col = 0; col < 4; col++) {
            const sx = -0.092 + col * 0.061;
            const sy = 0.08 + row * 0.092;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.115, 7), matSpikeWood);
            spike.rotation.x = Math.PI / 2 + (((row + col) % 3) - 1) * 0.06;
            spike.position.set(sx, sy, 0.065);
            spikeGroup.add(spike);
          }
        }
        // Cụm lá khô ngụy trang kẹt giữa các hàng chông
        for (let lf = 0; lf < 10; lf++) {
          const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.026), matDryLeaf);
          leaf.position.set(-0.07 + (lf % 4) * 0.046, 0.24 + Math.floor(lf / 4) * 0.08, 0.038);
          leaf.rotation.set(-0.3 + (lf % 3) * 0.2, (lf * 1.1) % Math.PI, (lf * 0.8) % 1.2);
          spikeGroup.add(leaf);
        }
        group.add(spikeGroup);

        // 4. Gậy tre dân công + Chạc cành cây + Túi thổ cẩm + Bình bầu nước (bên phải)
        const staffPost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.96, 10), matBamboo);
        staffPost.position.set(0.39, 0.50, 0.01);
        staffPost.rotation.z = 0.03;
        staffPost.rotation.x = -0.08;
        group.add(staffPost);
        [0.24, 0.48, 0.72].forEach((ny) => {
          const sNode = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 6, 12), matDarkWood);
          sNode.rotation.x = Math.PI / 2;
          sNode.position.set(0.39 - (ny - 0.5) * 0.03, ny, 0.01 - (ny - 0.5) * 0.08);
          group.add(sNode);
        });

        const branchProp = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.022, 0.98, 8), matDarkWood);
        branchProp.position.set(0.42, 0.49, -0.04);
        branchProp.rotation.z = -0.06;
        const forkArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.013, 0.22, 7), matDarkWood);
        forkArm.position.set(0.45, 0.92, -0.01);
        forkArm.rotation.z = -0.52;
        group.add(branchProp, forkArm);

        // Túi thổ cẩm treo ngang hông & quai đeo từ ngọn cành
        const bagPouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.038), matBrocade);
        bagPouch.position.set(0.36, 0.52, 0.03);
        bagPouch.rotation.y = -0.22;
        group.add(bagPouch);
        for (let fr = 0; fr < 7; fr++) {
          const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.045, 5), matDryLeaf);
          fringe.position.set(0.29 + fr * 0.022, 0.41, 0.04);
          group.add(fringe);
        }
        const bagStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), matBrocade);
        bagStrap.position.set(0.38, 0.77, 0);
        bagStrap.rotation.z = -0.08;
        group.add(bagStrap);

        // Quả bầu nước khô treo
        const gourdGrp = new THREE.Group();
        gourdGrp.position.set(0.48, 0.53, 0.05);
        const gourdLower = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), matGourd);
        const gourdUpper = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 10), matGourd);
        gourdUpper.position.y = 0.082;
        const gourdStopper = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.022, 8), matWood);
        gourdStopper.position.y = 0.125;
        const gourdCord = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.32, 6), matHempCord);
        gourdCord.position.set(-0.02, 0.23, -0.02);
        gourdCord.rotation.z = 0.14;
        gourdGrp.add(gourdLower, gourdUpper, gourdStopper, gourdCord);
        group.add(gourdGrp);

        // 5. Đôi dép cao su dân quân (1 chiếc tựa, 1 chiếc nằm góc phải)
        const addRubberSandal = (sx, sy, sz, rx, ry, rz) => {
          const sGrp = new THREE.Group();
          sGrp.position.set(sx, sy, sz);
          sGrp.rotation.set(rx, ry, rz);
          const soleMid = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.016, 0.13), matRubberTire);
          const soleToe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 12), matRubberTire);
          soleToe.position.z = 0.065;
          const soleHeel = soleToe.clone();
          soleHeel.position.z = -0.065;
          const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.011, 0.095), matRubberTire);
          strapL.position.set(-0.016, 0.021, 0.01);
          strapL.rotation.x = 0.35;
          strapL.rotation.y = 0.45;
          const strapR = strapL.clone();
          strapR.position.set(0.016, 0.021, 0.01);
          strapR.rotation.y = -0.45;
          sGrp.add(soleMid, soleToe, soleHeel, strapL, strapR);
          group.add(sGrp);
        };
        addRubberSandal(0.29, 0.115, 0.21, 1.05, 0.22, -0.16);
        addRubberSandal(0.43, 0.044, 0.26, 0.03, 0.58, 0.0);
        break;
      }

      case 'mu_nan': {
        // MŨ NAN NGỤY TRANG CHIẾN DỊCH VIỆT BẮC 1947 (tái hiện chi tiết sát ảnh tư liệu)
        const matOakLeaf = new THREE.MeshStandardMaterial({ color: 0x9b794f, roughness: 0.88, side: THREE.DoubleSide });
        const matBambooLeaf = new THREE.MeshStandardMaterial({ color: 0x9ca06a, roughness: 0.82, side: THREE.DoubleSide });
        const matNetRope = new THREE.MeshStandardMaterial({ color: 0x6f6848, roughness: 0.92 });
        const matBronze = new THREE.MeshStandardMaterial({ color: 0x7a563b, roughness: 0.42, metalness: 0.72 });
        const matStrap = new THREE.MeshStandardMaterial({ color: 0x565a3d, roughness: 0.85 });
        const matBrimSlats = [
          new THREE.MeshStandardMaterial({ color: 0x9e7d4b, roughness: 0.82 }),
          new THREE.MeshStandardMaterial({ color: 0x87673b, roughness: 0.85 }),
          new THREE.MeshStandardMaterial({ color: 0xae8b54, roughness: 0.8 })
        ];

        // 1. Giá gỗ trưng bày chữ T & bảng tên bảo tàng mặt trước
        const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.068, 0.27), matWood);
        standBase.position.set(0, 0.034, 0);
        const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.4, 16), matWood);
        standPost.position.set(0, 0.26, 0);
        const labelPlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.33, 0.06, 0.01),
          new THREE.MeshStandardMaterial({ map: getMuNanStandLabelTexture(), roughness: 0.55 })
        );
        labelPlate.position.set(0, 0.035, 0.138);
        group.add(standBase, standPost, labelPlate);

        // 2. Vành mũ nan tre đan mắt cáo hở (24 nan xòe + 3 đai tròn + cạp vành bện)
        const slatCount = 24;
        for (let i = 0; i < slatCount; i++) {
          const ang = (i / slatCount) * Math.PI * 2;
          const slatHolder = new THREE.Group();
          slatHolder.rotation.y = ang;
          const slat = new THREE.Mesh(
            new THREE.BoxGeometry(0.025, 0.19, 0.007),
            matBrimSlats[i % matBrimSlats.length]
          );
          slat.position.set(0, 0.365, 0.312);
          slat.rotation.x = -0.58;
          slatHolder.add(slat);
          group.add(slatHolder);
        }

        // 3 đai nan ngang đan xen quanh vành
        [
          { rTop: 0.264, rBot: 0.28, y: 0.425, h: 0.02 },
          { rTop: 0.296, rBot: 0.314, y: 0.37, h: 0.022 },
          { rTop: 0.332, rBot: 0.348, y: 0.32, h: 0.02 }
        ].forEach((band, bi) => {
          const hoop = new THREE.Mesh(
            new THREE.CylinderGeometry(band.rTop, band.rBot, band.h, 32, 1, true),
            new THREE.MeshStandardMaterial({ color: bi % 2 === 0 ? 0x997745 : 0x7e6036, roughness: 0.84, side: THREE.DoubleSide })
          );
          hoop.position.y = band.y;
          group.add(hoop);
        });

        // Cạp tre dày bo tròn quanh mép vành dưới
        const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.015, 10, 36), matBamboo);
        outerRim.rotation.x = Math.PI / 2;
        outerRim.position.y = 0.29;
        group.add(outerRim);

        // 3. Chóp mũ bọc vải bạt ô-liu có nếp vải tự nhiên + lót trong tối
        const matCanvasOlive = new THREE.MeshStandardMaterial({
          map: getKhakiCanvasTexture(),
          roughness: 0.86,
          metalness: 0.04
        });
        const domeGeo = new THREE.SphereGeometry(0.268, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.435);
        const dPos = domeGeo.attributes.position;
        for (let i = 0; i < dPos.count; i++) {
          const vx = dPos.getX(i), vy = dPos.getY(i), vz = dPos.getZ(i);
          const wrinkle = 1 + Math.sin(vx * 24 + vz * 18) * 0.012;
          dPos.setXYZ(i, vx * wrinkle, vy, vz * wrinkle);
        }
        domeGeo.computeVertexNormals();
        const dome = new THREE.Mesh(domeGeo, matCanvasOlive);
        dome.position.y = 0.39;
        const innerLiner = new THREE.Mesh(
          new THREE.SphereGeometry(0.258, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.43),
          new THREE.MeshStandardMaterial({ color: 0x3b3828, roughness: 0.95, side: THREE.BackSide })
        );
        innerLiner.position.y = 0.39;
        group.add(dome, innerLiner);

        // 4. Lưới dây đay ngụy trang hình quả trám ôm sát từ đỉnh xuống mép vành
        const getNetPoint = (t, theta) => {
          let r, y;
          if (t <= 0.62) {
            const phi = (t / 0.62) * (Math.PI * 0.435);
            r = 0.273 * Math.sin(phi) + 0.004;
            y = 0.39 + 0.273 * Math.cos(phi);
          } else {
            const u = (t - 0.62) / 0.38;
            r = 0.268 + u * 0.104;
            y = 0.442 - u * 0.152;
          }
          return new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
        };

        const strandCount = 14;
        for (let i = 0; i < strandCount; i++) {
          const baseAng = (i / strandCount) * Math.PI * 2;
          [1, -1].forEach((dir) => {
            const pts = [];
            for (let s = 0; s <= 12; s++) {
              const t = 0.06 + (s / 12) * 0.94;
              pts.push(getNetPoint(t, baseAng + dir * t * 2.05));
            }
            const curve = new THREE.CatmullRomCurve3(pts);
            const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0042, 5, false), matNetRope);
            group.add(cord);
          });
        }

        // 5. Quân hiệu đồng trước trán (Vòng tròn nguyệt quế + Ngôi sao 5 cánh đúc nổi)
        const emblemGroup = new THREE.Group();
        emblemGroup.position.set(0, 0.462, 0.268);
        emblemGroup.rotation.x = -0.22;
        const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0075, 10, 24), matBronze);
        const emblemStar = buildStarMesh(THREE, 0.041, 0.012, matBronze);
        const emblemScroll = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.01), matBronze);
        emblemScroll.position.y = -0.044;
        emblemGroup.add(emblemRing, emblemStar, emblemScroll);
        group.add(emblemGroup);

        // 6. Lá rừng & lá tre khô gài dưới lưới ngụy trang (đúng vị trí ảnh mẫu)
        const oakFrontLeft = buildOakLeafMesh(THREE, matOakLeaf);
        oakFrontLeft.scale.set(1.25, 1.25, 1.25);
        oakFrontLeft.position.set(-0.22, 0.34, 0.22);
        oakFrontLeft.rotation.set(0.32, -0.72, -0.25);

        const oakTopRight = buildOakLeafMesh(THREE, matOakLeaf);
        oakTopRight.scale.set(1.1, 1.1, 1.1);
        oakTopRight.position.set(0.16, 0.54, 0.17);
        oakTopRight.rotation.set(-0.55, 0.45, 0.85);

        const oakSideLeft = buildOakLeafMesh(THREE, new THREE.MeshStandardMaterial({ color: 0x734b30, roughness: 0.9, side: THREE.DoubleSide }));
        oakSideLeft.scale.set(1.1, 1.1, 1.1);
        oakSideLeft.position.set(-0.27, 0.47, 0.05);
        oakSideLeft.rotation.set(0.1, -1.4, -0.35);

        const bamboo1 = buildBambooLeafMesh(THREE, matBambooLeaf);
        bamboo1.scale.set(1.15, 1.15, 1.15);
        bamboo1.position.set(0.21, 0.43, 0.19);
        bamboo1.rotation.set(0.15, 0.65, -0.12);

        const bamboo2 = buildBambooLeafMesh(THREE, matBambooLeaf);
        bamboo2.scale.set(1.05, 1.05, 1.05);
        bamboo2.position.set(0.22, 0.43, 0.16);
        bamboo2.rotation.set(0.22, 0.92, -0.42);

        group.add(oakFrontLeft, oakTopRight, oakSideLeft, bamboo1, bamboo2);

        // 7. Quai mũ vải dù rủ xuống 2 bên và thắt nút phía dưới
        const strapCurveL = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.24, 0.31, 0.01),
          new THREE.Vector3(-0.18, 0.2, 0.02),
          new THREE.Vector3(-0.07, 0.11, 0.03),
          new THREE.Vector3(0.08, 0.12, 0.045)
        ]);
        const strapCurveR = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.24, 0.31, 0.01),
          new THREE.Vector3(0.18, 0.21, 0.02),
          new THREE.Vector3(0.11, 0.14, 0.04),
          new THREE.Vector3(0.08, 0.12, 0.045)
        ]);
        const strapTail = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.08, 0.12, 0.045),
          new THREE.Vector3(0.12, 0.075, 0.055),
          new THREE.Vector3(0.15, 0.055, 0.06)
        ]);
        group.add(
          new THREE.Mesh(new THREE.TubeGeometry(strapCurveL, 18, 0.0085, 6, false), matStrap),
          new THREE.Mesh(new THREE.TubeGeometry(strapCurveR, 18, 0.0085, 6, false), matStrap),
          new THREE.Mesh(new THREE.TubeGeometry(strapTail, 8, 0.007, 6, false), matStrap)
        );
        const knot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.017, 0), matStrap);
        knot.position.set(0.08, 0.12, 0.045);
        group.add(knot);
        break;
      }

      case 'helmet': {
        // Mũ sắt Pháp M26 Adrian (vành mũ rộng + sống mũ trên đỉnh) + Điện đài SCR-300
        const helmDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
          matOlive
        );
        helmDome.position.set(-0.22, 0.08, 0.06);
        const helmBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.02, 24), matOlive);
        helmBrim.position.set(-0.22, 0.08, 0.06);
        const crest = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 18, Math.PI), matOlive);
        crest.rotation.y = Math.PI / 2;
        crest.position.set(-0.22, 0.15, 0.06);
        group.add(helmDome, helmBrim, crest);

        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.2), matOlive);
        pack.position.set(0.2, 0.2, -0.04);
        const topPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.16), matGunMetal);
        topPanel.position.set(0.2, 0.4, -0.04);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.52, 8), matBrass);
        ant.position.set(0.28, 0.66, -0.08);
        const handset = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.065), matGunMetal);
        handset.position.set(0.02, 0.24, 0.07);
        handset.rotation.z = 0.25;
        group.add(pack, topPanel, ant, handset);
        break;
      }

      case 'drum': {
        // Cụm hiện vật đặt trực tiếp nền đất: Giá ba chân tre, Trống gỗ mít da trâu + 2 dùi, Cờ Quyết Thắng, Hàng rào cọc tre, Nón lá, Súng & 2 ngọn giáo
        const getBarrelWoodTex = () => makeCanvasTex('drum_jackfruit_wood_v2', 512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#5c361d';
          ctx.fillRect(0, 0, w, h);
          const planks = 14;
          for (let i = 0; i < planks; i++) {
            const x = (i / planks) * w;
            const pw = w / planks;
            ctx.fillStyle = i % 2 === 0 ? '#5a341c' : '#653b21';
            ctx.fillRect(x, 0, pw, h);
            ctx.fillStyle = 'rgba(26,13,6,0.55)';
            ctx.fillRect(x, 0, 2, h);
            for (let g = 0; g < 18; g++) {
              ctx.fillStyle = g % 3 === 0 ? 'rgba(32,16,7,0.22)' : 'rgba(130,85,48,0.12)';
              const gx = x + 3 + ((g * 7 + i * 13) % Math.max(4, Math.floor(pw - 6)));
              ctx.fillRect(gx, 0, 1.5, h);
            }
          }
          // Độ sẫm phong hóa hai đầu tang trống
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, 'rgba(24,12,5,0.45)');
          grad.addColorStop(0.22, 'rgba(24,12,5,0)');
          grad.addColorStop(0.78, 'rgba(24,12,5,0)');
          grad.addColorStop(1, 'rgba(24,12,5,0.45)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        });

        const getCowhideTex = () => makeCanvasTex('drum_cowhide_head_v2', 512, 512, (ctx, w, h) => {
          const cx = w / 2;
          const cy = h / 2;
          const rg = ctx.createRadialGradient(cx, cy, 30, cx, cy, 256);
          rg.addColorStop(0, '#c89f69');
          rg.addColorStop(0.55, '#be935d');
          rg.addColorStop(0.86, '#9c7344');
          rg.addColorStop(1, '#6f4b28');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, w, h);
          // Vết đánh trống sờn giữa tâm và loang da tự nhiên
          for (let i = 0; i < 42; i++) {
            const ang = (i * 2.39996);
            const dist = 35 + ((i * 37) % 190);
            const rx = cx + Math.cos(ang) * dist;
            const ry = cy + Math.sin(ang) * dist;
            const rad = 18 + (i % 28);
            const blotch = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
            blotch.addColorStop(0, i % 3 === 0 ? 'rgba(88,58,32,0.22)' : 'rgba(225,190,138,0.16)');
            blotch.addColorStop(1, 'rgba(150,105,60,0)');
            ctx.fillStyle = blotch;
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          // Chấm lỗ chân lông da trâu mịn
          for (let p = 0; p < 550; p++) {
            const px = (p * 173 + 29) % w;
            const py = (p * 317 + 71) % h;
            ctx.fillStyle = p % 4 === 0 ? 'rgba(55,34,16,0.25)' : 'rgba(235,208,162,0.18)';
            ctx.fillRect(px, py, 2, 2);
          }
        });

        const getQuyetThangTex = () => makeCanvasTex('flag_quyet_thang_1947_v2', 512, 512, (ctx, w, h) => {
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, '#c2241b');
          bg.addColorStop(0.5, '#b21c14');
          bg.addColorStop(1, '#8c150f');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          // Thớ vải thô & vệt nếp gấp chiến khu
          for (let y = 0; y < h; y += 3) {
            ctx.fillStyle = y % 6 === 0 ? 'rgba(255,205,160,0.04)' : 'rgba(40,5,3,0.05)';
            ctx.fillRect(0, y, w, 1.5);
          }
          for (let x = 0; x < w; x += 28) {
            ctx.fillStyle = 'rgba(45,6,4,0.12)';
            ctx.fillRect(x, 0, 8, h);
          }
          // Ngôi sao vàng 5 cánh
          const sx = w * 0.5;
          const sy = h * 0.37;
          const rOut = 92;
          const rIn = 37;
          ctx.save();
          ctx.fillStyle = '#e6ba2e';
          ctx.shadowColor = 'rgba(60,12,5,0.45)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const rad = k % 2 === 0 ? rOut : rIn;
            const a = -Math.PI / 2 + (k * Math.PI) / 5;
            const px = sx + Math.cos(a) * rad;
            const py = sy + Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          // Chữ vàng QUYẾT THẮNG sắc nét
          ctx.fillStyle = '#e5b72b';
          ctx.font = 'bold 54px Georgia, "Times New Roman", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('QUYẾT THẮNG', w * 0.5, h * 0.72);
          ctx.strokeStyle = 'rgba(110,18,10,0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeText('QUYẾT THẮNG', w * 0.5, h * 0.72);
        });

        const getNonLaTex = () => makeCanvasTex('non_la_palm_woven_v2', 256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#c8aa79';
          ctx.fillRect(0, 0, w, h);
          // Vành nan tre đồng tâm & nan lá cọ dọc
          for (let y = 0; y < h; y += 14) {
            ctx.fillStyle = y % 28 === 0 ? 'rgba(104,76,44,0.34)' : 'rgba(225,198,150,0.22)';
            ctx.fillRect(0, y, w, 3);
          }
          for (let x = 0; x < w; x += 6) {
            ctx.fillStyle = x % 12 === 0 ? 'rgba(92,68,38,0.22)' : 'rgba(232,208,162,0.16)';
            ctx.fillRect(x, 0, 2, h);
          }
        });

        const getBambooPoleTex = () => makeCanvasTex('drum_bamboo_pole_v2', 128, 256, (ctx, w, h) => {
          ctx.fillStyle = '#9c7b4a';
          ctx.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 4) {
            ctx.fillStyle = x % 8 === 0 ? 'rgba(72,52,26,0.22)' : 'rgba(195,165,105,0.16)';
            ctx.fillRect(x, 0, 2, h);
          }
          [42, 118, 198].forEach((ny) => {
            ctx.fillStyle = '#5c4120';
            ctx.fillRect(0, ny, w, 5);
            ctx.fillStyle = '#b9975f';
            ctx.fillRect(0, ny + 5, w, 3);
          });
        });

        const matBarrelWood = new THREE.MeshStandardMaterial({ map: getBarrelWoodTex(), roughness: 0.78 });
        const matCowhide = new THREE.MeshStandardMaterial({ map: getCowhideTex(), roughness: 0.85, side: THREE.DoubleSide });
        const matBambooPole = new THREE.MeshStandardMaterial({ map: getBambooPoleTex(), roughness: 0.76 });
        const matHempRope = new THREE.MeshStandardMaterial({ color: 0x8f7349, roughness: 0.94 });
        const matNonLa = new THREE.MeshStandardMaterial({ map: getNonLaTex(), roughness: 0.88, side: THREE.DoubleSide });
        const matFlagFront = new THREE.MeshStandardMaterial({ map: getQuyetThangTex(), roughness: 0.82, side: THREE.DoubleSide });
        const matCrimsonCloth = new THREE.MeshStandardMaterial({ color: 0xa41b13, roughness: 0.84, side: THREE.DoubleSide });
        const matBronzeTack = new THREE.MeshStandardMaterial({ color: 0x6f5832, metalness: 0.65, roughness: 0.42 });

        const addSpanCylinder = (p1, p2, rTop, rBot, radialSegs, mat, addNodes) => {
          const dir = new THREE.Vector3().subVectors(p2, p1);
          const len = dir.length();
          const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs), mat);
          mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          group.add(mesh);
          if (addNodes) {
            [0.24, 0.5, 0.76].forEach((t) => {
              const node = new THREE.Mesh(new THREE.TorusGeometry((rTop + rBot) * 0.52, 0.004, 6, 12), matDarkWood);
              node.position.lerpVectors(p1, p2, t);
              node.quaternion.copy(mesh.quaternion);
              node.rotateX(Math.PI / 2);
              group.add(node);
            });
          }
          return mesh;
        };

        // 1. HÀNG RÀO CỌC TRE VÓT NHỌN PHÍA SAU (z = -0.37)
        for (let i = 0; i < 12; i++) {
          const sx = -0.78 + i * 0.148;
          const stakeH = 0.94 + ((i * 7) % 4) * 0.025;
          const sz = -0.37 + ((i % 2) * 0.012);
          const rStake = 0.026 + (i % 3) * 0.002;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rStake, rStake + 0.003, stakeH, 10), matBambooPole);
          shaft.position.set(sx, stakeH / 2, sz);
          shaft.rotation.z = ((i % 3) - 1) * 0.018;
          group.add(shaft);
          const sharpTip = new THREE.Mesh(new THREE.ConeGeometry(rStake, 0.13, 6), matWood);
          sharpTip.position.set(sx - Math.sin(shaft.rotation.z) * (stakeH / 2 + 0.065), stakeH + 0.064, sz);
          sharpTip.rotation.z = shaft.rotation.z;
          group.add(sharpTip);
        }
        // Hai thanh gỗ ngang đóng cọc hàng rào
        const fenceTopRail = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.056, 0.026), matWood);
        fenceTopRail.position.set(0.03, 0.74, -0.33);
        const fenceLowRail = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.045, 0.024), matDarkWood);
        fenceLowRail.position.set(0.03, 0.22, -0.33);
        group.add(fenceTopRail, fenceLowRail);

        // 2. GIÁ 3 CHÂN TRE CHỐNG ĐẤT & BÚI DÂY THỪNG Ở ĐỈNH (trái - trung tâm)
        const apex = new THREE.Vector3(-0.34, 1.38, 0.02);
        const legFrontL = new THREE.Vector3(-0.70, 0, 0.26);
        const legFrontR = new THREE.Vector3(0.08, 0, 0.28);
        const legRear = new THREE.Vector3(-0.38, 0, -0.44);
        const extendTip = (foot, cross, extraLen) => {
          const dir = new THREE.Vector3().subVectors(cross, foot).normalize();
          return new THREE.Vector3().copy(cross).addScaledVector(dir, extraLen);
        };
        addSpanCylinder(legFrontL, extendTip(legFrontL, apex, 0.18), 0.021, 0.026, 10, matBambooPole, true);
        addSpanCylinder(legFrontR, extendTip(legFrontR, apex, 0.17), 0.021, 0.026, 10, matBambooPole, true);
        addSpanCylinder(legRear, extendTip(legRear, apex, 0.16), 0.020, 0.025, 10, matBambooPole, true);

        for (let r = 0; r < 5; r++) {
          const knot = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 16), matHempRope);
          knot.position.set(apex.x, apex.y - 0.025 + r * 0.015, apex.z);
          knot.rotation.x = Math.PI / 2 + (r % 2 === 0 ? 0.18 : -0.18);
          group.add(knot);
        }

        // 3. TRỐNG BÁO ĐỘNG GỖ MÍT DA TRÂU TREO + 2 HÀNG ĐINH ĐỒNG + 2 DÙI TRỐNG
        const drumPivot = new THREE.Group();
        drumPivot.position.set(-0.33, 0.50, 0.07);
        drumPivot.rotation.set(0.06, -0.68, -0.05);

        const drumProfile = [
          new THREE.Vector2(0.228, -0.27),
          new THREE.Vector2(0.264, -0.16),
          new THREE.Vector2(0.285, 0),
          new THREE.Vector2(0.264, 0.16),
          new THREE.Vector2(0.228, 0.27)
        ];
        const drumBarrel = new THREE.Mesh(new THREE.LatheGeometry(drumProfile, 32), matBarrelWood);
        drumBarrel.rotation.z = -Math.PI / 2;
        drumPivot.add(drumBarrel);

        // Hai đai gỗ tăng cứng quanh tang trống
        [-0.14, 0.02].forEach((hx) => {
          const hoopR = hx < 0 ? 0.274 : 0.286;
          const hoop = new THREE.Mesh(new THREE.CylinderGeometry(hoopR, hoopR, 0.024, 32, 1, true), matDarkWood);
          hoop.rotation.z = -Math.PI / 2;
          hoop.position.x = hx;
          drumPivot.add(hoop);
        });

        // Hai mặt da trâu & 2 hàng đinh đồng đóng rìa
        [-1, 1].forEach((sideSign) => {
          const headX = sideSign * 0.268;
          const headCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.016, 32), matCowhide);
          headCap.rotation.z = -Math.PI / 2;
          headCap.position.x = headX;
          drumPivot.add(headCap);

          const leatherRim = new THREE.Mesh(new THREE.CylinderGeometry(0.233, 0.242, 0.056, 32, 1, true), matCowhide);
          leatherRim.rotation.z = -Math.PI / 2;
          leatherRim.position.x = sideSign * 0.244;
          drumPivot.add(leatherRim);

          [0.256, 0.236].forEach((rxPos, ringIdx) => {
            const count = ringIdx === 0 ? 28 : 24;
            const ringR = ringIdx === 0 ? 0.232 : 0.239;
            for (let t = 0; t < count; t++) {
              const ang = (t / count) * Math.PI * 2 + ringIdx * 0.12;
              const tack = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), matBronzeTack);
              tack.position.set(sideSign * rxPos, Math.cos(ang) * ringR, Math.sin(ang) * ringR);
              drumPivot.add(tack);
            }
          });
        });
        const drumStrap = new THREE.Mesh(new THREE.TorusGeometry(0.289, 0.008, 6, 28), matHempRope);
        drumStrap.rotation.y = Math.PI / 2;
        drumPivot.add(drumStrap);
        group.add(drumPivot);

        // Dây thừng treo trống từ đỉnh giá 3 chân xuống quai đai
        addSpanCylinder(new THREE.Vector3(-0.41, 0.77, 0.01), new THREE.Vector3(-0.34, 1.37, 0.02), 0.007, 0.007, 6, matHempRope);
        addSpanCylinder(new THREE.Vector3(-0.25, 0.77, 0.13), new THREE.Vector3(-0.34, 1.37, 0.02), 0.007, 0.007, 6, matHempRope);

        // 2 Dùi trống gỗ gác nổi rõ ngang lưng trống
        const addDrumstick = (pA, pB) => {
          addSpanCylinder(pA, pB, 0.012, 0.016, 8, matBamboo);
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), matBamboo);
          knob.position.copy(pB);
          group.add(knob);
        };
        addDrumstick(new THREE.Vector3(-0.56, 0.835, 0.02), new THREE.Vector3(-0.08, 0.805, 0.19));
        addDrumstick(new THREE.Vector3(-0.52, 0.805, 0.16), new THREE.Vector3(-0.06, 0.835, 0.03));

        // 4. KHUNG GỖ & LÁ CỜ ĐỎ SAO VÀNG "QUYẾT THẮNG" VẮT NGANG (trung tâm - phải)
        const flagFrameGroup = new THREE.Group();
        flagFrameGroup.position.set(0.27, 0, -0.14);
        [-0.20, 0.20].forEach((fx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.79, 0.034), matWood);
          post.position.set(fx, 0.395, 0);
          const rearProp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.79, 0.028), matDarkWood);
          rearProp.position.set(fx, 0.385, -0.10);
          rearProp.rotation.x = 0.24;
          flagFrameGroup.add(post, rearProp);
        });
        const topFlagBar = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.036, 0.036), matWood);
        topFlagBar.position.set(0, 0.77, 0);
        const lowFlagBar = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.03, 0.026), matDarkWood);
        lowFlagBar.position.set(0, 0.16, 0);
        flagFrameGroup.add(topFlagBar, lowFlagBar);

        const flagFrontGeo = new THREE.PlaneGeometry(0.52, 0.60, 22, 16);
        const ffPos = flagFrontGeo.attributes.position;
        for (let i = 0; i < ffPos.count; i++) {
          const vx = ffPos.getX(i);
          const vy = ffPos.getY(i);
          const dropFactor = (0.30 - vy) / 0.60;
          const wave = Math.sin(vx * 19 + vy * 4) * 0.018 * (0.35 + dropFactor) + Math.sin(vx * 9) * 0.014;
          ffPos.setZ(i, wave + dropFactor * 0.028);
        }
        flagFrontGeo.computeVertexNormals();
        const flagFront = new THREE.Mesh(flagFrontGeo, matFlagFront);
        flagFront.position.set(0, 0.48, 0.027);
        flagFrameGroup.add(flagFront);

        const flagTopWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.52, 14), matCrimsonCloth);
        flagTopWrap.rotation.z = Math.PI / 2;
        flagTopWrap.position.set(0, 0.772, 0);
        const flagBackDrop = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.30, 12, 6), matCrimsonCloth);
        flagBackDrop.position.set(0, 0.62, -0.027);
        flagFrameGroup.add(flagTopWrap, flagBackDrop);
        group.add(flagFrameGroup);

        // 5. NÓN LÁ DÂN QUÂN TREO HÀNG RÀO (góc phải sau cờ)
        const nonLaGrp = new THREE.Group();
        nonLaGrp.position.set(0.47, 0.74, -0.27);
        nonLaGrp.rotation.set(1.02, 0.16, -0.24);
        const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.13, 28, 1, true), matNonLa);
        const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.006, 6, 28), matBamboo);
        hatRim.rotation.x = Math.PI / 2;
        hatRim.position.y = -0.064;
        nonLaGrp.add(hatCone, hatRim);
        group.add(nonLaGrp);

        // 6. SÚNG TRƯỜNG DÂN QUÂN TỰA HÀNG RÀO (bên phải)
        const rifleGrp = new THREE.Group();
        const rifleButt = new THREE.Vector3(0.64, 0.02, 0.08);
        const rifleTip = new THREE.Vector3(0.58, 0.90, -0.31);
        const rifleAxis = new THREE.Vector3().subVectors(rifleTip, rifleButt).normalize();
        rifleGrp.position.copy(rifleButt);
        rifleGrp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rifleAxis);

        const stockButt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.095), matDarkWood);
        stockButt.position.set(0, 0.17, 0);
        const stockFore = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.42, 0.048), matDarkWood);
        stockFore.position.set(0, 0.48, 0.015);
        const barrelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.56, 10), matGunMetal);
        barrelTube.position.set(0, 0.68, 0.026);
        const rBand1 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.02, 0.06), matMetal);
        rBand1.position.set(0, 0.64, 0.02);
        const rBand2 = rBand1.clone();
        rBand2.position.set(0, 0.82, 0.02);
        const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.018), matGunMetal);
        frontSight.position.set(0, 0.93, 0.036);
        const boltHandle = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), matMetal);
        boltHandle.position.set(0.024, 0.38, 0.026);
        rifleGrp.add(stockButt, stockFore, barrelTube, rBand1, rBand2, frontSight, boltHandle);
        group.add(rifleGrp);

        // 7. HAI NGỌN GIÁO MÁC CÁN TRE LƯỠI THÉP (mép phải)
        const addSpear = (pGround, pRest, totalLen) => {
          const sDir = new THREE.Vector3().subVectors(pRest, pGround).normalize();
          const shaftEnd = new THREE.Vector3().copy(pGround).addScaledVector(sDir, totalLen - 0.25);
          addSpanCylinder(pGround, shaftEnd, 0.014, 0.017, 10, matBambooPole, true);
          const collarStart = new THREE.Vector3().copy(shaftEnd).addScaledVector(sDir, -0.02);
          const collarEnd = new THREE.Vector3().copy(shaftEnd).addScaledVector(sDir, 0.06);
          addSpanCylinder(collarStart, collarEnd, 0.016, 0.018, 10, matGunMetal);

          const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.024, 0.24, 4), matGunMetal);
          blade.scale.set(1.0, 1.0, 0.34);
          blade.position.copy(shaftEnd).addScaledVector(sDir, 0.16);
          blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sDir);
          group.add(blade);
        };
        addSpear(new THREE.Vector3(0.73, 0, 0.04), new THREE.Vector3(0.66, 0.78, -0.31), 1.48);
        addSpear(new THREE.Vector3(0.80, 0, 0.10), new THREE.Vector3(0.74, 0.80, -0.30), 1.66);
        break;
      }

      case 'projector': {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.3), matDarkWood);
        base.position.y = 0.035;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.33, 0.22), matGunMetal);
        body.position.set(0, 0.23, 0);
        group.add(base, body);

        [-0.14, 0.14].forEach((rx) => {
          const reelRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 10, 28), matBrass);
          reelRim.position.set(rx, 0.53, 0);
          for (let sp = 0; sp < 3; sp++) {
            const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), matBrass);
            spoke.position.set(rx, 0.53, 0);
            spoke.rotation.z = (sp * Math.PI) / 3;
            group.add(spoke);
          }
          const filmCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 22), matGunMetal);
          filmCoil.rotation.x = Math.PI / 2;
          filmCoil.position.set(rx, 0.53, 0);
          group.add(reelRim, filmCoil);
        });

        // Ống kính quang học phân bậc
        const lens1 = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.14, 18), matBrass);
        lens1.rotation.z = Math.PI / 2;
        lens1.position.set(0.24, 0.25, 0);
        const lensGlass = new THREE.Mesh(
          new THREE.CircleGeometry(0.048, 18),
          new THREE.MeshStandardMaterial({ color: 0x3377aa, roughness: 0.08, metalness: 0.85 })
        );
        lensGlass.rotation.y = Math.PI / 2;
        lensGlass.position.set(0.312, 0.25, 0);
        group.add(lens1, lensGlass);
        break;
      }

      case 'map_table': {
        // SA BÀN QUÂN SỰ CHIẾN DỊCH VIỆT BẮC THU - ĐÔNG 1947 (Bàn gỗ gụ + Chú giải mặt trước + Địa hình nổi 3D + Mũi tên, Tàu chiến, Xe cơ giới, Lính dù, Khói lửa)
        const mapW = 2.34;
        const mapD = 1.50;
        const tableY = 0.88;

        const ptsSongLo = [
          [-1.08, -0.46], [-0.94, -0.22], [-0.78, -0.02], [-0.62, 0.12],
          [-0.42, 0.24], [-0.22, 0.44], [-0.04, 0.62], [0.16, 0.75]
        ];
        const ptsSongGam = [
          [-0.44, -0.75], [-0.39, -0.52], [-0.38, -0.28], [-0.48, -0.04], [-0.58, 0.14]
        ];
        const ptsRoad4 = [
          [0.98, -0.08], [0.72, -0.04], [0.46, -0.10], [0.24, -0.18], [0.09, -0.20]
        ];
        const ptsBongLau = [
          [0.46, -0.10], [0.34, 0.17], [0.18, 0.04], [0.09, -0.20]
        ];

        const distToSegments = (px, pz, pts) => {
          let minD = 99;
          for (let i = 0; i < pts.length - 1; i++) {
            const ax = pts[i][0], az = pts[i][1];
            const bx = pts[i + 1][0], bz = pts[i + 1][1];
            const vx = bx - ax, vz = bz - az;
            const len2 = vx * vx + vz * vz;
            const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2)) : 0;
            const dx = px - (ax + t * vx);
            const dz = pz - (az + t * vz);
            const d = Math.sqrt(dx * dx + dz * dz);
            if (d < minD) minD = d;
          }
          return minD;
        };

        const townZones = [
          [-0.84, -0.48, 0.22, 0.14], // Biển tựa Tây Bắc
          [0.44, -0.60, 0.14, 0.12],  // Cao Bằng
          [0.10, -0.24, 0.14, 0.10],  // Bắc Kạn
          [0.90, -0.10, 0.14, 0.10],  // Lạng Sơn
          [-0.72, -0.02, 0.14, 0.08], // Tuyên Quang
          [0.24, 0.56, 0.18, 0.04],   // Thái Nguyên
          [0.86, 0.50, 0.26, 0.045]   // Góc la bàn & tỷ lệ
        ];

        const evalTerrain = (wx, wz) => {
          const dLo = distToSegments(wx, wz, ptsSongLo);
          const dGam = distToSegments(wx, wz, ptsSongGam);
          const dRoad = Math.min(distToSegments(wx, wz, ptsRoad4), distToSegments(wx, wz, ptsBongLau));
          const riverMask = Math.max(Math.exp(-(dLo * dLo) / (0.064 * 0.064)), 0.88 * Math.exp(-(dGam * dGam) / (0.042 * 0.042)));
          const roadMask = Math.exp(-(dRoad * dRoad) / (0.048 * 0.048));

          const nx = wx / (mapW * 0.5);
          const nz = wz / (mapD * 0.5);

          // Đỉnh núi đá vôi răng cưa đa tần số
          const r1 = Math.pow(Math.abs(Math.sin(wx * 4.5 + wz * 2.2) * Math.cos(wx * 3.1 - wz * 4.9)), 0.85);
          const r2 = Math.abs(Math.sin(wx * 9.2 - wz * 7.6)) * 0.42;
          const northBoost = Math.max(0, (-0.1 - nz) / 0.9) * 0.19;
          const eastBoost = Math.max(0, (nx - 0.1) / 0.9) * 0.08 * (1 - Math.max(0, (nz - 0.25) * 1.4));
          const westRidge = Math.max(0, (-0.42 - nx) * 0.14) * (1 - Math.exp(-dLo * dLo * 35));
          const centerMassif = Math.exp(-((wx + 0.04) * (wx + 0.04) * 3.5 + (wz - 0.05) * (wz - 0.05) * 6.5)) * 0.12;
          const southLowland = Math.max(0, (nz - 0.3) / 0.7) * (nx > -0.15 ? 0.82 : 0.4);

          let rawH = (0.032 + r1 * 0.16 + r2 * 0.07 + northBoost + eastBoost + westRidge + centerMassif) * (1 - southLowland);

          // Làm phẳng cục bộ cho thị xã, biển tên & khu la bàn
          townZones.forEach(([tx, tz, tr, th]) => {
            const dist2 = (wx - tx) * (wx - tx) + (wz - tz) * (wz - tz);
            const m = Math.exp(-dist2 / (tr * tr * 0.65));
            rawH = rawH * (1 - m) + th * m;
          });

          const edgeX = Math.max(0, Math.min(1, (1.0 - Math.abs(nx)) / 0.07));
          const edgeZ = Math.max(0, Math.min(1, (1.0 - Math.abs(nz)) / 0.07));
          const h = Math.max(0.004, rawH * (1 - riverMask * 0.96) * (1 - roadMask * 0.55) * (0.14 + 0.86 * edgeX * edgeZ));
          return { h, riverMask, roadMask, southLowland };
        };

        const getMapY = (wx, wz) => tableY + evalTerrain(wx, wz).h;

        // Texture địa hình sơn đồi, ruộng bậc thang, sông Lô/Gâm/Hồng, Đường 4 & la bàn
        const getMapReliefTex = () => makeCanvasTex('map_table_relief_tex_v2', 1024, 656, (ctx, w, h) => {
          const step = 2;
          for (let cy = 0; cy < h; cy += step) {
            const wz = (cy / h - 0.5) * mapD;
            for (let cx = 0; cx < w; cx += step) {
              const wx = (cx / w - 0.5) * mapW;
              const { h: el, riverMask, roadMask, southLowland } = evalTerrain(wx, wz);
              const elX = evalTerrain(wx + 0.025, wz).h;
              const elZ = evalTerrain(wx, wz + 0.025).h;
              const slope = Math.sqrt((elX - el) * (elX - el) + (elZ - el) * (elZ - el)) / 0.025;
              const shade = Math.max(0.62, Math.min(1.24, 0.94 - (elX - el) * 4.2 + (elZ - el) * 3.5));

              let r, g, b;
              if (riverMask > 0.54) {
                const depth = Math.min(1, (riverMask - 0.54) / 0.46);
                r = 38 + (1 - depth) * 42;
                g = 112 + (1 - depth) * 46;
                b = 128 + (1 - depth) * 30;
              } else if (roadMask > 0.52) {
                r = 158; g = 132; b = 88;
              } else if (slope > 0.65 && el > 0.11) {
                // Vách đá vôi xám xanh lởm chởm
                const rockNoise = ((cx * 13 + cy * 29) % 18) - 9;
                r = 112 + rockNoise; g = 116 + rockNoise; b = 104 + rockNoise;
              } else if (el < 0.055 || southLowland > 0.35) {
                // Ruộng đồng & thung lũng xanh vàng
                const patch = Math.sin(wx * 22 + wz * 18) > 0 ? 12 : -8;
                r = 108 + patch; g = 128 + patch; b = 56;
              } else {
                // Rừng già xanh thẫm sườn núi
                const canopy = ((cx * 7 + cy * 19) % 16) - 8;
                r = 56 + canopy; g = 88 + canopy; b = 36;
              }

              ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, Math.round(r * shade)))},${Math.min(255, Math.max(0, Math.round(g * shade)))},${Math.min(255, Math.max(0, Math.round(b * shade)))})`;
              ctx.fillRect(cx, cy, step, step);
            }
          }

          const toCanvas = (wx, wz) => [((wx / mapW) + 0.5) * w, ((wz / mapD) + 0.5) * h];

          // Vòng tròn mục tiêu chiến lược trắng viền đỏ tại 5 cứ điểm chính
          [
            [0.44, -0.58], [0.10, -0.22], [0.90, -0.06], [-0.72, 0.04], [0.22, 0.60]
          ].forEach(([tx, tz]) => {
            const [px, py] = toCanvas(tx, tz);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#c8241c';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.fillStyle = '#c8241c';
            ctx.beginPath();
            ctx.arc(px, py, 3.5, 0, Math.PI * 2);
            ctx.fill();
          });

          // Nhãn sông ngòi in nghiêng chữ trắng viền tối
          ctx.font = 'italic bold 19px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(18,32,36,0.9)';
          ctx.lineWidth = 4;
          ctx.fillStyle = '#dff6f8';
          const [sgx, sgy] = toCanvas(-0.36, -0.34);
          ctx.strokeText('Sông Gâm', sgx, sgy);
          ctx.fillText('Sông Gâm', sgx, sgy);
          const [shx, shy] = toCanvas(0.06, 0.67);
          ctx.strokeText('Sông Hồng', shx, shy);
          ctx.fillText('Sông Hồng', shx, shy);

          // La bàn B-Đ-N-T & Thước tỷ lệ góc dưới phải
          const [cbx, cby] = toCanvas(0.88, 0.50);
          ctx.fillStyle = 'rgba(22,26,22,0.78)';
          ctx.fillRect(cbx - 105, cby - 78, 200, 148);
          ctx.strokeStyle = '#c9a252';
          ctx.lineWidth = 2;
          ctx.strokeRect(cbx - 105, cby - 78, 200, 148);

          const rx = cbx, ry = cby - 28;
          ctx.strokeStyle = '#e7d5a8';
          ctx.beginPath();
          ctx.arc(rx, ry, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#f2da9a';
          ctx.beginPath();
          ctx.moveTo(rx, ry - 26); ctx.lineTo(rx + 6, ry - 6); ctx.lineTo(rx + 26, ry);
          ctx.lineTo(rx + 6, ry + 6); ctx.lineTo(rx, ry + 26); ctx.lineTo(rx - 6, ry + 6);
          ctx.lineTo(rx - 26, ry); ctx.lineTo(rx - 6, ry - 6); ctx.closePath();
          ctx.fill();
          ctx.font = 'bold 13px Arial, sans-serif';
          ctx.fillStyle = '#fff3cf';
          ctx.fillText('B', rx, ry - 32);
          ctx.fillText('N', rx, ry + 39);
          ctx.fillText('Đ', rx + 35, ry + 4);
          ctx.fillText('T', rx - 35, ry + 4);

          ctx.font = 'bold 13px "Times New Roman", Arial, sans-serif';
          ctx.fillStyle = '#f3e7c8';
          ctx.fillText('Tỷ lệ sa bàn: 1 : 200.000', rx, cby + 30);
          ctx.fillStyle = '#f0dec0';
          ctx.fillRect(rx - 72, cby + 44, 144, 6);
          ctx.fillStyle = '#25211c';
          [0, 1, 2].forEach((k) => ctx.fillRect(rx - 72 + k * 48, cby + 44, 24, 6));
          ctx.font = '11px Arial, sans-serif';
          ctx.fillStyle = '#f3e7c8';
          ctx.fillText('0     5    10       20       30 km', rx, cby + 62);
        });

        // Texture Bệ Chú Giải Mặt Trước (CHÚ GIẢI | SA BÀN QUÂN SỰ | DIỄN BIẾN CHÍNH | KẾT QUẢ, Ý NGHĨA)
        const getFrontConsoleTex = () => makeCanvasTex('map_front_console_v2', 1536, 224, (ctx, w, h) => {
          ctx.fillStyle = '#3f2010';
          ctx.fillRect(0, 0, w, h);

          // 1. Ô CHÚ GIẢI (Trái)
          ctx.fillStyle = '#dfcba0';
          ctx.fillRect(16, 14, 390, 196);
          ctx.strokeStyle = '#9e7428';
          ctx.lineWidth = 4;
          ctx.strokeRect(16, 14, 390, 196);
          ctx.fillStyle = '#4a2310';
          ctx.font = 'bold 21px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CHÚ GIẢI', 210, 40);

          ctx.textAlign = 'left';
          ctx.font = 'bold 14px Arial, sans-serif';
          const leftLegend = [
            ['#2678d8', 'Hướng tiến công quân Pháp (2 gọng kìm)'],
            ['#c9251e', 'Hướng phản công, bao vây của Việt Minh'],
            ['#e5e1d4', 'Khu vực địch nhảy dù xuống Bắc Kạn'],
            ['#4d5962', 'Đoàn tàu chiến địch trên Sông Lô']
          ];
          leftLegend.forEach(([col, txt], i) => {
            const ly = 72 + i * 33;
            ctx.fillStyle = col;
            ctx.fillRect(28, ly - 10, 22, 12);
            ctx.strokeStyle = '#2c2218';
            ctx.lineWidth = 1;
            ctx.strokeRect(28, ly - 10, 22, 12);
            ctx.fillStyle = '#2a1a10';
            ctx.fillText(txt, 58, ly);
          });

          // 2. Ô GIỮA: SA BÀN QUÂN SỰ CHIẾN DỊCH VIỆT BẮC THU - ĐÔNG 1947
          const cg = ctx.createLinearGradient(424, 0, 1020, 0);
          cg.addColorStop(0, '#5a3216');
          cg.addColorStop(0.5, '#7a4920');
          cg.addColorStop(1, '#5a3216');
          ctx.fillStyle = cg;
          ctx.fillRect(424, 14, 592, 196);
          ctx.strokeStyle = '#d4aa4c';
          ctx.lineWidth = 5;
          ctx.strokeRect(424, 14, 592, 196);
          ctx.strokeStyle = '#8b5e22';
          ctx.lineWidth = 2;
          ctx.strokeRect(434, 24, 572, 176);

          ctx.textAlign = 'center';
          ctx.fillStyle = '#f8dea0';
          ctx.font = 'bold 28px "Times New Roman", Arial, sans-serif';
          ctx.fillText('SA BÀN QUÂN SỰ', 720, 88);
          ctx.font = 'bold 24px "Times New Roman", Arial, sans-serif';
          ctx.fillStyle = '#ffeab8';
          ctx.fillText('CHIẾN DỊCH VIỆT BẮC THU - ĐÔNG 1947', 720, 134);
          // Nhành nguyệt quế trang trí hai bên bảng đồng
          ctx.strokeStyle = '#d9b155';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(470, 112, 26, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
          ctx.beginPath(); ctx.arc(970, 112, 26, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();

          // 3. Ô DIỄN BIẾN CHÍNH (Phải-giữa)
          ctx.fillStyle = '#dfcba0';
          ctx.fillRect(1034, 14, 244, 196);
          ctx.strokeStyle = '#9e7428';
          ctx.lineWidth = 4;
          ctx.strokeRect(1034, 14, 244, 196);
          ctx.fillStyle = '#4a2310';
          ctx.font = 'bold 18px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('DIỄN BIẾN CHÍNH', 1156, 38);
          ctx.textAlign = 'left';
          ctx.font = 'bold 12px Arial, sans-serif';
          ctx.fillStyle = '#2a1a10';
          [
            '• 7/10/1947: Nhảy dù Bắc Kạn & tiến Đường 4.',
            '• 9/10 & 15/10: Sông Lô; Chỉ thị TW Đảng.',
            '• 24/10 – 10/11: Đoan Hùng, Bông Lau, Khe Lau.',
            '• 19/12/1947: Địch rút chạy, ta toàn thắng.'
          ].forEach((t, i) => ctx.fillText(t, 1044, 72 + i * 32));

          // 4. Ô KẾT QUẢ, Ý NGHĨA (Phải cùng)
          ctx.fillStyle = '#dfcba0';
          ctx.fillRect(1288, 14, 232, 196);
          ctx.strokeStyle = '#9e7428';
          ctx.lineWidth = 4;
          ctx.strokeRect(1288, 14, 232, 196);
          ctx.fillStyle = '#4a2310';
          ctx.font = 'bold 18px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('KẾT QUẢ, Ý NGHĨA', 1404, 38);
          ctx.textAlign = 'left';
          ctx.font = 'bold 12px Arial, sans-serif';
          ctx.fillStyle = '#2a1a10';
          [
            '✓ Phá tan cuộc tiến công mùa đông.',
            '✓ Bảo vệ vững căn cứ địa Việt Bắc.',
            '✓ Giữ an toàn cơ quan đầu não.',
            '✓ Đập tan mưu đồ đánh nhanh thắng',
            '  nhanh của thực dân Pháp.'
          ].forEach((t, i) => ctx.fillText(t, 1296, 68 + i * 26));
        });

        // Texture Biển Tiêu Đề Góc Trên Trái Sa Bàn
        const getTopPlaqueTex = () => makeCanvasTex('map_top_left_plaque_v2', 512, 256, (ctx, w, h) => {
          const gr = ctx.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, '#6e522e');
          gr.addColorStop(0.5, '#8c6b3f');
          gr.addColorStop(1, '#5a4122');
          ctx.fillStyle = gr;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#e2be69';
          ctx.lineWidth = 8;
          ctx.strokeRect(10, 10, w - 20, h - 20);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff0c2';
          ctx.font = 'bold 34px "Times New Roman", Arial, sans-serif';
          ctx.fillText('CHIẾN DỊCH', w / 2, h * 0.28);
          ctx.font = 'bold 42px "Times New Roman", Arial, sans-serif';
          ctx.fillText('VIỆT BẮC', w / 2, h * 0.50);
          ctx.font = 'bold 30px "Times New Roman", Arial, sans-serif';
          ctx.fillText('THU - ĐÔNG 1947', w / 2, h * 0.70);
          ctx.font = 'bold 22px Arial, sans-serif';
          ctx.fillStyle = '#f2d388';
          ctx.fillText('(7/10 – 19/12/1947)', w / 2, h * 0.87);
        });

        const getLabelTex = (text, bgHex, borderHex, textHex) => makeCanvasTex(`map_lbl_${text}`, 320, 68, (ctx, w, h) => {
          ctx.fillStyle = bgHex;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = borderHex;
          ctx.lineWidth = 5;
          ctx.strokeRect(3, 3, w - 6, h - 6);
          ctx.fillStyle = textHex;
          ctx.font = 'bold 26px "Times New Roman", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, w / 2, h / 2 + 1);
        });

        const getCalloutTex = (lines) => makeCanvasTex(`map_callout_${lines.join('_')}`, 360, 112, (ctx, w, h) => {
          const cg = ctx.createLinearGradient(0, 0, 0, h);
          cg.addColorStop(0, '#2a5a92');
          cg.addColorStop(1, '#1a3c66');
          ctx.fillStyle = cg;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#d4e8ff';
          ctx.lineWidth = 4;
          ctx.strokeRect(3, 3, w - 6, h - 6);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 21px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const stepY = h / (lines.length + 1);
          lines.forEach((ln, idx) => ctx.fillText(ln, w / 2, stepY * (idx + 1)));
        });

        const matMahogany = new THREE.MeshStandardMaterial({ color: 0x452212, roughness: 0.62 });
        const matDarkTrim = new THREE.MeshStandardMaterial({ color: 0x2a1409, roughness: 0.7 });
        const matTerrain = new THREE.MeshStandardMaterial({ map: getMapReliefTex(), roughness: 0.88 });
        const matTreeGreen = new THREE.MeshStandardMaterial({ color: 0x2f5a24, roughness: 0.86 });
        const matTreeLight = new THREE.MeshStandardMaterial({ color: 0x4c782d, roughness: 0.85 });
        const matTricoloreTex = makeCanvasTex('map_fr_tricolore', 96, 64, (ctx, w, h) => {
          ctx.fillStyle = '#1f449c'; ctx.fillRect(0, 0, w / 3, h);
          ctx.fillStyle = '#f2f2f0'; ctx.fillRect(w / 3, 0, w / 3, h);
          ctx.fillStyle = '#c82622'; ctx.fillRect((2 * w) / 3, 0, w / 3, h);
        });
        const matFrenchFlag = new THREE.MeshStandardMaterial({ map: matTricoloreTex, side: THREE.DoubleSide, roughness: 0.65 });
        const matVmFlag = new THREE.MeshStandardMaterial({ map: getFlagTexture(), side: THREE.DoubleSide, roughness: 0.68 });
        const matSmoke = new THREE.MeshStandardMaterial({ color: 0x3b3835, transparent: true, opacity: 0.82, roughness: 0.95 });
        const matFlame = new THREE.MeshBasicMaterial({ color: 0xff7b1a });
        const matParaCloth = new THREE.MeshStandardMaterial({ color: 0xe3dec8, roughness: 0.78, side: THREE.DoubleSide });

        // 1. Bàn sa bàn gỗ gụ + viền đồng + chân chạm khắc & thanh giằng dưới
        const tableCore = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.24, 1.62), matMahogany);
        tableCore.position.y = 0.75;
        group.add(tableCore);

        // Viền khung gỗ cao bao quanh bồn địa hình
        const rimTop = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.07, 0.11), matMahogany);
        rimTop.position.set(0, 0.89, -0.805);
        const rimBot = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.07, 0.11), matMahogany);
        rimBot.position.set(0, 0.89, 0.805);
        const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 1.54), matMahogany);
        rimL.position.set(-1.225, 0.89, 0);
        const rimR = rimL.clone();
        rimR.position.set(1.225, 0.89, 0);
        const brassRim = new THREE.Mesh(new THREE.BoxGeometry(2.57, 0.022, 1.73), matBrass);
        brassRim.position.y = 0.848;
        group.add(rimTop, rimBot, rimL, rimR, brassRim);

        // Bốn chân bàn gỗ gụ + đế đồng & thanh giằng đáy
        [[-1.08, -0.70], [1.08, -0.70], [-1.08, 0.70], [1.08, 0.70]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.12), matMahogany);
          leg.position.set(lx, 0.32, lz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.06, 0.135), matBrass);
          cap.position.set(lx, 0.03, lz);
          group.add(leg, cap);
        });
        const railF = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.055, 0.06), matDarkTrim);
        railF.position.set(0, 0.14, 0.70);
        const railB = railF.clone();
        railB.position.set(0, 0.14, -0.70);
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 1.40), matDarkTrim);
        railL.position.set(-1.08, 0.14, 0);
        const railR = railL.clone();
        railR.position.set(1.08, 0.14, 0);
        group.add(railF, railB, railL, railR);

        // Bệ nghiêng Bảng Chú Giải & Diễn Biến Mặt Trước
        const consoleBacking = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.31, 0.06), matDarkTrim);
        consoleBacking.position.set(0, 0.70, 0.855);
        consoleBacking.rotation.x = -0.34;
        const consoleFace = new THREE.Mesh(
          new THREE.PlaneGeometry(2.38, 0.295),
          new THREE.MeshBasicMaterial({ map: getFrontConsoleTex() })
        );
        consoleFace.position.set(0, 0.71, 0.888);
        consoleFace.rotation.x = -0.34;
        group.add(consoleBacking, consoleFace);

        // 2. Địa hình nổi 3D Việt Bắc (lưới 96x64 bám cao độ evalTerrain)
        const terrainGeo = new THREE.PlaneGeometry(mapW, mapD, 96, 64);
        terrainGeo.rotateX(-Math.PI / 2);
        const tPos = terrainGeo.attributes.position;
        for (let i = 0; i < tPos.count; i++) {
          const px = tPos.getX(i);
          const pz = tPos.getZ(i);
          tPos.setY(i, getMapY(px, pz));
        }
        terrainGeo.computeVertexNormals();
        const terrainMesh = new THREE.Mesh(terrainGeo, matTerrain);
        group.add(terrainMesh);

        // 3. Biển tiêu đề Tây Bắc "CHIẾN DỊCH VIỆT BẮC THU - ĐÔNG 1947"
        const nwY = getMapY(-0.84, -0.48);
        const nwStand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.10), matDarkTrim);
        nwStand.position.set(-0.84, nwY + 0.045, -0.52);
        const nwPlaque = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.22, 0.018),
          new THREE.MeshBasicMaterial({ map: getTopPlaqueTex() })
        );
        nwPlaque.position.set(-0.84, nwY + 0.108, -0.44);
        nwPlaque.rotation.set(-0.62, 0.12, 0.04);
        group.add(nwStand, nwPlaque);

        // 4. Mũi tên chiến dịch 3D (Xanh: Pháp tiến công; Đỏ: Việt Minh phản công)
        const addArrow3D = (pts2, colorHex, radius) => {
          const v3List = pts2.map(([px, pz]) => new THREE.Vector3(px, getMapY(px, pz) + 0.022, pz));
          const curve = new THREE.CatmullRomCurve3(v3List);
          const matA = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.25, roughness: 0.4 });
          const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, radius, 8, false), matA);
          group.add(shaft);

          const tipPos = curve.getPoint(1);
          const tangent = curve.getTangent(1).normalize();
          const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.5, radius * 5.2, 4), matA);
          head.position.copy(tipPos);
          head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
          head.scale.set(1.25, 1.0, 0.42);
          group.add(head);
        };
        // Gọng kìm xanh Pháp
        addArrow3D([[-0.92, 0.44], [-0.88, 0.22], [-0.74, 0.06]], 0x2678d8, 0.013);
        addArrow3D([[0.82, -0.06], [0.56, -0.07], [0.22, -0.20]], 0x2678d8, 0.013);
        addArrow3D([[0.10, -0.44], [0.10, -0.35], [0.10, -0.26]], 0x2678d8, 0.011);
        // Phản công đỏ Việt Minh
        addArrow3D([[-0.60, 0.14], [-0.46, 0.20], [-0.37, 0.18]], 0xd4251c, 0.012);
        addArrow3D([[-0.44, 0.44], [-0.37, 0.34], [-0.32, 0.26]], 0xd4251c, 0.012);
        addArrow3D([[-0.28, 0.46], [-0.20, 0.42]], 0xd4251c, 0.011);
        addArrow3D([[0.04, 0.32], [-0.07, 0.38]], 0xd4251c, 0.011);
        addArrow3D([[-0.01, 0.34], [0.18, 0.22], [0.30, 0.20]], 0xd4251c, 0.013);
        addArrow3D([[0.07, -0.16], [0.24, 0.00], [0.33, 0.12]], 0xd4251c, 0.012);
        addArrow3D([[0.22, 0.42], [0.32, 0.30], [0.35, 0.24]], 0xd4251c, 0.012);

        // 5. Ba dù trắng quân Pháp đổ bộ Bắc Kạn + cờ Tam tài
        [
          [0.02, -0.44, 0.22], [0.10, -0.49, 0.26], [0.18, -0.43, 0.21]
        ].forEach(([px, pz, py]) => {
          const groundY = getMapY(px, pz);
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, py, 6), matBrass);
          pin.position.set(px, groundY + py / 2, pz);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), matParaCloth);
          dome.position.set(px, groundY + py + 0.01, pz);
          const chuteCord = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.016, 0.045, 6), matParaCloth);
          chuteCord.position.set(px, groundY + py - 0.01, pz);
          group.add(pin, dome, chuteCord);
        });
        const frParaFlagY = getMapY(0.11, -0.51);
        const frPole = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.28, 6), matBrass);
        frPole.position.set(0.11, frParaFlagY + 0.14, -0.51);
        const frFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.036), matFrenchFlag);
        frFlag.position.set(0.14, frParaFlagY + 0.26, -0.51);
        group.add(frPole, frFlag);

        // 6. Hai tàu chiến Pháp ngược Sông Lô (góc Tây Nam)
        [
          [-0.78, 0.44, 0.42], [-0.88, 0.22, -0.25]
        ].forEach(([sx, sz, sRot]) => {
          const boatGrp = new THREE.Group();
          boatGrp.position.set(sx, getMapY(sx, sz) + 0.008, sz);
          boatGrp.rotation.y = sRot;
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.115), matGunMetal);
          const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.038), matMetal);
          cabin.position.set(0, 0.018, 0.005);
          const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.042, 6), matBrass);
          bPole.position.set(0, 0.038, -0.02);
          const bFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.022), matFrenchFlag);
          bFlag.position.set(0.016, 0.05, -0.02);
          boatGrp.add(hull, cabin, bPole, bFlag);
          group.add(boatGrp);
        });

        // 7. Ba xe tải cơ giới Pháp dọc Đường số 4
        [
          [0.36, -0.11, -1.75], [0.54, -0.07, -1.45], [0.76, -0.06, -1.55]
        ].forEach(([vx, vz, vRot]) => {
          const trkGrp = new THREE.Group();
          trkGrp.position.set(vx, getMapY(vx, vz) + 0.012, vz);
          trkGrp.rotation.y = vRot;
          const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.024, 0.052), matOlive);
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.02), matOlive);
          cab.position.set(0, -0.002, 0.036);
          const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.036, 5), matBrass);
          fPole.position.set(0, 0.028, 0);
          const fBanner = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 0.018), matFrenchFlag);
          fBanner.position.set(0.014, 0.038, 0);
          trkGrp.add(cargo, cab, fPole, fBanner);
          group.add(trkGrp);
        });

        // 8. Cụm cháy nổ & khói đen tại 3 điểm phục kích lớn (Khe Lau, Đoan Hùng, Đèo Bông Lau)
        [
          [-0.36, 0.20], [-0.14, 0.42], [0.35, 0.17]
        ].forEach(([ex, ez]) => {
          const ey = getMapY(ex, ez);
          const fire = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.05, 6), matFlame);
          fire.position.set(ex, ey + 0.025, ez);
          group.add(fire);
          [[0, 0.06, 0, 0.028], [0.02, 0.095, -0.01, 0.034], [0.04, 0.135, -0.02, 0.038]].forEach(([dx, dy, dz, sr]) => {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(sr, 7, 7), matSmoke);
            puff.position.set(ex + dx, ey + dy, ez + dz);
            group.add(puff);
          });
        });

        // 9. Cờ đỏ sao vàng Việt Minh tại các căn cứ & trận địa
        [
          [0.52, -0.64], [0.16, -0.22], [-0.72, -0.02], [-0.52, 0.18],
          [-0.44, 0.34], [-0.16, 0.34], [0.20, 0.08], [0.30, 0.48]
        ].forEach(([fx, fz]) => {
          const fy = getMapY(fx, fz);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.075, 6), matBrass);
          pole.position.set(fx, fy + 0.037, fz);
          const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.034), matVmFlag);
          banner.position.set(fx + 0.026, fy + 0.06, fz);
          group.add(pole, banner);
        });

        // 10. Bảng tên địa danh chữ vàng nền gỗ 2 mặt thuận chiều (nhìn từ phía Bắc hay phía Nam đều đọc đúng chữ)
        [
          ['CAO BẰNG', 0.44, -0.58, 0.24],
          ['BẮC KẠN', 0.10, -0.22, 0.22],
          ['LẠNG SƠN', 0.88, -0.08, 0.22],
          ['Đường số 4', 0.56, -0.15, 0.23],
          ['TUYÊN QUANG', -0.70, 0.02, 0.25],
          ['Khe Lau', -0.36, 0.16, 0.19],
          ['Đèo Bông Lau', 0.34, 0.12, 0.24],
          ['Đoan Hùng', -0.14, 0.38, 0.22],
          ['THÁI NGUYÊN', 0.24, 0.52, 0.25]
        ].forEach(([title, lx, lz, lw]) => {
          const ly = getMapY(lx, lz);
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.055, 6), matBrass);
          pin.position.set(lx, ly + 0.028, lz);
          const lblMat = new THREE.MeshBasicMaterial({ map: getLabelTex(title, '#3c2512', '#c89b44', '#ffe7a6') });
          const lblH = lw * 0.215;
          const lblFront = new THREE.Mesh(new THREE.PlaneGeometry(lw, lblH), lblMat);
          lblFront.position.set(lx, ly + 0.062, lz + 0.0025);
          lblFront.rotation.x = -0.24;
          const lblBack = new THREE.Mesh(new THREE.PlaneGeometry(lw, lblH), lblMat);
          lblBack.position.set(lx, ly + 0.062, lz - 0.0025);
          lblBack.rotation.order = 'YXZ';
          lblBack.rotation.y = Math.PI;
          lblBack.rotation.x = -0.24;
          group.add(pin, lblFront, lblBack);
        });

        // 11. Ba bảng chú thích nổi xanh dương 2 mặt thuận chiều ở 3 mũi tiến công chính
        [
          [['Cánh quân thủy địch', 'theo sông Lô tiến công', 'Tuyên Quang (9/10/1947)'], -0.92, -0.14, 0.13],
          [['Địch nhảy dù xuống', 'Bắc Kạn – Chợ Mới', '(7/10/1947)'], -0.14, -0.45, 0.15],
          [['Cánh quân bộ - cơ giới', 'theo Đường 4 lên Cao Bằng', '& Bắc Kạn (7/10/1947)'], 0.62, -0.31, 0.14]
        ].forEach(([lines, cx, cz, ch]) => {
          const cy = getMapY(cx, cz);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, ch, 6), matBrass);
          stem.position.set(cx, cy + ch / 2, cz);
          const cardMat = new THREE.MeshBasicMaterial({ map: getCalloutTex(lines) });
          const cardFront = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.10), cardMat);
          cardFront.position.set(cx, cy + ch + 0.045, cz + 0.003);
          cardFront.rotation.x = -0.2;
          const cardBack = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.10), cardMat);
          cardBack.position.set(cx, cy + ch + 0.045, cz - 0.003);
          cardBack.rotation.order = 'YXZ';
          cardBack.rotation.y = Math.PI;
          cardBack.rotation.x = -0.2;
          group.add(stem, cardFront, cardBack);
        });

        // 12. Rừng cây mô hình thu nhỏ phủ rải rác trên các sườn núi đá vôi
        const treeGeo = new THREE.ConeGeometry(0.015, 0.042, 6);
        for (let t = 0; t < 85; t++) {
          const tx = -1.04 + ((t * 173 + 29) % 208) / 100;
          const tz = -0.66 + ((t * 131 + 17) % 132) / 100;
          const info = evalTerrain(tx, tz);
          if (info.h > 0.068 && info.riverMask < 0.25 && info.roadMask < 0.25 && !(tx < -0.62 && tz < -0.34)) {
            const tr = new THREE.Mesh(treeGeo, t % 2 === 0 ? matTreeGreen : matTreeLight);
            tr.position.set(tx, tableY + info.h + 0.018, tz);
            group.add(tr);
          }
        }
        break;
      }

      default: {
        // SÁCH "BÌNH DÂN HỌC VỤ", "NHẬT KÝ VƯỜN KHÔNG NHÀ TRỐNG - 1947", BẢNG PHẤN, LỌ MỰC TÍM, BÚT TRE & ĐÈN DẦU THỦY TINH
        const getDeskWoodTex = () => makeCanvasTex('doc_desk_wood_v2', 512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#5c3c22';
          ctx.fillRect(0, 0, w, h);
          for (let p = 0; p < 5; p++) {
            const y = p * (h / 5);
            ctx.fillStyle = p % 2 === 0 ? '#5c3c22' : '#53351d';
            ctx.fillRect(0, y, w, h / 5);
            ctx.fillStyle = 'rgba(22,11,5,0.6)';
            ctx.fillRect(0, y, w, 3);
            for (let g = 0; g < 22; g++) {
              ctx.fillStyle = g % 3 === 0 ? 'rgba(30,14,6,0.22)' : 'rgba(135,92,52,0.12)';
              ctx.fillRect(0, y + 5 + ((g * 11 + p * 7) % 85), w, 1.8);
            }
          }
          // Vết mực đổ nhẹ trên mặt bàn
          const inkStain = ctx.createRadialGradient(w * 0.62, h * 0.8, 3, w * 0.62, h * 0.8, 36);
          inkStain.addColorStop(0, 'rgba(28,16,38,0.45)');
          inkStain.addColorStop(1, 'rgba(28,16,38,0)');
          ctx.fillStyle = inkStain;
          ctx.beginPath();
          ctx.arc(w * 0.62, h * 0.8, 36, 0, Math.PI * 2);
          ctx.fill();
        });

        const getChalkSlateTex = () => makeCanvasTex('doc_chalk_slate_v2', 512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#2d3133';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 65; i++) {
            const px = (i * 107) % w;
            const py = (i * 163) % h;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(220,224,226,0.08)' : 'rgba(25,28,30,0.2)';
            ctx.beginPath();
            ctx.ellipse(px, py, 24, 9, (i * 0.4) % Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        const getAgedDoPaperTex = () => makeCanvasTex('doc_aged_do_paper_v2', 256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#cfb78b';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 120; i++) {
            const px = (i * 149) % w;
            const py = (i * 211) % h;
            const rad = 12 + (i % 20);
            const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
            g.addColorStop(0, i % 3 === 0 ? 'rgba(135,98,56,0.2)' : 'rgba(236,216,178,0.2)');
            g.addColorStop(1, 'rgba(200,170,120,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        const getPaperEdgeStrataTex = () => makeCanvasTex('doc_paper_strata_v2', 256, 64, (ctx, w, h) => {
          ctx.fillStyle = '#b49464';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 4) {
            ctx.fillStyle = y % 8 === 0 ? '#dcc49b' : '#583f22';
            ctx.fillRect(0, y, w, 2);
          }
        });

        const getBinhDanCoverTex = () => makeCanvasTex('doc_binh_dan_cover_v2', 512, 512, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w * 0.45, h * 0.45, 25, w * 0.5, h * 0.5, 340);
          g.addColorStop(0, '#dfd0ab');
          g.addColorStop(0.75, '#ceb485');
          g.addColorStop(1, '#9b7b4c');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 160; i++) {
            ctx.fillStyle = i % 3 === 0 ? 'rgba(98,68,36,0.12)' : 'rgba(246,232,198,0.12)';
            ctx.fillRect((i * 97) % w, (i * 181) % h, 14, 4);
          }
          // Chữ rỗng/đóng khuôn to rõ "BÌNH / DÂN / HỌC / VỤ"
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 84px "Times New Roman", Arial, sans-serif';
          const lines = ['BÌNH', 'DÂN', 'HỌC', 'VỤ'];
          lines.forEach((txt, idx) => {
            const ly = h * (0.21 + idx * 0.195);
            ctx.fillStyle = '#cfc096';
            ctx.fillText(txt, w * 0.52, ly);
            ctx.strokeStyle = '#473623';
            ctx.lineWidth = 4;
            ctx.strokeText(txt, w * 0.52, ly);
          });
        });

        const getNhatKyCoverTex = () => makeCanvasTex('doc_nhat_ky_cover_v2', 512, 512, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w * 0.48, h * 0.42, 30, w * 0.5, h * 0.5, 350);
          g.addColorStop(0, '#d8c39b');
          g.addColorStop(0.7, '#c2a472');
          g.addColorStop(1, '#84633a');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 140; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(85,56,28,0.14)' : 'rgba(235,216,180,0.1)';
            ctx.fillRect((i * 131) % w, (i * 173) % h, 18, 5);
          }
          ctx.fillStyle = '#3c2918';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 48px "Times New Roman", Arial, sans-serif';
          ['NHẬT KÝ', 'VƯỜN KHÔNG', 'NHÀ TRỐNG', '– 1947'].forEach((txt, idx) => {
            ctx.fillText(txt, w * 0.5, h * (0.25 + idx * 0.155));
          });
        });

        const matDeskPlank = new THREE.MeshStandardMaterial({ map: getDeskWoodTex(), roughness: 0.86 });
        const matSlate = new THREE.MeshStandardMaterial({ map: getChalkSlateTex(), roughness: 0.94 });
        const matDoPaper = new THREE.MeshStandardMaterial({ map: getAgedDoPaperTex(), roughness: 0.9, side: THREE.DoubleSide });
        const matStrata = new THREE.MeshStandardMaterial({ map: getPaperEdgeStrataTex(), roughness: 0.9 });
        const matBinhDanCover = new THREE.MeshStandardMaterial({ map: getBinhDanCoverTex(), roughness: 0.86, side: THREE.DoubleSide });
        const matNhatKyCover = new THREE.MeshStandardMaterial({ map: getNhatKyCoverTex(), roughness: 0.88, side: THREE.DoubleSide });
        const matClearGlass = new THREE.MeshStandardMaterial({ color: 0xf4eee4, transparent: true, opacity: 0.34, roughness: 0.08, side: THREE.DoubleSide });
        const matPurpleGlass = new THREE.MeshStandardMaterial({ color: 0x7a5c9e, transparent: true, opacity: 0.58, roughness: 0.14 });
        const matDeepInk = new THREE.MeshStandardMaterial({ color: 0x2a103d, roughness: 0.2 });

        // 1. Mặt bàn gỗ mộc kê hiện vật
        const deskSlab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.042, 0.78), matDeskPlank);
        deskSlab.position.set(0, 0.021, 0);
        group.add(deskSlab);

        // 2. Bảng con viết phấn khung gỗ & viên phấn trắng (sau trái)
        const slateGrp = new THREE.Group();
        slateGrp.position.set(-0.12, 0.056, -0.17);
        slateGrp.rotation.set(0.08, -0.18, 0);
        const slatePanel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.28), matSlate);
        slateGrp.add(slatePanel);
        [-0.148, 0.148].forEach((fz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.024), matWood);
          rail.position.z = fz;
          slateGrp.add(rail);
        });
        [-0.218, 0.218].forEach((fx) => {
          const stile = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.32), matWood);
          stile.position.x = fx;
          slateGrp.add(stile);
        });
        const chalkPiece = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.011, 0.068, 10), matClothWhite);
        chalkPiece.rotation.z = Math.PI / 2;
        chalkPiece.rotation.y = 0.22;
        chalkPiece.position.set(0.08, 0.018, 0.075);
        slateGrp.add(chalkPiece);
        group.add(slateGrp);

        // 3. Lọ mực tím thủy tinh (giữa phải)
        const inkGrp = new THREE.Group();
        inkGrp.position.set(0.11, 0.042, -0.04);
        const inkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.046, 8), matPurpleGlass);
        inkBody.position.y = 0.023;
        const inkLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.022, 8), matDeepInk);
        inkLiquid.position.y = 0.014;
        const inkNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.023, 0.018, 12), matPurpleGlass);
        inkNeck.position.y = 0.054;
        const inkRim = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 14), matPurpleGlass);
        inkRim.rotation.x = Math.PI / 2;
        inkRim.position.y = 0.063;
        inkGrp.add(inkBody, inkLiquid, inkNeck, inkRim);
        group.add(inkGrp);

        // 4. Bút tre chấm mực ngòi sắt (phải trước)
        const penGrp = new THREE.Group();
        penGrp.position.set(0.29, 0.05, 0.09);
        penGrp.rotation.set(Math.PI / 2, 0, 0.72);
        const penShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0085, 0.26, 8), matBamboo);
        const penTipCone = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.007, 0.032, 8), matDarkWood);
        penTipCone.position.y = -0.146;
        const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.026, 4), matGunMetal);
        penNib.rotation.x = Math.PI;
        penNib.position.y = -0.172;
        penGrp.add(penShaft, penTipCone, penNib);
        group.add(penGrp);

        // 5. Đèn dầu thủy tinh cổ cháy sáng + chóa phản quang bằng đồng (sau phải)
        const oilLampGrp = new THREE.Group();
        oilLampGrp.position.set(0.29, 0.042, -0.16);
        const lampBasePts = [
          new THREE.Vector2(0.072, 0),
          new THREE.Vector2(0.064, 0.018),
          new THREE.Vector2(0.052, 0.038),
          new THREE.Vector2(0.042, 0.052)
        ];
        const lampBrassBase = new THREE.Mesh(new THREE.LatheGeometry(lampBasePts, 20), matBrass);
        const oilBowlPts = [
          new THREE.Vector2(0.042, 0.05),
          new THREE.Vector2(0.078, 0.078),
          new THREE.Vector2(0.072, 0.115),
          new THREE.Vector2(0.046, 0.14)
        ];
        const oilGlassBowl = new THREE.Mesh(new THREE.LatheGeometry(oilBowlPts, 20), matClearGlass);
        const keroseneFill = new THREE.Mesh(
          new THREE.CylinderGeometry(0.064, 0.052, 0.048, 16),
          new THREE.MeshStandardMaterial({ color: 0xc88424, transparent: true, opacity: 0.65, roughness: 0.2 })
        );
        keroseneFill.position.y = 0.082;
        const burnerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.036, 16), matBrass);
        burnerCollar.position.y = 0.155;
        const wickStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.038, 8), matBrass);
        wickStem.rotation.z = Math.PI / 2;
        wickStem.position.set(0.052, 0.158, 0);
        const wickWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), matBrass);
        wickWheel.rotation.z = Math.PI / 2;
        wickWheel.position.set(0.071, 0.158, 0);

        const chimneyPts = [
          new THREE.Vector2(0.036, 0.172),
          new THREE.Vector2(0.062, 0.225),
          new THREE.Vector2(0.046, 0.285),
          new THREE.Vector2(0.028, 0.345),
          new THREE.Vector2(0.032, 0.39)
        ];
        const chimney = new THREE.Mesh(new THREE.LatheGeometry(chimneyPts, 24), matClearGlass);

        const reflectorDish = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.01, 20), matBrass);
        reflectorDish.rotation.x = Math.PI / 2;
        reflectorDish.rotation.z = -0.35;
        reflectorDish.position.set(0.05, 0.22, -0.052);

        const flameCore = new THREE.Mesh(
          new THREE.ConeGeometry(0.011, 0.034, 10),
          new THREE.MeshBasicMaterial({ color: 0xffe48c })
        );
        flameCore.position.y = 0.22;
        const flameGlow = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.45 })
        );
        flameGlow.position.y = 0.22;
        const lampLight = new THREE.PointLight(0xffb44c, 0.45, 0.95);
        lampLight.position.y = 0.24;

        oilLampGrp.add(lampBrassBase, oilGlassBowl, keroseneFill, burnerCollar, wickStem, wickWheel, chimney, reflectorDish, flameCore, flameGlow, lampLight);
        group.add(oilLampGrp);

        // 6. Quyển Nhật ký mở đôi "NHẬT KÝ VƯỜN KHÔNG NHÀ TRỐNG - 1947" (giữa - phải)
        const diaryGrp = new THREE.Group();
        diaryGrp.position.set(0.11, 0.042, 0.16);
        diaryGrp.rotation.y = 0.2;

        const diaryLeftOpen = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.29), matDoPaper);
        diaryLeftOpen.position.set(-0.11, 0.008, 0);
        diaryLeftOpen.rotation.z = -0.03;

        const diaryBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, 0.3), matStrata);
        diaryBlock.position.set(0.09, 0.019, 0);

        const diaryCoverGeo = new THREE.PlaneGeometry(0.244, 0.304, 10, 10);
        const dcPos = diaryCoverGeo.attributes.position;
        for (let i = 0; i < dcPos.count; i++) {
          const cx = dcPos.getX(i), cy = dcPos.getY(i);
          dcPos.setZ(i, Math.max(0, (cx + 0.04) * (-cy + 0.05)) * 0.18);
        }
        diaryCoverGeo.computeVertexNormals();
        const diaryCover = new THREE.Mesh(diaryCoverGeo, matNhatKyCover);
        diaryCover.rotation.x = -Math.PI / 2;
        diaryCover.position.set(0.09, 0.04, 0);
        diaryGrp.add(diaryLeftOpen, diaryBlock, diaryCover);
        group.add(diaryGrp);

        // 7. Quyển sách "BÌNH DÂN HỌC VỤ" giấy dó khâu gáy (chồng lệch trên bên trái)
        const primerGrp = new THREE.Group();
        primerGrp.position.set(-0.18, 0.058, 0.09);
        primerGrp.rotation.y = -0.1;

        const primerLeftLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.01, 0.265), matDoPaper);
        primerLeftLeaf.position.set(-0.18, 0.004, 0);
        primerLeftLeaf.rotation.z = 0.07;

        const primerPages = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.048, 0.28), matStrata);
        primerPages.position.set(0, 0.024, 0);

        const primerTopGeo = new THREE.PlaneGeometry(0.234, 0.284, 10, 10);
        const tpPos = primerTopGeo.attributes.position;
        for (let i = 0; i < tpPos.count; i++) {
          const tx = tpPos.getX(i), ty = tpPos.getY(i);
          tpPos.setZ(i, Math.max(0, (tx + 0.05) * (-ty + 0.05)) * 0.24);
        }
        primerTopGeo.computeVertexNormals();
        const primerTopCover = new THREE.Mesh(primerTopGeo, matBinhDanCover);
        primerTopCover.rotation.x = -Math.PI / 2;
        primerTopCover.position.set(0, 0.05, 0);

        // 4 mũi chỉ thừng khâu gáy sách
        [-0.095, -0.032, 0.032, 0.095].forEach((sz) => {
          const stitch = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12), matDarkWood);
          stitch.position.set(-0.112, 0.034, sz);
          primerGrp.add(stitch);
        });
        primerGrp.add(primerLeftLeaf, primerPages, primerTopCover);
        group.add(primerGrp);
        break;
      }
    }

    return group;
  }

  global.VietBacArtifacts3D = {
    buildArtifactMesh
  };
})(window);
