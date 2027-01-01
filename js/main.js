(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = new global.MuseumStore();
    const cinema = new global.CinemaEngine(
      global.VietBacData.CINEMA_VIDEO_CONFIG
    );

    const workspaceEl = document.querySelector('.workspace');
    const roomPillsEl = document.getElementById('room-pills');
    const fsRoomPillsEl = document.getElementById('fs-room-pills');
    const currentRoomLabelEl = document.getElementById('current-room-label');
    const hudTitleEl = document.getElementById('hud-room-title');
    const hudDescEl = document.getElementById('hud-room-desc');
    const hoverTooltipEl = document.getElementById('hover-tooltip');
    const minimapCanvas = document.getElementById('minimap-canvas');
    const minimapCoordsEl = document.getElementById('minimap-coords');

    let ambientAudioCtx = null;
    let ambientGain = null;
    let ambientPlaying = false;
    let preview3dState = null;
    let isSimulatedFullscreen = false;
    let cinemaHudCollapsed = window.innerWidth <= 820 || window.innerHeight <= 540;

    // Khóa vĩnh viễn ở chế độ Khách tham quan chỉ xem và chặn kéo-thả ngoài
    workspaceEl.setAttribute('data-view-mode', 'walk');
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => e.preventDefault());

    function showToast(msg) {
      const box = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 2800);
    }

    // ===== KHỞI TẠO ENGINE 3D & EDITOR 2D =====
    const engine3d = new global.MuseumEngine3D(
      document.getElementById('museum-3d-canvas'),
      document.getElementById('museum-fallback-canvas'),
      store,
      cinema,
      {
        onRoomChange: (room) => updateActiveRoomUI(room),
        onHoverItem: (label) => {
          if (label) {
            hoverTooltipEl.textContent = label.includes('Nhấp') ? label : label + ' (Nhấp để xem)';
            hoverTooltipEl.classList.remove('hidden');
          } else {
            hoverTooltipEl.classList.add('hidden');
          }
        },
        onInspectItem: (itemId) => openItemInspection(itemId),
        onSeatChange: (seat) => updateSeatButtonUI(seat),
        onCameraModeChange: (mode) => updateCameraModeUI(mode)
      }
    );

    function updateCameraModeUI(mode) {
      document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.cam === mode);
      });
      const hintEl = document.getElementById('controls-hint');
      if (hintEl) {
        if (mode === 'iso' || mode === 'top') {
          hintEl.innerHTML =
            '<span><b>W A S D</b>: Di chuyển góc nhìn qua các không gian</span><span><b>Kéo chuột</b>: Xoay 360°</span><span><b>Cuộn chuột</b>: Phóng to / Thu nhỏ</span><span><b>Nhấp hiện vật</b>: Xem &amp; Xoay 3D</span>';
        } else {
          hintEl.innerHTML =
            '<span><b>W A S D</b>: Di chuyển</span><span><b>Kéo chuột</b>: Xoay góc nhìn</span><span><b>V</b>: Đổi góc nhìn</span><span><b>Nhấp hiện vật</b>: Xem &amp; Xoay 3D</span>';
        }
      }
    }

    document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        engine3d.setCameraMode(btn.dataset.cam);
      });
    });

    document.getElementById('btn-cycle-room-angle').addEventListener('click', () => {
      engine3d.cycleRoomPresetAngle();
      showToast('Đã chuyển sang góc quan sát mới trong phòng');
    });

    // ===== ĐỒNG BỘ DỮ LIỆU & CHỌN PHÒNG =====
    let rebuildQueued = false;
    store.subscribe(() => {
      renderRoomPills();
      if (!rebuildQueued) {
        rebuildQueued = true;
        requestAnimationFrame(() => {
          rebuildQueued = false;
          engine3d.rebuildScene();
        });
      }
    });

    function isNativeFullscreenActive() {
      return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    }

    function isMuseumFullscreen() {
      return Boolean(isSimulatedFullscreen || isNativeFullscreenActive());
    }

    function scheduleViewportResize() {
      engine3d.resize();
      setTimeout(() => engine3d.resize(), 80);
      setTimeout(() => engine3d.resize(), 260);
    }

    function syncCinemaHudVisibility() {
      const inCinema = engine3d.currentRoomId === 'room-cinema';
      const cinemaHud = document.getElementById('cinema-hud');
      const openPill = document.getElementById('btn-cinema-hud-open');
      const fsToggle = document.getElementById('btn-fs-cinema-toggle');

      if (cinemaHud) {
        cinemaHud.classList.toggle('hidden', !inCinema || cinemaHudCollapsed);
      }
      if (openPill) {
        const showPill = inCinema && cinemaHudCollapsed && !isMuseumFullscreen();
        openPill.classList.toggle('hidden', !showPill);
      }
      if (fsToggle) {
        fsToggle.classList.toggle('hidden', !inCinema || !isMuseumFullscreen());
        fsToggle.classList.toggle('primary', !cinemaHudCollapsed);
        fsToggle.textContent = cinemaHudCollapsed ? '🎬 Mở rạp phim' : '🎬 Ẩn bảng phim';
      }
    }

    function applyFullscreenUI(active) {
      document.body.classList.toggle('museum-fullscreen', active);
      const fsActions = document.getElementById('fs-top-actions');
      if (fsActions) fsActions.classList.toggle('hidden', !active);
      const topBtn = document.getElementById('btn-museum-fullscreen');
      if (topBtn) {
        topBtn.textContent = active ? '✕ Thu nhỏ' : '⛶ Toàn màn hình';
      }
      syncCinemaHudVisibility();
      scheduleViewportResize();
    }

    function enterMuseumFullscreen() {
      isSimulatedFullscreen = true;
      if (window.innerWidth <= 920 || window.innerHeight <= 560) {
        cinemaHudCollapsed = true;
      }
      applyFullscreenUI(true);

      const target = document.documentElement;
      const req = target.requestFullscreen || target.webkitRequestFullscreen;
      if (typeof req === 'function') {
        try {
          const p = req.call(target);
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              // Giữ nguyên chế độ toàn màn hình CSS (hữu ích trên iPhone Safari / trình duyệt nhúng)
            });
          }
        } catch (_) {}
      }
      showToast('Đã bật chế độ Toàn màn hình — Bấm "✕ Thoát toàn màn hình" khi xem xong');
    }

    function exitMuseumFullscreen() {
      isSimulatedFullscreen = false;
      if (isNativeFullscreenActive()) {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          try {
            const p = exitFn.call(document);
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (_) {}
        }
      }
      applyFullscreenUI(false);
    }

    function toggleMuseumFullscreen() {
      if (isMuseumFullscreen()) exitMuseumFullscreen();
      else enterMuseumFullscreen();
    }

    const handleNativeFullscreenChange = () => {
      if (!isNativeFullscreenActive() && isSimulatedFullscreen) {
        isSimulatedFullscreen = false;
        applyFullscreenUI(false);
      } else if (isNativeFullscreenActive()) {
        isSimulatedFullscreen = true;
        applyFullscreenUI(true);
      }
    };
    document.addEventListener('fullscreenchange', handleNativeFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleNativeFullscreenChange);

    document.getElementById('btn-museum-fullscreen')?.addEventListener('click', toggleMuseumFullscreen);
    document.getElementById('btn-cam-fullscreen')?.addEventListener('click', enterMuseumFullscreen);
    document.getElementById('btn-exit-museum-fullscreen')?.addEventListener('click', exitMuseumFullscreen);

    document.getElementById('btn-cinema-hud-min')?.addEventListener('click', () => {
      cinemaHudCollapsed = true;
      syncCinemaHudVisibility();
    });
    document.getElementById('btn-cinema-hud-open')?.addEventListener('click', () => {
      cinemaHudCollapsed = false;
      syncCinemaHudVisibility();
    });
    document.getElementById('btn-fs-cinema-toggle')?.addEventListener('click', () => {
      cinemaHudCollapsed = !cinemaHudCollapsed;
      syncCinemaHudVisibility();
    });

    function updateActiveRoomUI(room) {
      if (!room) return;
      currentRoomLabelEl.textContent = `${room.code}: ${room.name}`;
      hudTitleEl.textContent = `${room.code} — ${room.name}`;
      hudDescEl.textContent = room.subtitle;

      syncCinemaHudVisibility();
      renderRoomPills();
    }

    function renderRoomPills() {
      const activeId = engine3d.currentRoomId;
      [roomPillsEl, fsRoomPillsEl].forEach((container) => {
        if (!container) return;
        container.innerHTML = '';
        store.state.rooms.forEach((room) => {
          const btn = document.createElement('button');
          btn.className = 'room-pill' + (room.id === activeId ? ' active' : '');
          btn.textContent = room.shortName;
          btn.title = room.subtitle;
          btn.addEventListener('click', () => {
            engine3d.teleportToRoom(room.id);
            updateActiveRoomUI(room);
          });
          container.appendChild(btn);
        });
      });
    }

    // ===== MODAL XEM CHI TIẾT HIỆN VẬT & MÔ HÌNH 3D XOAY =====
    function openItemInspection(itemId) {
      const item = store.state.items.find((i) => i.id === itemId);
      if (!item) return;

      if (item.type === 'cinema_screen') {
        openTheaterModal();
        return;
      }

      if (item.type === 'cinema_row' || item.type === 'bench') {
        if (engine3d.player.seatedItemId === item.id) {
          engine3d.standUp();
          showToast('Đã đứng dậy khỏi ghế');
        } else {
          engine3d.sitOnSeat(item.id);
          if (item.type === 'cinema_row' && !cinema.isPlaying) {
            cinema.togglePlay();
          }
          showToast(`Đang ngồi tại ${item.title} — Nhấn Space hoặc W để đứng dậy`);
        }
        return;
      }

      // Dừng ngay thuyết minh của hiện vật trước khi chuyển sang hiện vật mới
      if (global.VietBacSpeech) global.VietBacSpeech.stop();

      const room = store.state.rooms.find((r) => r.id === item.roomId);
      document.getElementById('modal-art-title').textContent = item.title;
      document.getElementById('modal-art-year').textContent = item.year || '1947';
      document.getElementById('modal-art-room').textContent = room ? room.shortName : 'Bảo tàng';
      document.getElementById('modal-art-category').textContent = item.categoryLabel || 'Hiện vật lịch sử';
      document.getElementById('modal-art-desc').textContent = item.desc || 'Hiện vật trưng bày tại Bảo tàng Số Việt Bắc.';
      document.getElementById('modal-art-material').textContent = item.material || 'Tư liệu lịch sử';
      document.getElementById('modal-art-origin').textContent = item.origin || 'Chiến khu Việt Bắc';
      document.getElementById('modal-art-significance').textContent =
        item.significance || 'Góp phần tái hiện lịch sử Căn cứ địa & Chiến dịch Việt Bắc 1947.';

      const previewCanvas = document.getElementById('artifact-preview-canvas');
      const previewImg = document.getElementById('artifact-preview-img');
      const captionEl = document.getElementById('artifact-visual-caption');
      const flatBtn = document.getElementById('btn-art-flat-toggle');

      let flatIdx = -1; // -1: 3D, >=0: ảnh phẳng trong imgList
      const imgList = Array.isArray(item.images) && item.images.length ? item.images : item.image ? [item.image] : [];
      const set3DBtnsVisible = (vis) => {
        ['btn-art-autorotate', 'btn-art-zoom-in', 'btn-art-zoom-out', 'btn-art-reset-view'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', !vis);
        });
      };
      const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      const show3DView = () => {
        flatIdx = -1;
        previewImg.classList.add('hidden');
        previewCanvas.classList.remove('hidden');
        set3DBtnsVisible(true);
        captionEl.textContent = isCoarsePointer
          ? 'Vuốt để xoay 360° mọi hướng • Chụm 2 ngón hoặc bấm +/− để phóng to/thu nhỏ'
          : 'Kéo chuột để xoay 360° mọi hướng • Cuộn chuột để phóng to/thu nhỏ';
        if (flatBtn) flatBtn.textContent = imgList.length > 1 ? `🖼️ Ảnh gốc (1/${imgList.length})` : '🖼️ Ảnh phẳng';
        startArtifactPreview3D(previewCanvas, item);
      };

      const showFlatImage = (idx = 0) => {
        flatIdx = idx;
        previewCanvas.classList.add('hidden');
        previewImg.classList.remove('hidden');
        set3DBtnsVisible(false);
        previewImg.src = imgList[idx];
        captionEl.textContent =
          imgList.length > 1
            ? `Ảnh tư liệu gốc (${idx + 1}/${imgList.length})`
            : 'Ảnh tư liệu độ phân giải cao';
        if (flatBtn) {
          if (idx + 1 < imgList.length) {
            flatBtn.textContent = `🖼️ Ảnh tiếp (${idx + 2}/${imgList.length})`;
          } else {
            flatBtn.textContent = '📐 Xoay 3D';
          }
        }
      };

      if (flatBtn) {
        if (imgList.length && global.THREE) {
          flatBtn.classList.remove('hidden');
          flatBtn.onclick = () => {
            if (flatIdx < 0) showFlatImage(0);
            else if (flatIdx + 1 < imgList.length) showFlatImage(flatIdx + 1);
            else show3DView();
          };
        } else {
          flatBtn.classList.add('hidden');
        }
      }

      if (!global.THREE && imgList.length) {
        showFlatImage(0);
      } else {
        show3DView();
      }

      const speakBtn = document.getElementById('btn-speak-artifact');
      const getSpeakBtnIdleLabel = () => {
        const voiceLabel = global.VietBacSpeech ? global.VietBacSpeech.getVoiceDisplayName(item.id) : 'Giọng nữ';
        return `🔊 Nghe thuyết minh (${voiceLabel})`;
      };
      speakBtn.textContent = getSpeakBtnIdleLabel();
      speakBtn.classList.add('primary');
      speakBtn.onclick = () => {
        if (!global.VietBacSpeech) return;
        if (global.VietBacSpeech.isSpeaking()) {
          global.VietBacSpeech.stop();
          speakBtn.textContent = getSpeakBtnIdleLabel();
          return;
        }
        const text = `${item.title}. Niên đại: ${item.year || '1947'}. Nguồn gốc: ${item.origin || 'Chiến khu Việt Bắc'}. ${item.desc} ${item.significance ? 'Giá trị lịch sử: ' + item.significance : ''}`;
        speakBtn.textContent = '⏹ Dừng thuyết minh';
        global.VietBacSpeech.speakFluent(text, {
          audioId: item.id,
          audioSrc: item.audio,
          rate: 0.92,
          pitch: 1.08,
          onStart: (kind) => {
            const label = kind === 'folder' ? 'File Audio - Giọng nữ' : global.VietBacSpeech.getVoiceDisplayName(item.id);
            showToast(`Đang phát thuyết minh (${label})...`);
          },
          onDone: () => {
            speakBtn.textContent = getSpeakBtnIdleLabel();
          }
        });
      };

      document.getElementById('artifact-modal').classList.remove('hidden');
    }

    function ensureArtifactPreviewInitialized(canvas) {
      if (preview3dState || !global.THREE) return;
      const THREE = global.THREE;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.outputEncoding = THREE.sRGBEncoding;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, canvas.width / canvas.height, 0.1, 30);
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const keyLight = new THREE.DirectionalLight(0xffe7bd, 1.25);
      keyLight.position.set(2.5, 4, 3);
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0x9fc8ff, 0.45);
      rimLight.position.set(-3, 2, -2);
      scene.add(rimLight);
      const holder = new THREE.Group();
      scene.add(holder);

      preview3dState = {
        renderer,
        scene,
        camera,
        holder,
        texLoader: new THREE.TextureLoader(),
        rotY: 0.45,
        rotX: 0.22,
        zoom: 2.1,
        autoRotate: true,
        dragging: false,
        lastX: 0,
        lastY: 0
      };

      const previewPointers = new Map();
      let previewPinchDist = 0;

      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

      canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.pointerType !== 'mouse') e.preventDefault();
        previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        preview3dState.dragging = true;
        preview3dState.lastX = e.clientX;
        preview3dState.lastY = e.clientY;
        if (previewPointers.size === 2) {
          const pts = Array.from(previewPointers.values());
          previewPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {
          // bỏ qua nếu trình duyệt không cho capture
        }
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!previewPointers.has(e.pointerId)) return;
        previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (previewPointers.size >= 2) {
          const pts = Array.from(previewPointers.values());
          const newDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (previewPinchDist > 0) {
            preview3dState.zoom = Math.max(1.05, Math.min(4.2, preview3dState.zoom + (previewPinchDist - newDist) * 0.008));
          }
          previewPinchDist = newDist;
          return;
        }

        if (!preview3dState.dragging) return;
        const dx = e.clientX - preview3dState.lastX;
        const dy = e.clientY - preview3dState.lastY;
        preview3dState.lastX = e.clientX;
        preview3dState.lastY = e.clientY;
        preview3dState.rotY += dx * 0.012;
        preview3dState.rotX = Math.max(-1.35, Math.min(1.35, preview3dState.rotX + dy * 0.012));
        // Tự động tạm dừng tự xoay khi người dùng chủ động xoay góc theo ý muốn
        if (preview3dState.autoRotate) {
          preview3dState.autoRotate = false;
          const btn = document.getElementById('btn-art-autorotate');
          if (btn) btn.classList.remove('active');
        }
      });

      const endDrag = (e) => {
        if (e && previewPointers.has(e.pointerId)) {
          previewPointers.delete(e.pointerId);
        }
        if (previewPointers.size === 1) {
          const remaining = Array.from(previewPointers.values())[0];
          preview3dState.lastX = remaining.x;
          preview3dState.lastY = remaining.y;
          previewPinchDist = 0;
        } else if (previewPointers.size === 0) {
          if (preview3dState) preview3dState.dragging = false;
          previewPinchDist = 0;
        }
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);

      canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          preview3dState.zoom = Math.max(1.05, Math.min(4.2, preview3dState.zoom + e.deltaY * 0.002));
        },
        { passive: false }
      );

      document.getElementById('btn-art-autorotate').onclick = (e) => {
        preview3dState.autoRotate = !preview3dState.autoRotate;
        e.currentTarget.classList.toggle('active', preview3dState.autoRotate);
      };
      document.getElementById('btn-art-zoom-in').onclick = () => {
        preview3dState.zoom = Math.max(1.05, preview3dState.zoom - 0.25);
      };
      document.getElementById('btn-art-zoom-out').onclick = () => {
        preview3dState.zoom = Math.min(4.2, preview3dState.zoom + 0.25);
      };
      document.getElementById('btn-art-reset-view').onclick = () => {
        const dv = preview3dState.defaultView || { rotY: 0.45, rotX: 0.22, zoom: 2.1 };
        preview3dState.rotY = dv.rotY;
        preview3dState.rotX = dv.rotX;
        preview3dState.zoom = dv.zoom;
      };
    }

    function startArtifactPreview3D(canvas, item) {
      if (!global.THREE) return;
      const THREE = global.THREE;
      ensureArtifactPreviewInitialized(canvas);

      const { holder } = preview3dState;
      while (holder.children.length > 0) holder.remove(holder.children[0]);

      preview3dState.rotY =
        item.type === 'wall_art'
          ? 0
          : item.model === 'map_table'
            ? 0.06
            : ['drum', 'parachute', 'supply'].includes(item.model)
              ? 0.08
              : item.model === 'document'
                ? 0.12
                : item.model === 'hut'
                  ? 0.28
                  : ['mu_nan', 'lantern', 'radio', 'boat', 'medal', 'compass'].includes(item.model)
                    ? 0.2
                    : ['bazooka', 'rifle', 'press'].includes(item.model)
                      ? 0.38
                      : 0.45;
      preview3dState.rotX =
        item.type === 'wall_art'
          ? 0.05
          : item.model === 'map_table'
            ? 0.42
            : ['medal', 'compass'].includes(item.model)
              ? 0.56
              : ['boat', 'document'].includes(item.model)
                ? 0.34
                : ['hut', 'bazooka', 'rifle', 'press', 'radio', 'parachute', 'supply'].includes(item.model)
                  ? 0.2
                  : ['mu_nan', 'lantern', 'drum'].includes(item.model)
                    ? 0.1
                    : 0.22;
      preview3dState.zoom =
        item.type === 'map_table'
          ? 2.52
          : item.model === 'drum'
            ? 2.42
            : item.model === 'hut'
              ? 2.25
              : item.model === 'supply'
                ? 2.08
                : ['boat', 'parachute'].includes(item.model)
                  ? 1.92
                  : ['mu_nan', 'medal', 'compass'].includes(item.model)
                    ? 1.48
                    : item.model === 'press'
                      ? 1.55
                      : ['lantern', 'radio', 'document'].includes(item.model)
                        ? 1.66
                        : ['bazooka', 'rifle'].includes(item.model)
                          ? 1.72
                          : 2.05;
      preview3dState.defaultView = {
        rotY: preview3dState.rotY,
        rotX: preview3dState.rotX,
        zoom: preview3dState.zoom
      };

      if (item.type === 'wall_art') {
        const frameGrp = new THREE.Group();
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 1.05, 0.07),
          new THREE.MeshStandardMaterial({ color: 0xd0a74d, roughness: 0.3, metalness: 0.85 })
        );
        const back = new THREE.Mesh(
          new THREE.BoxGeometry(1.68, 0.98, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.8 })
        );
        back.position.z = -0.025;
        const artMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        if (item.image) {
          const tex = preview3dState.texLoader.load(item.image);
          tex.encoding = THREE.sRGBEncoding;
          artMat.map = tex;
        }
        const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.92), artMat);
        artPlane.position.z = 0.038;
        frameGrp.add(frame, back, artPlane);
        holder.add(frameGrp);
        return;
      }

      const mesh = global.VietBacArtifacts3D.buildArtifactMesh(
        item.model || 'document',
        item.image,
        preview3dState.texLoader
      );
      if (mesh) {
        if (item.model === 'map_table') {
          mesh.scale.set(0.62, 0.62, 0.62);
          mesh.position.y = -0.46;
        } else if (item.model === 'drum') {
          mesh.scale.set(0.86, 0.86, 0.86);
          mesh.position.y = -0.66;
        } else if (item.model === 'supply') {
          mesh.position.y = -0.44;
        } else if (item.model === 'parachute') {
          mesh.position.y = -0.3;
        } else if (item.model === 'document') {
          mesh.position.y = -0.18;
        } else {
          mesh.position.y = -0.25;
        }
        holder.add(mesh);
      }
    }

    function closeArtifactModal() {
      document.getElementById('artifact-modal').classList.add('hidden');
      if (global.VietBacSpeech) global.VietBacSpeech.stop();
    }
    document.getElementById('btn-close-artifact').onclick = closeArtifactModal;

    // ===== PHÒNG CHIẾU PHIM & MODAL RẠP TOÀN MÀN HÌNH =====
    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    }

    function renderCinemaControls() {
      const miniWrap = document.getElementById('cinema-chapters-mini');
      const modalWrap = document.getElementById('theater-chapters-bar');
      miniWrap.innerHTML = '';
      modalWrap.innerHTML = '';

      const segments = (cinema.videoConfig && Array.isArray(cinema.videoConfig.segments) && cinema.videoConfig.segments) || [];

      segments.forEach((entry, idx) => {
        const b1 = document.createElement('button');
        b1.className = 'chapter-chip';
        b1.textContent = entry.chip;
        b1.onclick = () => {
          cinema.jumpToSegment(idx);
          if (!cinema.isPlaying) cinema.togglePlay();
        };
        miniWrap.appendChild(b1);

        const b2 = b1.cloneNode(true);
        b2.onclick = b1.onclick;
        modalWrap.appendChild(b2);
      });
    }

    cinema.onUpdateUI = () => {
      const info = cinema.getActiveDisplayInfo();
      const pct = info.duration > 0 ? (info.currentTime / info.duration) * 100 : 0;
      const timeTxt = `${formatTime(info.currentTime)} / ${formatTime(info.duration)}`;

      document.getElementById('cinema-hud-chapter-title').textContent = info.title;
      document.getElementById('cinema-scrubber').value = pct;
      document.getElementById('cinema-time-label').textContent = timeTxt;
      document.getElementById('btn-cinema-play').textContent = cinema.isPlaying ? '❚❚ Tạm dừng' : '▶ Phát phim';

      document.getElementById('theater-scrubber').value = pct;
      document.getElementById('theater-time').textContent = timeTxt;
      document.getElementById('btn-theater-play').textContent = cinema.isPlaying ? '❚❚ Tạm dừng' : '▶ Phát phim';

      document.querySelectorAll('#cinema-chapters-mini .chapter-chip').forEach((c, idx) => {
        c.classList.toggle('active', idx === info.index);
      });
      document.querySelectorAll('#theater-chapters-bar .chapter-chip').forEach((c, idx) => {
        c.classList.toggle('active', idx === info.index);
      });
      syncNarrationButtonsUI();
    };

    document.getElementById('btn-cinema-play').onclick = () => cinema.togglePlay();
    document.getElementById('btn-theater-play').onclick = () => cinema.togglePlay();
    document.getElementById('cinema-scrubber').oninput = (e) => cinema.seekPercent(parseFloat(e.target.value));
    document.getElementById('theater-scrubber').oninput = (e) => cinema.seekPercent(parseFloat(e.target.value));

    function updateSeatButtonUI(seat) {
      const btn = document.getElementById('btn-cinema-sit');
      if (btn) {
        if (seat && seat.type === 'cinema_row') {
          btn.textContent = '🧍 Đứng dậy (Space)';
          btn.classList.add('primary');
        } else {
          btn.textContent = '💺 Ngồi xem phim';
          btn.classList.remove('primary');
        }
      }
      const pill = document.getElementById('seat-status-pill');
      const pillTxt = document.getElementById('seat-status-text');
      if (pill && pillTxt) {
        if (seat) {
          pillTxt.textContent = `🪑 Đang ngồi: ${seat.title}`;
          pill.classList.remove('hidden');
        } else {
          pill.classList.add('hidden');
        }
      }
    }

    const standUpPillBtn = document.getElementById('btn-stand-up-pill');
    if (standUpPillBtn) {
      standUpPillBtn.onclick = () => {
        engine3d.standUp();
        showToast('Đã đứng dậy khỏi ghế');
      };
    }

    function syncNarrationButtonsUI() {
      const on = cinema.isSoundEnabled();
      const label = on ? '🔊 Âm thanh phim: Bật' : '🔇 Âm thanh phim: Tắt';
      const b1 = document.getElementById('btn-cinema-narrate');
      const b2 = document.getElementById('btn-theater-narrate');
      [b1, b2].forEach((b) => {
        if (!b) return;
        b.textContent = label;
        b.classList.toggle('primary', on);
      });
    }

    document.getElementById('btn-cinema-sit').onclick = () => {
      if (engine3d.player.seatedItemId) {
        engine3d.standUp();
        showToast('Đã đứng dậy khỏi ghế rạp');
      } else {
        const rows = store.state.items.filter((i) => i.type === 'cinema_row');
        const midRow = [...rows].sort((a, b) => Math.hypot(a.x, a.z - 10.5) - Math.hypot(b.x, b.z - 10.5))[0];
        if (midRow && engine3d.sitOnSeat(midRow.id)) {
          if (!cinema.isPlaying) cinema.togglePlay();
          showToast(`Đã ngồi xuống ${midRow.title} — Nhấn Space hoặc W để đứng dậy`);
        }
      }
    };

    document.getElementById('btn-cinema-narrate').onclick = () => {
      cinema.toggleNarration();
      syncNarrationButtonsUI();
    };

    document.getElementById('btn-theater-narrate').onclick = () => {
      cinema.toggleNarration();
      syncNarrationButtonsUI();
    };

    function openTheaterModal() {
      cinema.mirrorCanvas = document.getElementById('theater-mirror-canvas');
      document.getElementById('theater-modal').classList.remove('hidden');
      if (!cinema.isPlaying) cinema.togglePlay();
      cinema.onUpdateUI();
    }

    document.getElementById('btn-cinema-theater').onclick = openTheaterModal;
    document.getElementById('btn-close-theater').onclick = () => {
      cinema.mirrorCanvas = null;
      document.getElementById('theater-modal').classList.add('hidden');
    };

    // ===== ÂM THANH NỀN CHIẾN KHU TỔNG HỢP (WEB AUDIO) =====
    document.getElementById('btn-audio-ambient').onclick = (e) => {
      if (!ambientPlaying) {
        try {
          ambientAudioCtx = ambientAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
          if (ambientAudioCtx.state === 'suspended') ambientAudioCtx.resume();
          const osc1 = ambientAudioCtx.createOscillator();
          const osc2 = ambientAudioCtx.createOscillator();
          const filter = ambientAudioCtx.createBiquadFilter();
          ambientGain = ambientAudioCtx.createGain();
          osc1.type = 'sine';
          osc1.frequency.value = 110;
          osc2.type = 'triangle';
          osc2.frequency.value = 164.81;
          filter.type = 'lowpass';
          filter.frequency.value = 320;
          ambientGain.gain.value = 0.035;
          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(ambientGain);
          ambientGain.connect(ambientAudioCtx.destination);
          osc1.start();
          osc2.start();
          ambientPlaying = true;
          e.target.textContent = '🔊 Âm thanh: Bật';
          e.target.classList.add('primary');
          showToast('Đã bật âm thanh không gian bảo tàng');
        } catch (err) {
          showToast('Không thể khởi tạo âm thanh.');
        }
      } else {
        if (ambientGain) ambientGain.gain.value = 0;
        ambientPlaying = false;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        e.target.textContent = '🔇 Âm thanh';
        e.target.classList.remove('primary');
      }
    };

    // ===== HƯỚNG DẪN =====
    document.getElementById('btn-help').onclick = () => document.getElementById('help-modal').classList.remove('hidden');
    document.getElementById('btn-close-help').onclick = () => document.getElementById('help-modal').classList.add('hidden');

    // Điều khiển phím D-pad màn hình (hỗ trợ nhấn giữ touchstart/touchend & pointer trên mobile)
    const navPadEl = document.querySelector('.nav-pad');
    if (navPadEl) {
      navPadEl.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    const padResetters = [];
    const resetAllMovePads = () => padResetters.forEach((fn) => fn());
    window.addEventListener('blur', resetAllMovePads);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetAllMovePads();
    });

    document.querySelectorAll('.pad-btn').forEach((btn) => {
      const dir = btn.dataset.move;
      btn.addEventListener('contextmenu', (e) => e.preventDefault());

      if (dir === 'interact') {
        const doInteract = () => {
          const targetId =
            engine3d.hoveredItemId ||
            (engine3d.pickItemAtScreenCenter && engine3d.pickItemAtScreenCenter());
          if (targetId) openItemInspection(targetId);
          else if (engine3d.currentRoomId === 'room-cinema') openTheaterModal();
          else showToast('Hãy hướng về phía hiện vật hoặc màn ảnh rồi chạm vào.');
        };

        let interactActiveId = null;
        let interactTouching = false;
        let lastInteractAt = 0;
        const triggerOnce = () => {
          const now = Date.now();
          if (now - lastInteractAt < 250) return;
          lastInteractAt = now;
          doInteract();
        };

        btn.addEventListener('touchstart', (e) => {
          e.preventDefault();
          e.stopPropagation();
          interactTouching = true;
          btn.classList.add('is-pressed');
        }, { passive: false });

        btn.addEventListener('touchend', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const wasTouching = interactTouching;
          interactTouching = false;
          interactActiveId = null;
          btn.classList.remove('is-pressed');
          if (wasTouching) triggerOnce();
        });

        btn.addEventListener('touchcancel', () => {
          interactTouching = false;
          interactActiveId = null;
          btn.classList.remove('is-pressed');
        });

        if ('PointerEvent' in window) {
          btn.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            interactActiveId = e.pointerId;
            btn.classList.add('is-pressed');
            try {
              btn.setPointerCapture(e.pointerId);
            } catch (_) {}
          });

          const endInteractPointer = (e) => {
            const matched = interactActiveId === e.pointerId;
            interactActiveId = null;
            btn.classList.remove('is-pressed');
            if (e.type === 'pointerup' && matched) {
              triggerOnce();
            }
          };
          btn.addEventListener('pointerup', endInteractPointer);
          btn.addEventListener('pointercancel', endInteractPointer);
          btn.addEventListener('lostpointercapture', endInteractPointer);
        }

        btn.addEventListener('click', (e) => {
          if (e.detail === 0 || !('PointerEvent' in window)) {
            triggerOnce();
          }
        });
        return;
      }

      const activeTokens = new Set();
      const sync = () => {
        const on = activeTokens.size > 0;
        engine3d.movePad[dir] = on;
        btn.classList.toggle('is-pressed', on);
      };
      const reset = () => {
        activeTokens.clear();
        sync();
      };
      padResetters.push(reset);

      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        for (const t of Array.from(e.changedTouches)) {
          activeTokens.add(`t:${t.identifier}`);
        }
        sync();
      }, { passive: false });

      const endTouch = (e) => {
        e.preventDefault();
        for (const t of Array.from(e.changedTouches)) {
          activeTokens.delete(`t:${t.identifier}`);
        }
        if (e.targetTouches && e.targetTouches.length === 0) {
          for (const tok of Array.from(activeTokens)) {
            if (tok.startsWith('t:')) activeTokens.delete(tok);
          }
        }
        sync();
      };
      btn.addEventListener('touchend', endTouch);
      btn.addEventListener('touchcancel', endTouch);

      if ('PointerEvent' in window) {
        btn.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          try {
            btn.setPointerCapture(e.pointerId);
          } catch (_) {}
          activeTokens.add(`p:${e.pointerId}`);
          sync();
        });

        const endPtr = (e) => {
          activeTokens.delete(`p:${e.pointerId}`);
          sync();
        };
        btn.addEventListener('pointerup', endPtr);
        btn.addEventListener('pointercancel', endPtr);
        btn.addEventListener('lostpointercapture', endPtr);
        btn.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'mouse' && (!btn.hasPointerCapture || !btn.hasPointerCapture(e.pointerId))) {
            activeTokens.delete(`p:${e.pointerId}`);
            sync();
          }
        });
      } else {
        btn.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          activeTokens.add('m');
          sync();
        });
        window.addEventListener('mouseup', () => {
          if (activeTokens.delete('m')) sync();
        });
        btn.addEventListener('mouseleave', () => {
          if (activeTokens.delete('m')) sync();
        });
      }
    });

    // Phím tắt toàn cục (chỉ giữ điều khiển tham quan)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const artOpen = !document.getElementById('artifact-modal').classList.contains('hidden');
        const theaterOpen = !document.getElementById('theater-modal').classList.contains('hidden');
        const helpOpen = !document.getElementById('help-modal').classList.contains('hidden');
        if (artOpen || theaterOpen || helpOpen) {
          closeArtifactModal();
          cinema.mirrorCanvas = null;
          document.getElementById('theater-modal').classList.add('hidden');
          document.getElementById('help-modal').classList.add('hidden');
          return;
        }
        if (isMuseumFullscreen()) {
          exitMuseumFullscreen();
        }
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key.toLowerCase() === 'v') {
        const order = ['first', 'third', 'iso', 'top'];
        const next = order[(order.indexOf(engine3d.cameraMode) + 1) % order.length];
        engine3d.setCameraMode(next);
      } else if (e.key.toLowerCase() === 'f') {
        toggleMuseumFullscreen();
      }
    });

    // ===== MINIMAP GÓC DƯỚI PHẢI =====
    function renderMinimap() {
      const ctx = minimapCanvas.getContext('2d');
      const W = minimapCanvas.width;
      const H = minimapCanvas.height;
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(0, 0, W, H);

      const rooms = store.state.rooms;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      rooms.forEach((r) => {
        minX = Math.min(minX, r.x);
        maxX = Math.max(maxX, r.x + r.width);
        minZ = Math.min(minZ, r.z);
        maxZ = Math.max(maxZ, r.z + r.depth);
      });
      const pad = 12;
      const sc = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
      const ox = (W - (maxX - minX) * sc) / 2 - minX * sc;
      const oy = (H - (maxZ - minZ) * sc) / 2 - minZ * sc;

      rooms.forEach((r, idx) => {
        const active = r.id === engine3d.currentRoomId;
        ctx.fillStyle = active ? 'rgba(184, 51, 42, 0.35)' : 'rgba(255, 255, 255, 0.05)';
        ctx.strokeStyle = active ? '#f5d388' : 'rgba(223, 184, 108, 0.35)';
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.fillRect(ox + r.x * sc, oy + r.z * sc, r.width * sc, r.depth * sc);
        ctx.strokeRect(ox + r.x * sc, oy + r.z * sc, r.width * sc, r.depth * sc);

        ctx.fillStyle = active ? '#f5d388' : '#9c9689';
        ctx.font = '600 10px "Be Vietnam Pro", sans-serif';
        ctx.fillText('P' + (idx + 1), ox + r.x * sc + 5, oy + r.z * sc + 13);
      });

      store.state.items.forEach((it) => {
        ctx.fillStyle = it.type === 'cinema_screen' ? '#7ec8ff' : '#dfb86c';
        ctx.fillRect(ox + it.x * sc - 1.5, oy + it.z * sc - 1.5, 3, 3);
      });

      // Chấm người tham quan
      const px = ox + engine3d.player.x * sc;
      const py = oy + engine3d.player.z * sc;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-engine3d.player.yaw);
      ctx.fillStyle = 'rgba(72, 199, 142, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 14, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#48c78e';
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      minimapCoordsEl.textContent = `${engine3d.player.x.toFixed(1)}, ${engine3d.player.z.toFixed(1)}`;
    }

    minimapCanvas.addEventListener('click', (e) => {
      const rect = minimapCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const rooms = store.state.rooms;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      rooms.forEach((r) => {
        minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.width);
        minZ = Math.min(minZ, r.z); maxZ = Math.max(maxZ, r.z + r.depth);
      });
      const pad = 12;
      const sc = Math.min((minimapCanvas.width - pad * 2) / (maxX - minX), (minimapCanvas.height - pad * 2) / (maxZ - minZ));
      const ox = (minimapCanvas.width - (maxX - minX) * sc) / 2 - minX * sc;
      const oy = (minimapCanvas.height - (maxZ - minZ) * sc) / 2 - minZ * sc;
      const wx = (mx - ox) / sc;
      const wz = (my - oy) / sc;
      const targetRoom = store.findRoomAtPoint(wx, wz);
      if (targetRoom) {
        engine3d.teleportToRoom(targetRoom.id);
        updateActiveRoomUI(targetRoom);
      }
    });

    // ===== VÒNG LẶP CHÍNH =====
    window.addEventListener('resize', () => {
      engine3d.resize();
    });
    window.addEventListener('orientationchange', () => {
      scheduleViewportResize();
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        engine3d.resize();
      });
    }

    // Khởi tạo trạng thái ban đầu
    renderCinemaControls();
    const initialRoom = store.state.rooms[0];
    engine3d.teleportToRoom(initialRoom.id);
    updateActiveRoomUI(initialRoom);
    cinema.onUpdateUI();

    setTimeout(() => {
      engine3d.resize();
    }, 60);

    let lastTime = performance.now();
    function tick(now) {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      cinema.update(now);
      engine3d.update(dt);
      renderMinimap();

      // Xoay tự do & cập nhật camera cho mô hình xem trước trong Modal nếu đang mở
      if (preview3dState && !document.getElementById('artifact-modal').classList.contains('hidden')) {
        if (preview3dState.autoRotate && !preview3dState.dragging) {
          preview3dState.rotY += dt * 0.55;
        }
        preview3dState.holder.rotation.order = 'YXZ';
        preview3dState.holder.rotation.y = preview3dState.rotY;
        preview3dState.holder.rotation.x = preview3dState.rotX;
        preview3dState.camera.position.set(0, 0.28, preview3dState.zoom);
        preview3dState.camera.lookAt(0, 0.05, 0);
        preview3dState.renderer.render(preview3dState.scene, preview3dState.camera);
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
})(window);
