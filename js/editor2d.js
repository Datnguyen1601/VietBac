(function (global) {
  'use strict';

  /**
   * Trình chỉnh sửa bố cục mặt bằng 2D (Architectural Blueprint Editor)
   * Hỗ trợ kéo thả hiện vật/nội thất giữa 4 phòng, xoay góc, đổi kích thước,
   * bám lưới 0.25m, xem vùng ánh sáng và đồng bộ tức thời sang không gian 3D.
   */
  class BlueprintEditor2D {
    constructor(canvas, store, engine3d, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.store = store;
      this.engine3d = engine3d;
      this.callbacks = callbacks || {};

      this.scale = 28; // pixels per meter
      this.offsetX = 0;
      this.offsetY = 0;

      this.snapToGrid = true;
      this.showDims = true;
      this.showLights = true;

      this.selectedRoomId = (this.store.state.rooms[1] || this.store.state.rooms[0])?.id || 'room-cinema';
      this.selectedItemId = null;

      this.interaction = null; // { mode: 'move'|'rotate'|'resize'|'pan', ... }
      this.bindEvents();
      this.fitToScreen();
    }

    worldToScreen(wx, wz) {
      return {
        x: this.canvas.width / 2 + wx * this.scale + this.offsetX,
        y: this.canvas.height / 2 + wz * this.scale + this.offsetY
      };
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.canvas.width / 2 - this.offsetX) / this.scale,
        z: (sy - this.canvas.height / 2 - this.offsetY) / this.scale
      };
    }

    snap(val) {
      if (!this.snapToGrid) return Math.round(val * 100) / 100;
      return Math.round(val * 4) / 4; // 0.25m
    }

    fitToScreen() {
      const rooms = this.store.state.rooms;
      if (!rooms.length) return;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      rooms.forEach((r) => {
        minX = Math.min(minX, r.x);
        maxX = Math.max(maxX, r.x + r.width);
        minZ = Math.min(minZ, r.z);
        maxZ = Math.max(maxZ, r.z + r.depth);
      });
      const W = Math.max(200, this.canvas.width);
      const H = Math.max(200, this.canvas.height);
      const spanX = maxX - minX + 3;
      const spanZ = maxZ - minZ + 3;
      this.scale = Math.max(12, Math.min(48, Math.min(W / spanX, H / spanZ)));
      const midX = (minX + maxX) / 2;
      const midZ = (minZ + maxZ) / 2;
      this.offsetX = -midX * this.scale;
      this.offsetY = -midZ * this.scale;
      if (this.callbacks.onZoomChange) {
        this.callbacks.onZoomChange(Math.round((this.scale / 28) * 100));
      }
      this.render();
    }

    setZoomFactor(factor) {
      this.scale = Math.max(10, Math.min(72, this.scale * factor));
      if (this.callbacks.onZoomChange) {
        this.callbacks.onZoomChange(Math.round((this.scale / 28) * 100));
      }
      this.render();
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const toolbar = parent.querySelector('.editor-toolbar');
      const tbH = toolbar ? toolbar.offsetHeight : 40;
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight - tbH);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.fitToScreen();
      }
    }

    getHandlePositions(item) {
      const rot = item.rotation || 0;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const hw = (item.w || 1.2) / 2;
      const hd = (item.d || 1.2) / 2;

      // Chú ý Three.js rotation.y: x' = x*cos + z*sin, z' = -x*sin + z*cos
      const toWorld = (lx, lz) => ({
        x: item.x + lx * cos + lz * sin,
        z: item.z - lx * sin + lz * cos
      });

      const rotHandleWorld = toWorld(0, hd + 0.85);
      const resizeHandleWorld = toWorld(hw, hd);
      return {
        rotWorld: rotHandleWorld,
        rotScreen: this.worldToScreen(rotHandleWorld.x, rotHandleWorld.z),
        resizeWorld: resizeHandleWorld,
        resizeScreen: this.worldToScreen(resizeHandleWorld.x, resizeHandleWorld.z)
      };
    }

    hitTestItem(wx, wz) {
      const items = this.store.state.items;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        const rot = it.rotation || 0;
        const dx = wx - it.x;
        const dz = wz - it.z;
        const cos = Math.cos(-rot);
        const sin = Math.sin(-rot);
        const lx = dx * cos + dz * sin;
        const lz = -dx * sin + dz * cos;
        const hw = Math.max(0.45, (it.w || 1.2) / 2 + 0.15);
        const hd = Math.max(0.45, (it.d || 1.2) / 2 + 0.15);
        if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) {
          return it;
        }
      }
      return null;
    }

    bindEvents() {
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        this.setZoomFactor(factor);
      }, { passive: false });

      this.canvas.addEventListener('mousedown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const w = this.screenToWorld(sx, sy);

        // Chuột phải hoặc chuột giữa -> kéo bản đồ
        if (e.button === 1 || e.button === 2 || e.shiftKey) {
          this.interaction = { mode: 'pan', startX: e.clientX, startY: e.clientY, origOX: this.offsetX, origOY: this.offsetY };
          this.canvas.style.cursor = 'grabbing';
          return;
        }

        // Kiểm tra tay cầm của đối tượng đang chọn
        if (this.selectedItemId) {
          const sel = this.store.state.items.find((i) => i.id === this.selectedItemId);
          if (sel) {
            const handles = this.getHandlePositions(sel);
            if (Math.hypot(sx - handles.rotScreen.x, sy - handles.rotScreen.y) <= 11) {
              this.interaction = {
                mode: 'rotate',
                itemId: sel.id,
                snapshot: this.store.clone(this.store.state),
                moved: false
              };
              return;
            }
            if (Math.hypot(sx - handles.resizeScreen.x, sy - handles.resizeScreen.y) <= 11) {
              this.interaction = {
                mode: 'resize',
                itemId: sel.id,
                snapshot: this.store.clone(this.store.state),
                moved: false
              };
              return;
            }
          }
        }

        // Kiểm tra chọn đối tượng
        const hitItem = this.hitTestItem(w.x, w.z);
        if (hitItem) {
          this.selectedItemId = hitItem.id;
          this.selectedRoomId = hitItem.roomId;
          this.interaction = {
            mode: 'move',
            itemId: hitItem.id,
            offsetX: w.x - hitItem.x,
            offsetZ: w.z - hitItem.z,
            snapshot: this.store.clone(this.store.state),
            moved: false
          };
          if (this.callbacks.onSelectionChange) {
            this.callbacks.onSelectionChange(this.selectedRoomId, this.selectedItemId);
          }
          this.render();
          return;
        }

        // Chọn phòng hoặc kéo bản đồ
        const hitRoom = this.store.findRoomAtPoint(w.x, w.z);
        if (hitRoom) {
          this.selectedRoomId = hitRoom.id;
          this.selectedItemId = null;
          if (this.callbacks.onSelectionChange) {
            this.callbacks.onSelectionChange(this.selectedRoomId, null);
          }
          this.render();
        } else {
          this.selectedItemId = null;
          this.interaction = { mode: 'pan', startX: e.clientX, startY: e.clientY, origOX: this.offsetX, origOY: this.offsetY };
          this.canvas.style.cursor = 'grabbing';
          if (this.callbacks.onSelectionChange) {
            this.callbacks.onSelectionChange(this.selectedRoomId, null);
          }
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.interaction) return;
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const w = this.screenToWorld(sx, sy);

        if (this.interaction.mode === 'pan') {
          this.offsetX = this.interaction.origOX + (e.clientX - this.interaction.startX);
          this.offsetY = this.interaction.origOY + (e.clientY - this.interaction.startY);
          this.render();
          return;
        }

        const item = this.store.state.items.find((i) => i.id === this.interaction.itemId);
        if (!item) return;

        if (this.interaction.mode === 'move') {
          this.interaction.moved = true;
          const nx = this.snap(w.x - this.interaction.offsetX);
          const nz = this.snap(w.z - this.interaction.offsetZ);
          this.store.previewMutate(() => {
            item.x = nx;
            item.z = nz;
            const newRoom = this.store.findRoomAtPoint(nx, nz);
            if (newRoom) {
              item.roomId = newRoom.id;
              this.selectedRoomId = newRoom.id;
            }
          });
        } else if (this.interaction.mode === 'rotate') {
          this.interaction.moved = true;
          const dx = w.x - item.x;
          const dz = w.z - item.z;
          let angle = Math.atan2(dx, dz);
          if (this.snapToGrid) {
            const step = Math.PI / 12; // 15 độ
            angle = Math.round(angle / step) * step;
          }
          this.store.previewMutate(() => {
            item.rotation = angle;
          });
        } else if (this.interaction.mode === 'resize') {
          this.interaction.moved = true;
          const rot = item.rotation || 0;
          const dx = w.x - item.x;
          const dz = w.z - item.z;
          const cos = Math.cos(-rot);
          const sin = Math.sin(-rot);
          const lx = Math.abs(dx * cos + dz * sin);
          const lz = Math.abs(-dx * sin + dz * cos);
          this.store.previewMutate(() => {
            item.w = Math.max(0.5, Math.min(8, this.snap(lx * 2)));
            item.d = Math.max(0.25, Math.min(6, this.snap(lz * 2)));
          });
        }
        this.render();
      });

      window.addEventListener('mouseup', () => {
        if (!this.interaction) return;
        if (this.interaction.moved && this.interaction.snapshot) {
          this.store.pushUndoSnapshot(this.interaction.snapshot);
        }
        this.interaction = null;
        this.canvas.style.cursor = 'default';
      });

      // Hỗ trợ kéo thả từ Danh mục Kho hiện vật sang mặt bằng 2D
      this.canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      this.canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        const tplId = e.dataTransfer.getData('text/plain');
        if (!tplId) return;
        const rect = this.canvas.getBoundingClientRect();
        const w = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        if (this.callbacks.onDropTemplate) {
          this.callbacks.onDropTemplate(tplId, this.snap(w.x), this.snap(w.z));
        }
      });
    }

    render() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      if (W === 0 || H === 0) return;

      ctx.fillStyle = '#0b0e13';
      ctx.fillRect(0, 0, W, H);

      // Lưới tọa độ 1m
      this.drawGrid(ctx, W, H);

      const themes = global.VietBacData.ROOM_THEMES;

      // Vẽ 4 phòng
      this.store.state.rooms.forEach((room) => {
        const tl = this.worldToScreen(room.x, room.z);
        const rw = room.width * this.scale;
        const rd = room.depth * this.scale;
        const theme = themes[room.theme] || themes.cave_atk;
        const isSel = room.id === this.selectedRoomId;

        ctx.save();
        ctx.fillStyle = theme.floorColor;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(tl.x, tl.y, rw, rd);
        ctx.restore();

        // Viền tường phòng
        ctx.strokeStyle = isSel ? '#f5d388' : 'rgba(218, 180, 108, 0.48)';
        ctx.lineWidth = isSel ? 3.2 : 2;
        ctx.strokeRect(tl.x, tl.y, rw, rd);

        // Nhãn phòng góc trên trái
        ctx.fillStyle = isSel ? '#f5d388' : '#dfd4be';
        ctx.font = '700 13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(room.shortName, tl.x + 10, tl.y + 20);

        if (this.showDims) {
          ctx.fillStyle = 'rgba(220, 214, 198, 0.72)';
          ctx.font = '500 11px "Be Vietnam Pro", sans-serif';
          ctx.fillText(`${room.width.toFixed(1)}m × ${room.depth.toFixed(1)}m`, tl.x + 10, tl.y + 36);
        }
      });

      // Vẽ các cửa thông phòng tự động
      this.drawDoors(ctx);

      // Vẽ vùng ánh sáng nếu bật
      if (this.showLights) {
        this.store.state.items.forEach((item) => {
          if (item.type === 'spotlight' || item.type === 'pedestal' || item.type === 'map_table') {
            const p = this.worldToScreen(item.x, item.z);
            const r = (item.type === 'spotlight' ? 2.6 : 1.5) * this.scale;
            const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r);
            g.addColorStop(0, item.type === 'spotlight' ? 'rgba(255, 222, 130, 0.35)' : 'rgba(255, 225, 165, 0.14)');
            g.addColorStop(1, 'rgba(255, 222, 130, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Vẽ toàn bộ hiện vật & nội thất
      this.store.state.items.forEach((item) => {
        this.drawItem(ctx, item, item.id === this.selectedItemId);
      });

      // Vẽ vị trí người tham quan hiện tại trong không gian 3D
      if (this.engine3d) {
        const pl = this.engine3d.player;
        const sp = this.worldToScreen(pl.x, pl.z);
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(-pl.yaw);
        ctx.fillStyle = 'rgba(72, 199, 142, 0.25)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, this.scale * 1.6, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#48c78e';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawGrid(ctx, W, H) {
      const step = this.scale; // 1m
      const startX = ((this.canvas.width / 2 + this.offsetX) % step + step) % step;
      const startY = ((this.canvas.height / 2 + this.offsetY) % step + step) % step;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = startX; x < W; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let y = startY; y < H; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
    }

    drawDoors(ctx) {
      if (!this.engine3d) return;
      const rooms = this.store.state.rooms;
      ctx.strokeStyle = '#48c78e';
      ctx.lineWidth = 4;
      rooms.forEach((r) => {
        const doors = this.engine3d.computeDoorsForRoom(r, rooms);
        doors.east.forEach((d) => {
          const p1 = this.worldToScreen(r.x + r.width, d.center - d.width / 2);
          const p2 = this.worldToScreen(r.x + r.width, d.center + d.width / 2);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        });
        doors.south.forEach((d) => {
          const p1 = this.worldToScreen(d.center - d.width / 2, r.z + r.depth);
          const p2 = this.worldToScreen(d.center + d.width / 2, r.z + r.depth);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        });
      });
    }

    drawItem(ctx, item, isSelected) {
      const p = this.worldToScreen(item.x, item.z);
      const pw = (item.w || 1.2) * this.scale;
      const pd = (item.d || 1.2) * this.scale;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-(item.rotation || 0));

      let fill = '#3d4654';
      let stroke = '#d8b774';

      if (item.type === 'cinema_screen') {
        fill = '#1c3b5e';
        stroke = '#7ec8ff';
      } else if (item.type === 'cinema_row') {
        fill = '#7d2020';
        stroke = '#e58e88';
      } else if (item.type === 'wall_art') {
        fill = '#70542a';
        stroke = '#f5d388';
      } else if (item.type === 'map_table') {
        fill = '#594228';
        stroke = '#f5d388';
      } else if (item.type === 'partition') {
        fill = '#4a4e57';
        stroke = '#9fa6b2';
      } else if (item.type === 'bench') {
        fill = '#6b472b';
        stroke = '#c89b6e';
      } else if (item.type === 'spotlight') {
        fill = '#ffd56b';
        stroke = '#fff';
      } else {
        fill = item.pedestalStyle === 'glass' ? '#253945' : '#4a3525';
        stroke = '#dfb86c';
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = isSelected ? '#ffffff' : stroke;
      ctx.lineWidth = isSelected ? 2.5 : 1.4;

      if (item.type === 'spotlight') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(7, pw * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
        ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
      }

      // Mũi tên hướng mặt trước đối tượng
      ctx.fillStyle = isSelected ? '#fff' : stroke;
      ctx.beginPath();
      ctx.moveTo(0, pd / 2 + 5);
      ctx.lineTo(-4, pd / 2 - 1);
      ctx.lineTo(4, pd / 2 - 1);
      ctx.closePath();
      ctx.fill();

      // Tên ngắn gọn (hiển thị khi phóng đủ lớn hoặc đang được chọn để tránh rối mắt ở chế độ toàn cảnh)
      if (isSelected || this.scale >= 20) {
        ctx.rotate(item.rotation || 0);
        const label = item.title.length > 20 ? item.title.slice(0, 18) + '…' : item.title;
        ctx.font = '500 10.5px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(label).width + 8;
        ctx.fillStyle = 'rgba(11, 14, 19, 0.78)';
        ctx.fillRect(-tw / 2, -pd / 2 - 18, tw, 14);
        ctx.fillStyle = isSelected ? '#f5d388' : '#f2ede3';
        ctx.fillText(label, 0, -pd / 2 - 7);
      }

      ctx.restore();

      // Vẽ tay cầm xoay và đổi kích thước cho đối tượng đang chọn
      if (isSelected) {
        const handles = this.getHandlePositions(item);
        ctx.strokeStyle = '#f5d388';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(handles.rotScreen.x, handles.rotScreen.y);
        ctx.stroke();

        ctx.fillStyle = '#f5d388';
        ctx.beginPath();
        ctx.arc(handles.rotScreen.x, handles.rotScreen.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.stroke();

        ctx.fillStyle = '#48c78e';
        ctx.fillRect(handles.resizeScreen.x - 5, handles.resizeScreen.y - 5, 10, 10);
        ctx.strokeRect(handles.resizeScreen.x - 5, handles.resizeScreen.y - 5, 10, 10);
      }
    }
  }

  global.BlueprintEditor2D = BlueprintEditor2D;
})(window);
