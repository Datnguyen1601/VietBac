(function (global) {
  'use strict';

  const STORAGE_KEY = 'viet_bac_digital_museum_layout_v18';
  const MAX_HISTORY = 40;

  class MuseumStore {
    constructor() {
      this.readOnly = Boolean(global.VietBacData && global.VietBacData.VISITOR_ONLY);
      this.state = this.loadInitial();
      this.undoStack = [];
      this.redoStack = [];
      this.listeners = new Set();
    }

    clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    loadInitial() {
      if (this.readOnly) {
        return global.VietBacData.createDefaultData();
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.items) && parsed.rooms.length >= 2) {
            return parsed;
          }
        }
      } catch (err) {
        console.warn('Không thể đọc bố cục đã lưu:', err);
      }
      return global.VietBacData.createDefaultData();
    }

    persist() {
      if (this.readOnly) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        console.warn('Không thể lưu vào localStorage:', err);
      }
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    notify(reason) {
      this.persist();
      for (const fn of this.listeners) {
        fn(this.state, reason);
      }
    }

    commit(mutatorFn, reason = 'edit') {
      if (this.readOnly) return;
      const snapshot = this.clone(this.state);
      this.undoStack.push(snapshot);
      if (this.undoStack.length > MAX_HISTORY) {
        this.undoStack.shift();
      }
      this.redoStack.length = 0;
      mutatorFn(this.state);
      this.notify(reason);
    }

    /**
     * Cập nhật nhẹ trong lúc đang kéo chuột (chưa ghi undo stack, chỉ ghi khi kết thúc kéo)
     */
    previewMutate(mutatorFn, reason = 'preview') {
      if (this.readOnly) return;
      mutatorFn(this.state);
      for (const fn of this.listeners) {
        fn(this.state, reason);
      }
    }

    pushUndoSnapshot(snapshotBeforeDrag) {
      if (this.readOnly) return;
      this.undoStack.push(snapshotBeforeDrag);
      if (this.undoStack.length > MAX_HISTORY) {
        this.undoStack.shift();
      }
      this.redoStack.length = 0;
      this.notify('drag-end');
    }

    canUndo() {
      if (this.readOnly) return false;
      return this.undoStack.length > 0;
    }

    canRedo() {
      if (this.readOnly) return false;
      return this.redoStack.length > 0;
    }

    undo() {
      if (this.readOnly || !this.canUndo()) return false;
      this.redoStack.push(this.clone(this.state));
      this.state = this.undoStack.pop();
      this.notify('undo');
      return true;
    }

    redo() {
      if (this.readOnly || !this.canRedo()) return false;
      this.undoStack.push(this.clone(this.state));
      this.state = this.redoStack.pop();
      this.notify('redo');
      return true;
    }

    resetToDefault() {
      if (this.readOnly) return;
      this.commit(() => {
        this.state = global.VietBacData.createDefaultData();
      }, 'reset');
    }

    importJSON(jsonObj) {
      if (this.readOnly) {
        throw new Error('Chế độ Khách tham quan chỉ xem không hỗ trợ nhập bố cục.');
      }
      if (!jsonObj || !Array.isArray(jsonObj.rooms) || !Array.isArray(jsonObj.items) || jsonObj.rooms.length < 2) {
        throw new Error('File JSON không đúng cấu trúc phòng của Bảo tàng Việt Bắc.');
      }
      this.commit(() => {
        this.state = jsonObj;
      }, 'import');
    }

    exportJSONString() {
      return JSON.stringify(this.state, null, 2);
    }

    findRoomAtPoint(x, z) {
      return this.state.rooms.find(
        (r) => x >= r.x && x <= r.x + r.width && z >= r.z && z <= r.z + r.depth
      ) || null;
    }
  }

  global.MuseumStore = MuseumStore;
})(window);
