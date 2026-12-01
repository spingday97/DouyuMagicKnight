(function () {
  'use strict';

  // === 1. 顶部保险丝与自带 rAF 探针 ===
  const __mkShellCfg = (window.__mkShellCfg = window.__mkShellCfg || {
    enabled: true,
    killSwitch: false,
    version: '7.5.2',
  });
  const __mkWDCfg = (window.__mkWDCfg = window.__mkWDCfg || {
    enabled: true,
    stallMs: 12000,
    maxRestarts: 3,
    restarts: 0,
  });
  if (__mkShellCfg.killSwitch || __mkShellCfg.enabled === false) {
    return;
  }

  const __mkWDRaf = (window.__mkWDRaf = window.__mkWDRaf || {
    installed: false,
    frames: 0,
    lastTs: Date.now(),
    lastPerf: typeof performance !== 'undefined' ? performance.now() : 0,
    rafId: 0,
  });
  if (!__mkWDRaf.installed && typeof window.requestAnimationFrame === 'function') {
    __mkWDRaf.installed = true;
    const _origRaf = window.requestAnimationFrame.bind(window);
    const _wdTick = function (ts) {
      __mkWDRaf.frames++;
      __mkWDRaf.lastTs = Date.now();
      __mkWDRaf.lastPerf = ts || (typeof performance !== 'undefined' ? performance.now() : 0);
      if (__mkShellCfg && !__mkShellCfg.killSwitch) {
        __mkWDRaf.rafId = _origRaf(_wdTick);
      }
    };
    __mkWDRaf.rafId = _origRaf(_wdTick);
  }
  const antiPauseSetup = () => { const on = () => { try { return flagOn('focusKeep'); } catch (_) { return true; } }; const hook = (doc, win) => { if (!doc || doc.__mkAntiPause) return; doc.__mkAntiPause = true; ['hidden', 'visibilityState', 'webkitHidden', 'webkitVisibilityState'].forEach((k) => { const v = k === 'hidden' || k === 'webkitHidden' ? false : 'visible'; try { const d = Object.getOwnPropertyDescriptor(doc, k) || Object.getOwnPropertyDescriptor(Document.prototype, k); if (d && d.configurable === false) return; const g = d && d.get; Object.defineProperty(doc, k, { configurable: true, get() { return on() ? v : (g ? g.call(this) : undefined); } }); } catch (_) {} }); const stop = (e) => { if (!on()) return; try { e.stopImmediatePropagation(); e.stopPropagation(); } catch (_) {} }; try { doc.addEventListener('visibilitychange', stop, true); doc.addEventListener('webkitvisibilitychange', stop, true); doc.addEventListener('blur', stop, true); } catch (_) {} if (win && !win.__mkAntiPauseBlur) { win.__mkAntiPauseBlur = true; try { win.addEventListener('blur', stop, true); } catch (_) {} } }; try { hook(document, window); } catch (_) {} }; antiPauseSetup();
  
  // === 2. CONFIG 完整常量 ===
  const ORIGIN_BASE = (typeof window !== 'undefined' && window.location && window.location.origin && !/^file:|^about:/i.test(window.location.origin))
    ? window.location.origin
    : ('https://' + 'wconf.douyucdn.cn');

  const CONFIG = {
    CFG_KEY: 'mk_idle_cfg_v7',
    LEGACY_CFG_KEYS: ['mk_idle_cfg_v6', 'mk_idle_cfg_v5', 'mk_idle_cfg_v4', 'mk_idle_cfg_v3'],
    GAME_IFRAME_SELECTOR: 'iframe[src*="vibe-lab-act"]',
    DEFAULT_ROOM_ID: '11921577',
    HOME_URL_FALLBACK: ORIGIN_BASE + '/?rid=11921577',
    LOOP_MS: 1500,
    IDLE_LOOP_MS: 2000,
    VERIFY_DELAY_MS: 1200,
    SELECT_TIMEOUT_MS: 6000,
    START_DELAY_MS: 4000,
    RELOAD_YIELD_MS: 10000,
    PICKUP_BOOST_RADIUS: 1200,
    CHEST_PICKUP_RADIUS_DEFAULT: 20000,
    START_BTN_PATTERNS: [
      /开始战斗|开始游戏|进入战斗|继续战斗|立即挑战|挑战|开始/i,
    ],
    ATK_PATTERNS: [
      /攻击|伤害|暴击|攻速|范围|穿透|弹道|连射|分裂|冷却|CD|拾取|经验|生命|回血|护盾/i,
    ],
    PICKUP_NAME: 'propRadius',
    DEFAULT_SKILL_PRIORITY: [
      '圣光', '雷电', '火球', '飞刀', '冰锥', '回旋镖',
      '攻击', '攻速', '暴击', '范围', '冷却', '生命',
    ],
    SKILL_ALIASES: {
      圣光: ['圣光术', '神圣之光', '圣盾'],
      雷电: ['落雷', '闪电链', '雷击'],
      火球: ['烈焰球', '火弹', '爆裂火球'],
      飞刀: ['苦无', '飞剑', '影刃'],
      冰锥: ['冰霜', '寒冰箭', '冰晶'],
      回旋镖: ['飞斧', '旋风斩', '月刃'],
    },
    HERO_ROSTER: [
      { id: 1, name: '魔法骑士', key: 'hero_1', unknown: false },
      { id: 2, name: '火焰法师', key: 'hero_2', unknown: false },
      { id: 3, name: '雷霆游侠', key: 'hero_3', unknown: false },
      { id: 4, name: '冰霜女巫', key: 'hero_4', unknown: false },
      { id: 5, name: '暗影刺客', key: 'hero_5', unknown: false },
      { id: 6, name: '圣光牧师', key: 'hero_6', unknown: false },
      { id: 7, name: '狂战剑士', key: 'hero_7', unknown: false },
      { id: 8, name: '机械猎手', key: 'hero_8', unknown: false },
      { id: 9, name: '秘法学者', key: 'hero_9', unknown: false },
      { id: 10, name: '风暴德鲁伊', key: 'hero_10', unknown: false },
      { id: 11, name: '血月领主', key: 'hero_11', unknown: false },
      { id: 12, name: '星界行者', key: 'hero_12', unknown: false },
      { id: 13, name: '龙裔战神', key: 'hero_13', unknown: false },
      { id: 14, name: '未知英雄14', key: 'hero_14', unknown: true },
      { id: 15, name: '未知英雄15', key: 'hero_15', unknown: true },
    ],
    PACE_TICK_MS: 200,
    PACE_ROUND_MAX_MS: 180000,
    PACE_IDLE_REST_MS: 3000,
    PACE_MAX_ROUNDS: 0,
    PACE_SETTLE_WAIT_MS: 2500,
    MOVE_TICK_MS: 120,
    MOVE_ENEMY_AVOID_RADIUS: 220,
    MOVE_BULLET_AVOID_RADIUS: 170,
    MOVE_BOSS_SAFETY_RADIUS: 340,
    MOVE_ARENA_HALF_W: 520,
    MOVE_ARENA_HALF_H: 760,
    MOVE_MANUAL_YIELD_MS: 2500,
    MOVE_STUCK_MS: 1800,
    BOX_AUTO_CHECK_MS: 20000,
    BOOST_INTERVAL_MS: 400,
    ATK_SCALE_DEFAULT: 1.4,
    HP_SCALE_DEFAULT: 1.4,
    HEAL_THRESHOLD: 0.55,
    HEAL_COOLDOWN_MS: 3000,
    HEAL_MAX_PER_ROUND: 30,
    STAT_PROBE_MS: 3000,
    BOOST_PRESETS: {
      off: { label: '原版', atkScale: 1.0, hpScale: 1.0, chestRadius: 0 },
      mild: { label: '轻度', atkScale: 1.25, hpScale: 1.25, chestRadius: 1200 },
      default: { label: '推荐', atkScale: 1.4, hpScale: 1.4, chestRadius: 20000 },
      high: { label: '强力', atkScale: 2.0, hpScale: 2.0, chestRadius: 20000 },
    },
    ROUND_PRESETS: [1, 5, 10, 20, 50, 0],
  };

  // === 3. 工具函数与查询透传包装 ===
  const LOG = (...args) => {
    try { console.log('[MK]', ...args); } catch (_) {}
  };
  const WARN = (...args) => {
    try { console.warn('[MK]', ...args); } catch (_) {}
  };
  const safe = (fn, fallback) => {
    try { return fn(); } catch (_) { return fallback; }
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const clampNum = (v, min, max, fallback) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };
  const clickElByText = (root, patterns, selector = 'button, [role="button"], a, div, span') => {
    if (!root || !root.querySelectorAll) return false;
    const list = Array.isArray(patterns) ? patterns : [patterns];
    const els = root.querySelectorAll(selector);
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (!el || el.offsetParent === null) continue;
      const txt = (el.innerText || el.textContent || '').trim();
      if (!txt || txt.length > 40) continue;
      for (let j = 0; j < list.length; j++) {
        const pat = list[j];
        if ((pat instanceof RegExp && pat.test(txt)) || (typeof pat === 'string' && txt.includes(pat))) {
          try { el.click(); return true; } catch (_) {}
        }
      }
    }
    return false;
  };

  const _memoStore = new Map();
  const memoTTL = (key, ttlMs, fn) => {
    const now = Date.now();
    const hit = _memoStore.get(key);
    if (hit && now - hit.ts < ttlMs && hit.val) {
      return hit.val;
    }
    const val = safe(fn, null);
    if (val) {
      _memoStore.set(key, { ts: now, val });
    } else {
      _memoStore.delete(key);
    }
    return val;
  };
  const memoNode = (key, ttlMs, fn) => {
    const node = memoTTL(key, ttlMs, fn);
    if (node && node.isValid !== false) return node;
    _memoStore.delete(key);
    const fresh = safe(fn, null);
    if (fresh && fresh.isValid !== false) {
      _memoStore.set(key, { ts: Date.now(), val: fresh });
      return fresh;
    }
    return null;
  };
  const memoActiveNode = (key, ttlMs, fn) => {
    const node = memoNode(key, ttlMs, fn);
    if (node && node.activeInHierarchy) return node;
    _memoStore.delete(key);
    const fresh = safe(fn, null);
    if (fresh && fresh.isValid !== false && fresh.activeInHierarchy) {
      _memoStore.set(key, { ts: Date.now(), val: fresh });
      return fresh;
    }
    return null;
  };
  const memoComp = (key, ttlMs, fn) => {
    const comp = memoTTL(key, ttlMs, fn);
    if (comp && comp.isValid !== false && (!comp.node || comp.node.isValid !== false)) return comp;
    _memoStore.delete(key);
    const fresh = safe(fn, null);
    if (fresh && fresh.isValid !== false) {
      _memoStore.set(key, { ts: Date.now(), val: fresh });
      return fresh;
    }
    return null;
  };
  const memoClear = (prefix) => {
    if (!prefix) {
      _memoStore.clear();
      return;
    }
    for (const k of _memoStore.keys()) {
      if (String(k).startsWith(prefix)) _memoStore.delete(k);
    }
  };

  // === 配置读写 ===
  const defaultCfg = () => ({
    enabled: true,
    autoStart: true,
    autoSkill: true,
    autoMove: true,
    autoBox: true,
    autoHeal: true,
    boostEnabled: true,
    lockHP: true, autoRevive: false, paceEnabled: false, sleepEnabled: false, autoSwitchHero: false, autoOpenBox: true,
    atkScale: CONFIG.ATK_SCALE_DEFAULT,
    hpScale: CONFIG.HP_SCALE_DEFAULT,
    chestRadius: CONFIG.CHEST_PICKUP_RADIUS_DEFAULT,
    healThreshold: CONFIG.HEAL_THRESHOLD,
    moveAvoidRadius: CONFIG.MOVE_ENEMY_AVOID_RADIUS,
    maxRounds: CONFIG.PACE_MAX_ROUNDS,
    heroId: 1,
    skillPriority: CONFIG.DEFAULT_SKILL_PRIORITY.slice(),
    roomId: CONFIG.DEFAULT_ROOM_ID,
    homeUrl: CONFIG.HOME_URL_FALLBACK,
    panelCollapsed: false,
    debug: false,
focusKeep: true, advOverride: false, advSkillMulti: {}, advFireDrop: -1, advMagnetDrop: -1, advHealthDrop: -1, advFireDmg: -1, advHealPct: -1, advMaxBoss: -1, advMaxRange: -1, advMaxNear: -1, advMaxProp: -1,
  });

  const migrateBadCfgKey = () => {
    safe(() => {
      const badKeys = ['undefined', 'null', 'mk_idle_cfg_undefined'];
      for (const bk of badKeys) {
        if (localStorage.getItem(bk) !== null) {
          localStorage.removeItem(bk);
        }
      }
    });
  };

  const migrateLegacyCfg = () => {
    return safe(() => {
      if (localStorage.getItem(CONFIG.CFG_KEY)) return null;
      for (const lk of CONFIG.LEGACY_CFG_KEYS) {
        const raw = localStorage.getItem(lk);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return Object.assign(defaultCfg(), parsed);
          }
        }
      }
      return null;
    }, null);
  };

  const loadCfg = () => {
    migrateBadCfgKey();
    const base = defaultCfg();
    const parsed = safe(() => {
      const raw = localStorage.getItem(CONFIG.CFG_KEY);
      return raw ? JSON.parse(raw) : null;
    }, null);
    if (parsed && typeof parsed === 'object') {
      return Object.assign(base, parsed);
    }
    const legacy = migrateLegacyCfg();
    if (legacy) {
      safe(() => localStorage.setItem(CONFIG.CFG_KEY, JSON.stringify(legacy)));
      return legacy;
    }
    return base;
  };

  const saveCfg = (cfg) => {
    const merged = Object.assign(defaultCfg(), cfg || state.cfg || {});
    state.cfg = merged;
    safe(() => localStorage.setItem(CONFIG.CFG_KEY, JSON.stringify(merged)));
    return merged;
  };

  const flagOn = (key, def = true) => typeof key === 'boolean' ? key : (state.cfg && state.cfg[key] !== undefined ? !!state.cfg[key] : def);

  // === state 对象 ===
  const state = {
    cfg: null,
    running: false,
    inFight: false,
    roundCount: 0,
    roundStartTs: 0,
    lastLoopTs: 0,
    lastBoxCheckTs: 0,
    lastHealTs: 0,
    healCountThisRound: 0,
    lastSelectTs: 0,
    lastReloadTs: 0,
    ownerId: 'mk_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now(),
    gameWin: null,
    statsTimer: 0,
    moveTimer: 0,
    paceTimer: 0,
    statProbe: {
      active: false,
      startTs: 0,
      done: false,
      baseATK: 0,
      baseHP: 0,
      wantATK: 0,
      wantHP: 0,
      lastSeenATK: 0,
      lastSeenHP: 0,
    },
    statusText: '初始化中',
    lastError: '',
  };
  state.cfg = loadCfg();

  // === 共享总线 ===
  const SHARED_LS_KEY = 'mk_shared_bus_v7';
  const SHARED_INFLIGHT_KEY = 'mk_shared_inflight_v7';

  const readSharedBus = () => {
    return safe(() => {
      const raw = localStorage.getItem(SHARED_LS_KEY);
      if (!raw) return {};
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : {};
    }, {});
  };

  const writeSharedBus = (patch) => {
    return safe(() => {
      const cur = readSharedBus();
      const next = Object.assign({}, cur, patch || {}, { updatedAt: Date.now() });
      localStorage.setItem(SHARED_LS_KEY, JSON.stringify(next));
      return next;
    }, {});
  };

  const lsBusField = (field, val) => {
    if (arguments.length >= 2) {
      writeSharedBus({ [field]: val });
      return val;
    }
    const bus = readSharedBus();
    return bus[field];
  };

  const pullShared = () => {
    const bus = readSharedBus();
    if (typeof bus.roundCount === 'number' && bus.roundCount > state.roundCount) {
      state.roundCount = bus.roundCount;
    }
    if (bus.cfgPatch && typeof bus.cfgPatch === 'object') {
      state.cfg = Object.assign(defaultCfg(), state.cfg || {}, bus.cfgPatch);
    }
    return bus;
  };

  const pushShared = (extra) => {
    return writeSharedBus(Object.assign({
      ownerId: state.ownerId,
      roundCount: state.roundCount,
      inFight: state.inFight,
      statusText: state.statusText,
      frames: __mkWDRaf ? __mkWDRaf.frames : 0,
    }, extra || {}));
  };

  const ensureBusInit = () => {
    const bus = readSharedBus();
    if (!bus || !bus.initAt) {
      writeSharedBus({
        initAt: Date.now(),
        ownerId: state.ownerId,
        roundCount: state.roundCount || 0,
        roomId: (state.cfg && state.cfg.roomId) || CONFIG.DEFAULT_ROOM_ID,
      });
    }
    safe(() => {
      const inflight = localStorage.getItem(SHARED_INFLIGHT_KEY);
      if (inflight) {
        const parsed = JSON.parse(inflight);
        if (parsed && parsed.ts && Date.now() - parsed.ts > 30000) {
          localStorage.removeItem(SHARED_INFLIGHT_KEY);
        }
      }
    });
  };
  ensureBusInit();

  // === 4. 游戏窗口与 Cocos 节点定位 ===
   const isGameWindow = (w) => {
    return safe(() => !!(w && !w.closed && w.cc && w.cc.director && typeof w.cc.director.getScene === 'function'), false);
  };

  const getGameWindow = () => {
    if (state.gameWin && isGameWindow(state.gameWin)) return state.gameWin;
    if (isGameWindow(window)) { state.gameWin = window; return window; }
    const frames = safe(() => document.querySelectorAll(CONFIG.GAME_IFRAME_SELECTOR), []);
    for (let i = 0; i < frames.length; i++) {
      const cw = safe(() => frames[i].contentWindow, null);
      if (isGameWindow(cw)) { state.gameWin = cw; return cw; }
    }
    const allFrames = safe(() => document.querySelectorAll('iframe'), []);
    for (let i = 0; i < allFrames.length; i++) {
      const cw = safe(() => allFrames[i].contentWindow, null);
      if (isGameWindow(cw)) { state.gameWin = cw; return cw; }
    }
    return null;
  };

  const getFightNode = (w) => {
    const win = w || getGameWindow();
    if (!win || !win.cc || !win.cc.director) return null;
    return safe(() => {
      const scene = win.cc.director.getScene();
      const cnv = scene && scene.getChildByName('Canvas');
      const par = cnv && cnv.getChildByName('parent');
      return (par && par.getChildByName('fight')) || null;
    }, null);
  };

  const getFightS = (w) => {
    const win = w || getGameWindow();
    if (!win) return null;
    return safe(() => {
      const fight = getFightNode(win);
      if (!fight) return null;
      return (fight._components || []).filter(Boolean)
        .find(x => x && typeof x.getServerSkillChoiceOptions === 'function') || null;
    }, null);
  };

  const getPauseNode = (w) => {
    const win = w || getGameWindow();
    if (!win || !win.cc || !win.cc.director) return null;
    return safe(() => {
      const scene = win.cc.director.getScene();
      if (!scene) return null;
      const cnv = scene.getChildByName('Canvas');
      const candidates = [];
      const pp = cnv && cnv.getChildByName('popupParent');
      if (pp) candidates.push(pp.getChildByName('fightPause'));
      const par = cnv && cnv.getChildByName('parent');
      if (par) candidates.push(par.getChildByName('fightPause'));
      for (let i = 0; i < candidates.length; i++) {
        if (candidates[i] && candidates[i].active) return candidates[i];
      }
      return null;
    }, null);
  };

  const getPopupNode = (w) => {
    const win = w || getGameWindow();
    if (!win || !win.cc || !win.cc.director) return null;
    const byPath = safe(() => {
      const scene = win.cc.director.getScene();
      const canvas = scene && scene.getChildByName('Canvas');
      const pp = canvas && canvas.getChildByName('popupParent');
      if (!pp || !pp.children) return null;
      return (pp.children || []).filter(Boolean).find(n => n.name === 'fightUpLevel' && n.active) || null;
    }, null);
    if (byPath) return byPath;
    return safe(() => {
      const scene = win.cc.director.getScene();
      if (!scene) return null;
      let found = null;
      const walk = (n) => {
        if (found || !n) return;
        if (n.name === 'fightUpLevel' && n.active) { found = n; return; }
        const cs = n.children;
        if (cs) for (let i = 0; i < cs.length; i++) walk(cs[i]);
      };
      walk(scene);
      return found;
    }, null);
  };

  const getPopupComp = (node) => {
    if (!node) return null;
    return safe(() => (node._components || []).filter(Boolean)
      .find(c => c && Array.isArray(c.cardItems) && typeof c.selectCard === 'function'), null);
  };

  const findPlayerCtl = (w) => {
    const win = w || getGameWindow();
    if (!win || !win.cc || !win.cc.director) return null;
    const byPath = safe(() => {
      const fight = getFightNode(win);
      const fp = fight && fight.getChildByName('parent');
      const rp = fp && fp.getChildByName('roleParent');
      const player = rp && rp.getChildByName('playerRole');
      return (player && (player._components || []).filter(Boolean)
        .find(c => c && typeof c.propRadius === 'number')) || null;
    }, null);
    if (byPath) return byPath;
    return safe(() => {
      const scene = win.cc.director.getScene();
      if (!scene) return null;
      let found = null;
      const walk = (n) => {
        if (found || !n) return;
        const comps = n._components || [];
        for (let i = 0; i < comps.length; i++) {
          const c = comps[i];
          if (c && typeof c.propRadius === 'number') { found = c; return; }
        }
        const cs = n.children;
        if (cs) for (let i = 0; i < cs.length; i++) walk(cs[i]);
      };
      walk(scene);
      return found;
    }, null);
  };

  const getPlayerObj = (w) => {
    const win = w || getGameWindow();
    if (!win) return null;
    const ok = (o) => !!(o && o.data && typeof o.propRadius === 'number');
    const c1 = safe(() => findPlayerCtl(win), null);
    if (ok(c1)) return c1;
    const fs = safe(() => getFightS(win), null);
    const c2 = fs ? fs.player : null;
    if (ok(c2)) return c2;
    return safe(() => {
      const scene = win.cc.director.getScene();
      if (!scene) return null;
      const stack = [scene];
      let guard = 0;
      while (stack.length && guard++ < 30000) {
        const n = stack.pop();
        if (!n) continue;
        const comps = n._components || [];
        for (let i = 0; i < comps.length; i++) { if (ok(comps[i])) return comps[i]; }
        const cs = n.children;
        if (cs) for (let i = 0; i < cs.length; i++) stack.push(cs[i]);
      }
      return null;
    }, null);
  };

  // === 5. boostStats 与 applyStats(w) ===
  const ownsGame = (w) => {
    const bus = readSharedBus();
    const now = Date.now();
    if (!bus.ownerId || bus.ownerId === state.ownerId || !bus.updatedAt || now - bus.updatedAt > 15000) {
      if (bus.ownerId !== state.ownerId) {
        writeSharedBus({ ownerId: state.ownerId });
      }
      return true;
    }
    return false;
  };

  const releaseGameResources = (w) => {
    if (state.statsTimer) {
      clearInterval(state.statsTimer);
      state.statsTimer = 0;
    }
    if (state.moveTimer) {
      clearInterval(state.moveTimer);
      state.moveTimer = 0;
    }
    state.statProbe.active = false;
    state.statProbe.done = false;
    const win = w || getGameWindow();
    if (win) {
      safe(() => mReleaseJoystick(getFightView(win)));
    }
  };

  const boostStats = (w, opts) => {
    const win = w || getGameWindow();
    if (!win) return false;
    const p = getPlayerObj(win);
    if (!p || !p.data) return false;
    const d = p.data;
    const rawDef = d.default; const def = typeof rawDef === 'string' ? safe(() => JSON.parse(rawDef), {}) : (rawDef || {});
    const cfg = state.cfg || defaultCfg();

    const atkScale = clampNum(opts && opts.atkScale !== undefined ? opts.atkScale : cfg.atkScale, 1.0, 10.0, CONFIG.ATK_SCALE_DEFAULT);
    const hpScale = clampNum(opts && opts.hpScale !== undefined ? opts.hpScale : cfg.hpScale, 1.0, 10.0, CONFIG.HP_SCALE_DEFAULT);
    const chestRadius = clampNum(opts && opts.chestRadius !== undefined ? opts.chestRadius : cfg.chestRadius, 0, 50000, CONFIG.CHEST_PICKUP_RADIUS_DEFAULT);

    const now = Date.now();
    const sp = state.statProbe;

    if (!sp.active) {
      sp.active = true;
      sp.startTs = now;
      sp.done = false;
      sp.baseATK = Number(d.ATK) || 0;
      sp.baseHP = Number(def.HP || d.HP) || 0;
      sp.wantATK = Math.round(sp.baseATK * atkScale);
      sp.wantHP = Math.round(sp.baseHP * hpScale);
      sp.lastSeenATK = sp.baseATK;
      sp.lastSeenHP = sp.baseHP;
    }

    if (!sp.done && now - sp.startTs >= CONFIG.STAT_PROBE_MS) {
      sp.done = true;
    }

    // 升级上浮修复：探测期结束后若 d.ATK > wantATK 或 d.default.HP > wantHP 则按游戏新值同步上浮基线而不压回开局值
    if (sp.done) {
      if (typeof d.ATK === 'number' && d.ATK > sp.wantATK) {
        sp.baseATK = Math.max(sp.baseATK, d.ATK / atkScale);
        sp.wantATK = d.ATK;
      }
      if (typeof def.HP === 'number' && def.HP > sp.wantHP) {
        sp.baseHP = Math.max(sp.baseHP, def.HP / hpScale);
        sp.wantHP = def.HP;
      }
    }

    if (flagOn('boostEnabled')) {
      if (sp.wantATK > 0 && typeof d.ATK === 'number' && d.ATK < sp.wantATK) {
        d.ATK = sp.wantATK;
      }
      if (sp.wantHP > 0 && typeof def.HP === 'number' && def.HP < sp.wantHP) {
        const ratio = def.HP > 0 ? Math.min(1, (Number(d.HP) || 0) / def.HP) : 1;
        def.HP = sp.wantHP;
        if (typeof d.HP === 'number') {
          d.HP = Math.max(d.HP, Math.round(sp.wantHP * ratio));
        }
      }
      if (chestRadius > 0 && typeof p[CONFIG.PICKUP_NAME] === 'number' && p[CONFIG.PICKUP_NAME] < chestRadius) {
        p[CONFIG.PICKUP_NAME] = chestRadius;
      } else if (typeof p[CONFIG.PICKUP_NAME] === 'number' && p[CONFIG.PICKUP_NAME] < CONFIG.PICKUP_BOOST_RADIUS) {
        p[CONFIG.PICKUP_NAME] = CONFIG.PICKUP_BOOST_RADIUS;
      }
    }
    if (flagOn('lockHP', false)) {
      const maxHP = Math.max(Number(sp.wantHP) || 0, Number(sp.baseHP) || 0, Number(def.HP) || 0, Number(d.HP) || 0);
      if (maxHP > 0) { if (Number(d.HP) !== maxHP) boostStats.heals++; if (d.default && typeof d.default === 'object' && Number(d.default.HP) < maxHP) d.default.HP = maxHP; const _fc = getFightS(win); if (_fc && _fc.launchData && _fc.launchData.hero) _fc.launchData.hero.hp = maxHP;
        d.HP = maxHP;
        
      }
    }

    // 低血量自动回血保护
    if (flagOn('autoHeal') && typeof d.HP === 'number' && typeof def.HP === 'number' && def.HP > 0) {
      const healThreshold = clampNum(cfg.healThreshold, 0.1, 0.95, CONFIG.HEAL_THRESHOLD);
      if (
        d.HP > 0 &&
        d.HP / def.HP < healThreshold &&
        state.healCountThisRound < CONFIG.HEAL_MAX_PER_ROUND &&
        now - state.lastHealTs >= CONFIG.HEAL_COOLDOWN_MS
      ) {
        d.HP = Math.min(def.HP, Math.round(d.HP + def.HP * 0.35));
        state.lastHealTs = now;
        state.healCountThisRound++;
      }
    }

    sp.lastSeenATK = Number(d.ATK) || 0;
    sp.lastSeenHP = Number(d.HP) || 0;
    return true;
  };

  const applyStats = (w) => {
    const win = w || getGameWindow();
    if (!win || !ownsGame(win)) return false;
    const ok = safe(() => boostStats(win), false); const sp = state.statProbe; const probing = Boolean(sp && sp.active && !sp.done); if (flagOn('advOverride', false) && !probing) { safe(() => { const cfg = state.cfg || defaultCfg(); const p = getPlayerObj(win); const d = p && p.data; if (d && cfg.advSkillMulti != null) { let m = cfg.advSkillMulti; if (typeof m === 'string') { const s = m.trim(); m = s ? JSON.parse(s) : null; } if (m && typeof m === 'object' && Object.keys(m).length > 0) d.skillDamageMultipliers = Object.assign({}, d.skillDamageMultipliers || {}, m); } const fc = getFightS(win); if (fc) { const dc = fc.launchData && fc.launchData.localPropDropConfig; if (dc && typeof dc === 'object') { const toProb = (v) => { const n = Number(v); if (!Number.isFinite(n) || n < 0) return -1; return n > 1 ? Math.min(1, n / 100) : n; }; let fDrop = toProb(cfg.advFireDrop); let mDrop = toProb(cfg.advMagnetDrop); let hDrop = toProb(cfg.advHealthDrop); const dropSum = (fDrop >= 0 ? fDrop : 0) + (mDrop >= 0 ? mDrop : 0) + (hDrop >= 0 ? hDrop : 0); if (dropSum > 0.75) { const scale = 0.75 / dropSum; if (fDrop >= 0) fDrop *= scale; if (mDrop >= 0) mDrop *= scale; if (hDrop >= 0) hDrop *= scale; } if (fDrop >= 0) dc.fireDropProbability = fDrop; if (mDrop >= 0) dc.magnetDropProbability = mDrop; if (hDrop >= 0) dc.healthPotionDropProbability = hDrop; if (Number(cfg.advFireDmg) >= 0) dc.fireDamageMultiplier = Number(cfg.advFireDmg); const hPct = toProb(cfg.advHealPct); if (hPct >= 0) dc.healthPotionMaxHpRecoveryRatio = hPct; } if (Number(cfg.advMaxBoss) >= 0) fc.maxEnemyBossNum = Number(cfg.advMaxBoss); if (Number(cfg.advMaxRange) >= 0) fc.maxEnemyRangeNum = Number(cfg.advMaxRange); if (Number(cfg.advMaxNear) >= 0) fc.maxEnemyNearNum = Number(cfg.advMaxNear); if (Number(cfg.advMaxProp) >= 0) fc.maxPropNum = Number(cfg.advMaxProp); } }); } return ok;
  };

  const updateStatsTimer = (w) => {
    const shouldRun = Boolean(state.running && (flagOn('boostEnabled') || flagOn('lockHP', false) || flagOn('autoHeal')));
    const interval = flagOn('lockHP', false) ? 100 : CONFIG.BOOST_INTERVAL_MS; if (shouldRun && (!state.statsTimer || state.statsTimerInterval !== interval)) { if (state.statsTimer) clearInterval(state.statsTimer); state.statsTimerInterval = interval;
      state.statsTimer = setInterval(() => {
        if (!state.running) return;
        applyStats(w || getGameWindow());
      }, interval);
    } else if (!shouldRun && state.statsTimer) {
      clearInterval(state.statsTimer);
      state.statsTimer = 0; state.statsTimerInterval = 0;
    }
  };

  // === 6. moveState 与真实走位避伤 AI ===
  const moveState = {
    lastManualTs: 0,
    manualInstalledWin: null,
    lastDirX: 0,
    lastDirY: 0,
    lastPosX: 0,
    lastPosY: 0,
    lastMoveTs: 0,
    stuckSinceTs: 0,
    driving: false,
  };

  const getFightView = (w) => {
    const win = w || getGameWindow();
    if (!win) return null;
    return memoTTL('fightView', 400, () => { const v = (win.app && typeof win.app.getView === 'function') ? safe(() => win.app.getView('fight'), null) : null; if (v && v.joystickInput) return v; const fs = getFightS(win); return (fs && fs.joystickInput) ? fs : v; });
  };

  const mCollectBullets = (w) => {
    const win = w || getGameWindow();
    if (!win || typeof win.G !== 'function') return [];
    const skillMod = safe(() => win.G('skill'), null);
    if (!skillMod) return [];
    const rawList = skillMod.bullets || skillMod.enemyBullets || skillMod.skills || skillMod.list || [];
    const out = [];
    if (!Array.isArray(rawList)) return out;
    for (let i = 0; i < rawList.length; i++) {
      const b = rawList[i];
      if (!b || b.isValid === false) continue;
      if (b.camp === 1 || b.isPlayer || b.isHero) continue;
      const node = b.node || b;
      const x = Number(node.x !== undefined ? node.x : (b.x || 0));
      const y = Number(node.y !== undefined ? node.y : (b.y || 0));
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const vx = Number(b.vx || (b.dir && b.dir.x * (b.speed || 260)) || 0);
      const vy = Number(b.vy || (b.dir && b.dir.y * (b.speed || 260)) || 0);
      const radius = Number(b.radius || b.r || 36);
      out.push({ x, y, vx, vy, radius });
    }
    return out;
  };

  const mCollectEnemies = (w) => {
    const win = w || getGameWindow();
    if (!win || typeof win.G !== 'function') return [];
    const fightMod = safe(() => win.G('fight'), null);
    const roles = fightMod && fightMod.roles;
    const out = [];
    if (!Array.isArray(roles)) return out;
    for (let i = 0; i < roles.length; i++) {
      const r = roles[i];
      if (!r || r.isValid === false || r.isPlayer || r.isHero || r.camp === 1) continue;
      if (r.data && typeof r.data.HP === 'number' && r.data.HP <= 0) continue;
      const node = r.node || r;
      if (node && node.activeInHierarchy === false) continue;
      const x = Number(node.x !== undefined ? node.x : (r.x || 0));
      const y = Number(node.y !== undefined ? node.y : (r.y || 0));
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const isBoss = Boolean(r.isBoss || (r.data && (r.data.isBoss || r.data.type === 'boss')) || /boss/i.test(r.name || ''));
      const dashing = Boolean(r.isDashing || r.dashing || r.charging || (r.state && /dash|charge|rush/i.test(String(r.state))));
      const dirX = Number((r.dir && r.dir.x) || r.vx || 0);
      const dirY = Number((r.dir && r.dir.y) || r.vy || 0);
      const radius = Number(r.radius || (isBoss ? 75 : 34));
      out.push({ x, y, isBoss, dashing, dirX, dirY, radius });
    }
    return out;
  };

  const mMoveProfile = (w, player) => {
    const d = player && player.data;
    const defHP = (d && d.default && d.default.HP) || (d && d.HP) || 1;
    const curHP = (d && d.HP) || defHP;
    const hpRatio = clampNum(curHP / Math.max(1, defHP), 0, 1, 1);
    const urgent = hpRatio < 0.45;
    return {
      hpRatio,
      urgent,
      speed: urgent ? 340 : 280,
      avoidWeight: urgent ? 1.5 : 1.0,
      centerPull: 0.18,
    };
  };

  const mBossSafetyRadius = (enemy, avoidRadius) => {
    const base = clampNum(avoidRadius, 60, 2000, CONFIG.MOVE_ENEMY_AVOID_RADIUS);
    const isFinal = Boolean(enemy && (enemy.isFinalBoss || enemy.finalBoss || (enemy.data && (enemy.data.isFinalBoss || enemy.data.finalBoss)) || /final/i.test(String((enemy && enemy.name) || ''))));
    const minBossR = isFinal ? 290 : 240;
    return Math.max(minBossR, CONFIG.MOVE_BOSS_SAFETY_RADIUS || 0, base * 1.45, (enemy && enemy.radius ? enemy.radius * 3 : 0));
  };

  const mBossDashPenalty = (nx, ny, enemies, avoidRadius) => {
    let penalty = 0;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
     const isDashing = Boolean(e.dashing || e.dash || e.dashTelegraph || (e.state && /dash|charge|rush|telegraph/i.test(String(e.state))));
      if (!e.isBoss && !isDashing) continue;
      const safeR = mBossSafetyRadius(e, avoidRadius);
      const dx = nx - e.x;
      const dy = ny - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist < safeR) {
        penalty += (safeR - dist) * (isDashing ? 6.0 : 3.2);
      }
      if (isDashing && (e.dirX !== 0 || e.dirY !== 0)) {
        const len = Math.hypot(e.dirX, e.dirY) || 1;
        const ux = e.dirX / len;
        const uy = e.dirY / len;
        const proj = dx * ux + dy * uy;
        if (proj > 0 && proj < safeR * 1.6) {
          const perp = Math.abs(dx * uy - dy * ux);
          if (perp < safeR * 0.65) {
            penalty += (safeR * 0.65 - perp) * 8.0;
          }
        }
      }
    }
    return penalty;
  };

  const mClosestApproach = (px, py, dx, dy, bx, by, vx, vy, horizon = 0.65) => {
    const rvx = dx - vx;
    const rvy = dy - vy;
    const rx = px - bx;
    const ry = py - by;
    const vv = rvx * rvx + rvy * rvy;
    let t = 0;
    if (vv > 1e-4) {
      t = clampNum(-(rx * rvx + ry * rvy) / vv, 0, horizon, 0);
    }
    const cx = rx + rvx * t;
    const cy = ry + rvy * t;
    return Math.hypot(cx, cy);
  };

  const mScoreDir = (px, py, angle, enemies, bullets, profile, avoidRadius) => {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const step = 90;
    const nx = px + ux * step;
    const ny = py + uy * step;

    let score = 0;

    // 场地边界惩罚
    const halfW = CONFIG.MOVE_ARENA_HALF_W;
    const halfH = CONFIG.MOVE_ARENA_HALF_H;
    if (Math.abs(nx) > halfW) score -= (Math.abs(nx) - halfW) * 12;
    if (Math.abs(ny) > halfH) score -= (Math.abs(ny) - halfH) * 12;

    // 轻微向场中靠拢，避免长期贴墙角
    score -= Math.hypot(nx, ny) * profile.centerPull;

    // 敌人避让
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const d = Math.hypot(nx - e.x, ny - e.y);
    if (e.isBoss) {
        const hardR = mBossSafetyRadius(e, avoidRadius);
        const warnR = Math.max(520, hardR + 220);
        if (d < hardR) {
          score -= 1e9;
        } else if (d < warnR) {
          const r = (warnR - d) / warnR;
          score -= 35000 * r * r;
        }
      } else if (d < avoidRadius) {
        score -= (avoidRadius - d) * 4.5 * profile.avoidWeight;
    }
    }

    // Boss 冲锋惩罚
    score -= mBossDashPenalty(nx, ny, enemies, avoidRadius);

    // 弹幕最近接近距离避伤
    const bulletSafe = CONFIG.MOVE_BULLET_AVOID_RADIUS;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const ca = mClosestApproach(px, py, ux * profile.speed, uy * profile.speed, b.x, b.y, b.vx, b.vy, 0.7);
      const minD = bulletSafe + (b.radius || 30);
      if (ca < minD) {
        score -= (minD - ca) * 7.5 * profile.avoidWeight;
      }
    }

    // 方向平滑奖励，减少高频抖动
    if (moveState.lastDirX !== 0 || moveState.lastDirY !== 0) {
      const dot = ux * moveState.lastDirX + uy * moveState.lastDirY;
      score += dot * 28;
    }

    return score;
  };

  const mComputeDir = (w, player, enemies, bullets) => {
    const pNode = player.node || player;
    const px = Number(pNode.x || 0);
    const py = Number(pNode.y || 0);
    const avoidRadius = clampNum(state.cfg && state.cfg.moveAvoidRadius, 60, 2000, CONFIG.MOVE_ENEMY_AVOID_RADIUS);
    const profile = mMoveProfile(w, player);
    const bosses = enemies.filter(e => e.isBoss);
    if (bosses.length > 0) {
      let nearestBoss = null;
let nearestDist = Infinity;
for (let i = 0; i < bosses.length; i++) {
const b = bosses[i];
const dist = Math.hypot(px - b.x, py - b.y);
if (dist < nearestDist) {
nearestDist = dist;
nearestBoss = b;
}
}
      if (nearestBoss && nearestDist < 520) {
        const len = nearestDist || 1;
        const ax = (px - nearestBoss.x) / len;
        const ay = (py - nearestBoss.y) / len;
        const dotT = moveState.lastDirX * (-ay) + moveState.lastDirY * ax;
        const side = dotT >= 0 ? 1 : -1;
        const tx = -ay * side;
        const ty = ax * side;
        let ux = ax + tx * 0.35;
        let uy = ay + ty * 0.35;
        const uLen = Math.hypot(ux, uy) || 1;
        ux /= uLen;
        uy /= uLen;
        const smooth = nearestDist < 360 ? 0.1 : 0.5;
        const hasLast = moveState.lastDirX !== 0 || moveState.lastDirY !== 0;
        let fx = hasLast ? (moveState.lastDirX * smooth + ux * (1 - smooth)) : ux;
        let fy = hasLast ? (moveState.lastDirY * smooth + uy * (1 - smooth)) : uy;
        const fLen = Math.hypot(fx, fy) || 1;
        fx /= fLen;
        fy /= fLen;
        moveState.lastDirX = fx;
        moveState.lastDirY = fy;
        return { x: fx, y: fy };
      }
    }
    let needMove = false;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const r = e.isBoss ? mBossSafetyRadius(e, avoidRadius) : avoidRadius;
      if (Math.hypot(px - e.x, py - e.y) < r * 1.15) {
        needMove = true;
        break;
      }
    }
    if (!needMove) {
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (Math.hypot(px - b.x, py - b.y) < CONFIG.MOVE_BULLET_AVOID_RADIUS * 1.4) {
          needMove = true;
          break;
        }
      }
    }
    if (!needMove) return null;

    const dirs = 16;
    let bestAngle = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < dirs; i++) {
      const ang = (Math.PI * 2 * i) / dirs;
      const sc = mScoreDir(px, py, ang, enemies, bullets, profile, avoidRadius);
      if (sc > bestScore) {
        bestScore = sc;
        bestAngle = ang;
      }
    }

    const dx = Math.cos(bestAngle);
    const dy = Math.sin(bestAngle);
    moveState.lastDirX = dx;
    moveState.lastDirY = dy;
    return { x: dx, y: dy };
  };

  const mDriveJoystick = (view, dx, dy) => {
    if (!view) return false;
    const mag = 0.84 + Math.random() * 0.16;
    const jx = clampNum(dx * mag, -1, 1, 0);
    const jy = clampNum(dy * mag, -1, 1, 0);
    const j = view && view.joystickInput; if (!j) return false; const r = Number(j.maxR) || 60; j.isUse = true; if (j.node) j.node.opacity = 255; if (j.dir) { j.dir.x = jx; j.dir.y = jy; j.dir.z = 0; } if (j.stickNode && typeof j.stickNode.setPosition === 'function') { j.stickNode.setPosition(jx * r, jy * r, 0); }
    moveState.driving = true;
    return true;
  };

  const mReleaseJoystick = (view) => {
    if (!moveState.driving) return;
    moveState.driving = false;
    if (!view) return;
    const j = view && view.joystickInput; if (!j) return; if (typeof j.deactiveTouch === 'function') { j.deactiveTouch(); } else { j.isUse = false; if (j.dir) { j.dir.x = 0; j.dir.y = 0; } }
  };

  const installManualDetect = (w) => {
    const win = w || getGameWindow();
    if (!win || moveState.manualInstalledWin === win) return;
    moveState.manualInstalledWin = win;
    const markManual = () => {
      moveState.lastManualTs = Date.now();
    };
    safe(() => {
      const doc = win.document;
      if (doc && doc.addEventListener) {
        const markTouch = (e) => { if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('#d3-panel')) return; state._lastTouchAt = Date.now(); markManual(); }; doc.addEventListener('pointerdown', markTouch, { passive: true, capture: true });
        doc.addEventListener('touchstart', markTouch, { passive: true, capture: true });
        doc.addEventListener('keydown', markManual, { passive: true, capture: true });
      }
    });
  };

  const moveTick = () => {
    if (!state.running || !flagOn('autoMove')) return;
    const win = getGameWindow();
    if (!win || !ownsGame(win)) return;
    installManualDetect(win);

    const view = getFightView(win);
    if (!view) return;

    const now = Date.now();
    if (now - moveState.lastManualTs < CONFIG.MOVE_MANUAL_YIELD_MS) {
      return;
    }

    if (getPauseNode(win) || getPopupNode(win)) {
      mReleaseJoystick(view);
      return;
    }

    const player = getPlayerObj(win);
    if (!player) {
      mReleaseJoystick(view);
      return;
    }

    const enemies = mCollectEnemies(win);
    const bullets = mCollectBullets(win);
    const dir = mComputeDir(win, player, enemies, bullets);
    if (dir) {
      mDriveJoystick(view, dir.x, dir.y);
      moveState.lastMoveTs = now;
    } else {
      mReleaseJoystick(view);
    }
  };

  const updateMoveTimer = (w) => {
    const shouldRun = Boolean(state.running && flagOn('autoMove'));
    if (shouldRun && !state.moveTimer) {
      state.moveTimer = setInterval(moveTick, CONFIG.MOVE_TICK_MS);
    } else if (!shouldRun && state.moveTimer) {
      clearInterval(state.moveTimer);
      state.moveTimer = 0;
      const win = w || getGameWindow();
      if (win) safe(() => mReleaseJoystick(getFightView(win)));
    }
  };
