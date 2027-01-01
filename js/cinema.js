(function (global) {
  'use strict';

  /**
   * Chuẩn hóa văn bản tiếng Việt trước khi đọc để phát âm chuẩn xác, truyền cảm,
   * không bị đọc nhầm các chữ viết tắt (ví dụ: ATK -> A Tê Ka, SKZ -> Ét Ca Dép).
   */
  function normalizeVietnameseForSpeech(raw) {
    if (!raw) return '';
    let text = String(raw);

    // Chuyển đổi ngày tháng dạng dd/mm/yyyy, mm/yyyy hoặc dd/mm sang lời đọc tiếng Việt tự nhiên
    text = text.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, d, m, y) => {
      return `ngày ${parseInt(d, 10)} tháng ${parseInt(m, 10)} năm ${y}`;
    });
    text = text.replace(/\b(\d{1,2})\/(\d{4})\b/g, (_, m, y) => {
      return `tháng ${parseInt(m, 10)} năm ${y}`;
    });
    text = text.replace(/\b(\d{1,2})\/(\d{1,2})\b(?!\/)/g, (_, d, m) => {
      return `ngày ${parseInt(d, 10)} tháng ${parseInt(m, 10)}`;
    });

    // Từ viết tắt quân sự, địa danh, mật danh và đơn vị đo
    const replacements = [
      [/\bATK\b/g, 'A Tê Ka'],
      [/\bVOV\b/g, 'Đài Tiếng nói Việt Nam'],
      [/\bSKZ\b/g, 'Ét Ca Dép'],
      [/\bLCT\b/g, 'Lờ Xê Tê'],
      [/50\/SL/g, 'năm mươi Ét Lờ'],
      [/1\s*:\s*200\.000/g, 'một chia hai trăm nghìn'],
      [/\bSCR-300\b/gi, 'Ét Xê Rờ ba trăm'],
      [/\bMas-36\b/gi, 'Mát ba mươi sáu'],
      [/\bK44\b/gi, 'Ca bốn mươi bốn'],
      [/\bLéa\b/g, 'Lê-a'],
      [/1946[–-]1947/g, 'một nghìn chín trăm bốn mươi sáu đến một nghìn chín trăm bốn mươi bảy'],
      [/1940[–-]1950/g, 'một nghìn chín trăm bốn mươi đến một nghìn chín trăm năm mươi'],
      [/100[–-]300m/gi, 'một trăm đến ba trăm mét'],
      [/\b75mm\b/gi, 'bảy mươi lăm mi li mét'],
      [/\b60mm\b/gi, 'sáu mươi mi li mét'],
      [/\b16mm\b/gi, 'mười sáu mi li mét'],
      [/\b12\.000\b/g, 'mười hai nghìn'],
      [/\b1945\b/g, 'một nghìn chín trăm bốn mươi lăm'],
      [/\b1946\b/g, 'một nghìn chín trăm bốn mươi sáu'],
      [/\b1947\b/g, 'một nghìn chín trăm bốn mươi bảy'],
      [/\b1949\b/g, 'một nghìn chín trăm bốn mươi chín'],
      [/\b1950\b/g, 'một nghìn chín trăm năm mươi'],
      [/\b1954\b/g, 'một nghìn chín trăm năm mươi tư'],
      [/\b410\b/g, 'bốn trăm mười'],
      [/\b374\b/g, 'ba trăm bảy mươi tư'],
      [/\b249\b/g, 'hai trăm bốn mươi chín'],
      [/\b174\b/g, 'một trăm bảy mươi tư'],
      [/\b112\b/g, 'một trăm mười hai'],
      [/\s*[—–]\s*/g, ', '],
      [/\s*&\s*/g, ' và '],
      [/\s+/g, ' ']
    ];

    for (const [pattern, rep] of replacements) {
      text = text.replace(pattern, rep);
    }
    return text.trim();
  }

  /**
   * Bộ điều phối phát thuyết minh (Phương án 1 — Giọng nữ):
   * Ưu tiên phát file audio thu sẵn trong thư mục cấu hình (`assets/audio/<id>.mp3|wav|m4a|ogg`),
   * tự động fallback sang giọng nữ truyền cảm (`speechSynthesis`: Hoài My / Google Tiếng Việt)
   * khi chưa có file rời cho hiện vật/phân cảnh đó.
   * Giữ nguyên Play/Stop, phụ đề và tự dừng khi chuyển hiện vật.
   */
  const SpeechHelper = {
    selectedVoice: null,
    _sessionId: 0,
    _keepAliveTimer: null,
    _activeOnDone: null,
    _audioEl: null,
    _audioPlaying: false,
    _audioLoading: false,
    _activeSourceKind: 'tts',
    _resolvedCache: new Map(),
    _manifestPromise: null,
    _manifest: null,

    getConfig() {
      const base = (global.VietBacData && global.VietBacData.AUDIO_CONFIG) || {};
      const man = this._manifest || {};
      return {
        sourceMode: man.sourceMode || base.sourceMode || 'folder',
        voiceGender: man.voiceGender || base.voiceGender || 'female',
        basePath: man.basePath || base.basePath || 'assets/audio/',
        manifestUrl: base.manifestUrl || 'assets/audio/manifest.json',
        extensions: Array.isArray(man.extensions) && man.extensions.length
          ? man.extensions
          : (Array.isArray(base.extensions) && base.extensions.length ? base.extensions : ['mp3', 'wav', 'm4a', 'ogg']),
        autoProbe: man.autoProbe !== undefined ? Boolean(man.autoProbe) : (base.autoProbe !== false),
        ttsRate: base.ttsRate ?? 0.92,
        ttsPitch: base.ttsPitch ?? 1.08,
        ttsVolume: base.ttsVolume ?? 1.0,
        files: { ...(base.files || {}), ...(man.files || {}) }
      };
    },

    loadManifestOnce() {
      if (this._manifestPromise) return this._manifestPromise;
      const cfg = this.getConfig();
      if (window.location.protocol === 'file:' || typeof fetch !== 'function' || !cfg.manifestUrl) {
        this._manifestPromise = Promise.resolve(null);
        return this._manifestPromise;
      }
      this._manifestPromise = fetch(cfg.manifestUrl, { cache: 'no-cache' })
        .then((res) => (res && res.ok ? res.json() : null))
        .then((json) => {
          if (json && typeof json === 'object') {
            this._manifest = json;
          }
          return this._manifest;
        })
        .catch(() => null);
      return this._manifestPromise;
    },

    joinAudioPath(basePath, fileRef) {
      if (!fileRef) return null;
      if (/^(https?:|blob:|data:|\/)/i.test(fileRef)) return fileRef;
      const cleanBase = basePath.endsWith('/') ? basePath : basePath + '/';
      if (fileRef.startsWith(cleanBase) || fileRef.startsWith('assets/')) return fileRef;
      return cleanBase + fileRef.replace(/^\.?\//, '');
    },

    getCandidateAudioUrls(audioId, customSrc) {
      const cfg = this.getConfig();
      const urls = [];
      const pushUnique = (u) => {
        if (u && !urls.includes(u)) urls.push(u);
      };
      if (customSrc) pushUnique(this.joinAudioPath(cfg.basePath, customSrc));
      if (audioId && cfg.files && cfg.files[audioId]) {
        pushUnique(this.joinAudioPath(cfg.basePath, cfg.files[audioId]));
      }
      if (audioId && cfg.autoProbe) {
        cfg.extensions.forEach((ext) => {
          pushUnique(this.joinAudioPath(cfg.basePath, `${audioId}.${ext.replace(/^\./, '')}`));
        });
      }
      return urls;
    },

    async resolveAudioUrl(audioId, customSrc) {
      const cacheKey = customSrc ? `${audioId || ''}|${customSrc}` : audioId;
      if (!cacheKey) return null;
      await this.loadManifestOnce();
      if (this._resolvedCache.has(cacheKey)) {
        return this._resolvedCache.get(cacheKey) || null;
      }

      const cfg = this.getConfig();
      // Nếu có khai báo tường minh trong item.audio hoặc AUDIO_CONFIG.files / manifest.json thì ưu tiên kiểm tra trước
      const explicitSrc = customSrc || (audioId && cfg.files && cfg.files[audioId]);
      const candidates = this.getCandidateAudioUrls(audioId, customSrc);

      if (!candidates.length) {
        this._resolvedCache.set(cacheKey, false);
        return null;
      }

      if (window.location.protocol !== 'file:' && typeof fetch === 'function') {
        for (const url of candidates) {
          try {
            const res = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
            const ctype = (res.headers && res.headers.get('content-type')) || '';
            if (res.ok && !/text\/html/i.test(ctype)) {
              this._resolvedCache.set(cacheKey, url);
              return url;
            }
          } catch (_) {
            // tiếp tục thử định dạng khác hoặc fallback
          }
        }
        this._resolvedCache.set(cacheKey, false);
        return null;
      }

      // Dự phòng khi chạy trực tiếp qua file:// (nếu file nằm tường minh hoặc phần mở rộng chính)
      if (explicitSrc) {
        const directUrl = this.joinAudioPath(cfg.basePath, explicitSrc);
        this._resolvedCache.set(cacheKey, directUrl);
        return directUrl;
      }
      return candidates[0] || null;
    },

    pickBestFemaleVietnameseVoice() {
      if (!('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices() || [];
      const viVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));
      if (!viVoices.length) return null;

      const isKnownMale = (v) =>
        /namminh|microsoft\s+an\b|\bmale\b|\bnam\b/i.test(v.name || '');
      const femalePool = viVoices.filter((v) => !isKnownMale(v));

      // Ưu tiên giọng nữ tự nhiên (HoaiMy / Google tiếng Việt / giọng nữ Neural)
      const femaleNatural = femalePool.find((v) =>
        /hoaimy|google.*(tiếng việt|vietnamese)|linh|chi|mai|ngoc|lan|huong|female|nữ|natural|online/i.test(v.name || '')
      );
      this.selectedVoice = femaleNatural || femalePool[0] || viVoices[0];
      return this.selectedVoice;
    },

    getVoiceDisplayName(audioId) {
      const cfg = this.getConfig();
      if (audioId && (this._resolvedCache.get(audioId) || cfg.files[audioId])) {
        return 'File Audio - Giọng nữ';
      }
      const v = this.selectedVoice || this.pickBestFemaleVietnameseVoice();
      if (!v) return cfg.sourceMode === 'folder' ? 'Audio / Giọng nữ' : 'Mặc định trình duyệt';
      if (/hoaimy/i.test(v.name)) return 'Hoài My (Nữ - Tự nhiên)';
      if (/google/i.test(v.name)) return 'Google Tiếng Việt (Nữ)';
      if (/microsoft\s+an\b/i.test(v.name)) return 'Giọng nữ (Audio / Hệ thống)';
      return v.name.replace(/Microsoft |Desktop |Online \(Natural\) - /g, '');
    },

    splitSentences(text) {
      const normalized = normalizeVietnameseForSpeech(text);
      // Tách theo dấu câu kết thúc; nếu câu quá dài (>180 ký tự), tách thêm ở dấu phẩy/chấm phẩy
      const rawParts = normalized.split(/(?<=[.!?])\s+/).filter(Boolean);
      const chunks = [];
      for (const p of rawParts) {
        if (p.length <= 185) {
          chunks.push(p);
        } else {
          const sub = p.split(/(?<=[,;:])\s+/).filter(Boolean);
          let buf = '';
          for (const s of sub) {
            if ((buf + ' ' + s).trim().length > 165 && buf) {
              chunks.push(buf.trim());
              buf = s;
            } else {
              buf = (buf + ' ' + s).trim();
            }
          }
          if (buf) chunks.push(buf.trim());
        }
      }
      return chunks;
    },

    playAudioUrl(url, mySession, options = {}) {
      return new Promise((resolve) => {
        if (mySession !== this._sessionId || !url) {
          resolve(false);
          return;
        }
        const cfg = this.getConfig();
        const audio = new Audio();
        audio.preload = 'auto';
        audio.volume = options.volume ?? cfg.ttsVolume ?? 1.0;

        let settled = false;
        const cleanupAudio = () => {
          audio.onended = null;
          audio.onerror = null;
          if (this._audioEl === audio) {
            this._audioEl = null;
          }
          this._audioPlaying = false;
        };

        audio.onended = () => {
          cleanupAudio();
          if (mySession !== this._sessionId) {
            if (!settled) {
              settled = true;
              resolve(false);
            }
            return;
          }
          if (this._activeOnDone) {
            const cb = this._activeOnDone;
            this._activeOnDone = null;
            cb();
          }
          if (!settled) {
            settled = true;
            resolve(true);
          }
        };

        audio.onerror = () => {
          cleanupAudio();
          if (!settled) {
            settled = true;
            resolve(false);
          }
        };

        this._audioEl = audio;
        this._audioPlaying = true;
        this._activeSourceKind = 'folder';
        audio.src = url;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (mySession !== this._sessionId) {
                try { audio.pause(); } catch (_) {}
                cleanupAudio();
                if (!settled) {
                  settled = true;
                  resolve(false);
                }
                return;
              }
              this._audioLoading = false;
              if (options.onStart) options.onStart('folder', url);
              if (!settled) {
                settled = true;
                resolve(true);
              }
            })
            .catch(() => {
              cleanupAudio();
              if (!settled) {
                settled = true;
                resolve(false);
              }
            });
        } else {
          this._audioLoading = false;
          if (!settled) {
            settled = true;
            resolve(true);
          }
        }
      });
    },

    speakWithBrowserTTS(text, mySession, options = {}) {
      if (mySession !== this._sessionId || !('speechSynthesis' in window) || !text) {
        if (mySession === this._sessionId && this._activeOnDone) {
          const cb = this._activeOnDone;
          this._activeOnDone = null;
          cb();
        }
        return;
      }
      const cfg = this.getConfig();
      const voice = this.selectedVoice || this.pickBestFemaleVietnameseVoice();
      const chunks = this.splitSentences(text);
      if (!chunks.length) {
        if (this._activeOnDone) {
          const cb = this._activeOnDone;
          this._activeOnDone = null;
          cb();
        }
        return;
      }

      this._activeSourceKind = 'tts';
      if (options.onStart) options.onStart('tts');

      // Giữ nhịp tránh lỗi đứng giọng đọc sau 15 giây trên một số bản Chromium
      this._keepAliveTimer = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 9500);

      let idx = 0;
      const speakNext = () => {
        if (mySession !== this._sessionId) return;
        if (idx >= chunks.length) {
          clearInterval(this._keepAliveTimer);
          this._keepAliveTimer = null;
          if (this._activeOnDone) {
            const cb = this._activeOnDone;
            this._activeOnDone = null;
            cb();
          }
          return;
        }

        const sentence = chunks[idx++];
        const utter = new SpeechSynthesisUtterance(sentence);
        utter.lang = 'vi-VN';
        if (voice) utter.voice = voice;
        // Giọng nữ ấm, nhẹ nhàng, truyền cảm và giàu cảm xúc tài liệu lịch sử
        utter.rate = options.rate ?? cfg.ttsRate ?? 0.92;
        utter.pitch = options.pitch ?? cfg.ttsPitch ?? 1.08;
        utter.volume = options.volume ?? cfg.ttsVolume ?? 1.0;

        utter.onend = () => {
          if (mySession !== this._sessionId) return;
          setTimeout(speakNext, 160);
        };
        utter.onerror = () => {
          if (mySession !== this._sessionId) return;
          setTimeout(speakNext, 120);
        };

        window.speechSynthesis.speak(utter);
      };

      speakNext();
    },

    speakFluent(text, options = {}) {
      if (!text && !options.audioId && !options.audioSrc) return;
      this.stop();
      const mySession = ++this._sessionId;
      const cfg = this.getConfig();
      this._activeOnDone = options.onDone || null;

      if (cfg.sourceMode !== 'tts' && (options.audioId || options.audioSrc)) {
        this._audioLoading = true;
        this.resolveAudioUrl(options.audioId, options.audioSrc)
          .then(async (url) => {
            if (mySession !== this._sessionId) return;
            if (url) {
              const started = await this.playAudioUrl(url, mySession, options);
              if (started || mySession !== this._sessionId) return;
            }
            this._audioLoading = false;
            if (mySession !== this._sessionId) return;
            if (cfg.sourceMode !== 'folder_only') {
              this.speakWithBrowserTTS(text, mySession, options);
            } else if (this._activeOnDone) {
              const cb = this._activeOnDone;
              this._activeOnDone = null;
              cb();
            }
          })
          .catch(() => {
            this._audioLoading = false;
            if (mySession !== this._sessionId) return;
            if (cfg.sourceMode !== 'folder_only') {
              this.speakWithBrowserTTS(text, mySession, options);
            } else if (this._activeOnDone) {
              const cb = this._activeOnDone;
              this._activeOnDone = null;
              cb();
            }
          });
        return;
      }

      this.speakWithBrowserTTS(text, mySession, options);
    },

    isSpeaking() {
      return Boolean(
        this._audioLoading ||
        (this._audioPlaying && this._audioEl && !this._audioEl.ended) ||
        ('speechSynthesis' in window && window.speechSynthesis.speaking)
      );
    },

    stop() {
      this._sessionId++;
      this._activeOnDone = null;
      this._audioLoading = false;
      this._audioPlaying = false;
      if (this._audioEl) {
        try {
          this._audioEl.onended = null;
          this._audioEl.onerror = null;
          this._audioEl.pause();
          this._audioEl.currentTime = 0;
          this._audioEl.removeAttribute('src');
          this._audioEl.load();
        } catch (_) {}
        this._audioEl = null;
      }
      if (this._keepAliveTimer) {
        clearInterval(this._keepAliveTimer);
        this._keepAliveTimer = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  };

  if ('speechSynthesis' in window) {
    SpeechHelper.pickBestFemaleVietnameseVoice();
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      SpeechHelper.pickBestFemaleVietnameseVoice();
    });
  }
  SpeechHelper.loadManifestOnce();

  global.VietBacSpeech = SpeechHelper;
  global.normalizeVietnameseForSpeech = normalizeVietnameseForSpeech;

  /**
   * Bộ máy Phòng Chiếu Phim Tư Liệu (chỉ phát Video tư liệu gốc 05:12)
   */
  class CinemaEngine {
    constructor(videoConfig) {
      this.videoConfig = videoConfig || null;
      this.isPlaying = false;

      this.video = null;
      this.videoReady = false;
      this.videoError = false;
      this.videoDuration = (this.videoConfig && this.videoConfig.fallbackDuration) || 312.31;
      this.videoAudioEnabled = true;

      this.canvas = document.createElement('canvas');
      this.canvas.width = 960;
      this.canvas.height = 540;
      this.ctx = this.canvas.getContext('2d');

      this.posterImg = new Image();
      this.posterReady = false;
      this.posterImg.onload = () => {
        this.posterReady = true;
        this.renderFrame();
      };
      this.posterImg.src = 'assets/film-chien-thang-1947.jpg';

      this.mirrorCanvas = null;
      this.onUpdateUI = null;

      if (this.videoConfig && this.videoConfig.src) {
        this.initVideo();
      } else {
        this.videoError = true;
      }
    }

    initVideo() {
      const v = document.createElement('video');
      v.preload = 'auto';
      v.playsInline = true;
      v.loop = true;
      v.volume = 0.92;
      v.muted = false;
      v.src = this.videoConfig.src;

      v.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(v.duration) && v.duration > 0) {
          this.videoDuration = v.duration;
        }
        if (this.onUpdateUI) this.onUpdateUI();
      });

      v.addEventListener('loadeddata', () => {
        this.videoReady = true;
        if (!this.isPlaying && v.currentTime < 0.05) {
          try {
            v.currentTime = 0.8;
          } catch (_) {
            // bỏ qua nếu trình duyệt chưa cho tua trước khi tương tác
          }
        }
        this.renderFrame();
        if (this.onUpdateUI) this.onUpdateUI();
      });

      v.addEventListener('seeked', () => {
        this.renderFrame();
        if (this.onUpdateUI) this.onUpdateUI();
      });

      v.addEventListener('timeupdate', () => {
        this.renderFrame();
        if (this.onUpdateUI) this.onUpdateUI();
      });

      v.addEventListener('error', () => {
        this.videoError = true;
        this.isPlaying = false;
        this.renderFrame();
        if (this.onUpdateUI) this.onUpdateUI();
      });

      this.video = v;
    }

    getEffectiveDuration() {
      return this.videoDuration;
    }

    getEffectiveTime() {
      return this.video ? this.video.currentTime : 0;
    }

    isSoundEnabled() {
      return this.videoAudioEnabled;
    }

    getActiveDisplayInfo() {
      const segs = (this.videoConfig && this.videoConfig.segments) || [];
      const t = this.getEffectiveTime();
      let segIdx = 0;
      for (let i = 0; i < segs.length; i++) {
        if (t >= segs[i].time) segIdx = i;
      }
      const seg = segs[segIdx];
      return {
        index: segIdx,
        title: seg ? seg.title : (this.videoConfig && this.videoConfig.title) || 'Phim tư liệu Việt Bắc 1947',
        currentTime: t,
        duration: this.getEffectiveDuration()
      };
    }

    jumpToSegment(idx) {
      const segs = (this.videoConfig && this.videoConfig.segments) || [];
      const target = segs[idx];
      if (this.video && target) {
        try {
          this.video.currentTime = Math.min(Math.max(0, target.time), Math.max(0, this.videoDuration - 0.1));
        } catch (_) {}
      }
      this.renderFrame();
      if (this.onUpdateUI) this.onUpdateUI();
    }

    jumpToChapter(idx) {
      this.jumpToSegment(idx);
    }

    togglePlay() {
      if (!this.video || this.videoError) return;
      SpeechHelper.stop();
      if (this.video.paused || this.video.ended) {
        this.video.muted = !this.videoAudioEnabled;
        const p = this.video.play();
        this.isPlaying = true;
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Nếu trình duyệt chặn tự phát có tiếng, tự chuyển sang phát tắt tiếng
            this.video.muted = true;
            this.videoAudioEnabled = false;
            const p2 = this.video.play();
            if (p2 && typeof p2.catch === 'function') {
              p2.catch(() => {
                this.isPlaying = false;
                if (this.onUpdateUI) this.onUpdateUI();
              });
            }
            if (this.onUpdateUI) this.onUpdateUI();
          });
        }
      } else {
        this.video.pause();
        this.isPlaying = false;
      }
      if (this.onUpdateUI) this.onUpdateUI();
    }

    toggleNarration() {
      this.videoAudioEnabled = !this.videoAudioEnabled;
      if (this.video) this.video.muted = !this.videoAudioEnabled;
      return this.videoAudioEnabled;
    }

    seekPercent(pct) {
      const dur = this.getEffectiveDuration();
      if (this.video && dur > 0) {
        try {
          this.video.currentTime = Math.max(0, Math.min(dur - 0.1, (pct / 100) * dur));
        } catch (_) {}
      }
      this.renderFrame();
      if (this.onUpdateUI) this.onUpdateUI();
    }

    update() {
      this.isPlaying = Boolean(this.video && !this.video.paused && !this.video.ended);
      if (this.isPlaying && this.onUpdateUI) this.onUpdateUI();
      this.renderFrame();
    }

    renderFrame() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;

      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, W, H);

      let drewVideo = false;
      if (this.video && this.video.readyState >= 2 && this.video.videoWidth > 0 && this.video.videoHeight > 0) {
        const vw = this.video.videoWidth;
        const vh = this.video.videoHeight;
        const scale = Math.min(W / vw, H / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        const dx = (W - dw) / 2;
        const dy = (H - dh) / 2;
        try {
          ctx.drawImage(this.video, dx, dy, dw, dh);
          drewVideo = true;
        } catch (_) {
          drewVideo = false;
        }
      }

      if (!drewVideo) {
        if (this.posterReady) {
          ctx.drawImage(this.posterImg, 0, 0, W, H);
        } else {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#1f1814');
          g.addColorStop(1, '#090b0f');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f5d388';
        ctx.textAlign = 'center';
        ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          this.videoError
            ? 'Không tải được video tư liệu (assets/video-viet-bac-1947.mp4).'
            : 'Đang nạp video Chiến dịch Việt Bắc Thu - Đông 1947...',
          W / 2,
          H / 2
        );
        ctx.textAlign = 'left';
      }

      if (!this.isPlaying && !this.videoError) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 10, 14, 0.56)';
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 211, 136, 0.85)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath();
        ctx.moveTo(W / 2 - 12, H / 2 - 18);
        ctx.lineTo(W / 2 - 12, H / 2 + 18);
        ctx.lineTo(W / 2 + 19, H / 2);
        ctx.closePath();
        ctx.fill();

        const botGrad = ctx.createLinearGradient(0, H - 78, 0, H);
        botGrad.addColorStop(0, 'rgba(0,0,0,0)');
        botGrad.addColorStop(1, 'rgba(0,0,0,0.78)');
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, H - 78, W, 78);
        ctx.fillStyle = '#f5eedc';
        ctx.textAlign = 'center';
        ctx.font = '600 15px "Be Vietnam Pro", sans-serif';
        ctx.fillText('PHIM TƯ LIỆU: CHIẾN DỊCH VIỆT BẮC THU - ĐÔNG 1947 (05:12) • Nhấn Phát phim để trình chiếu', W / 2, H - 22);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      const dur = Math.max(0.1, this.getEffectiveDuration());
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, H - 3, W, 3);
      ctx.fillStyle = '#dfb86c';
      ctx.fillRect(0, H - 3, W * Math.min(1, this.getEffectiveTime() / dur), 3);

      if (this.mirrorCanvas) {
        const mCtx = this.mirrorCanvas.getContext('2d');
        mCtx.drawImage(this.canvas, 0, 0, this.mirrorCanvas.width, this.mirrorCanvas.height);
      }
    }
  }

  global.CinemaEngine = CinemaEngine;
})(window);
