(function () {
  'use strict';
  if (window.__MK_IDLE_LOADED__) return;
  window.__MK_IDLE_LOADED__ = true;

  const VERSION = '7.5.2';
  const DEFAULT_RID = '11921577';
  const CFG_KEY = 'mk_idle_cfg_v7';
  const BUS_KEY = 'mk_shared_v7';
  const SWITCH_KEY = 'mk_switch_inflight_v7';
  const HERO_ROSTER = [
    'knight', 'mage', 'archer', 'paladin', 'assassin', 'berserker',
    'priest', 'necromancer', 'monk', 'ranger', 'valkyrie', 'druid', 'warlock'
  ];

  function getGameHomeUrl(rid) {
    const r = String(rid || DEFAULT_RID).trim() || DEFAULT_RID;
    return window.location.origin + '/pages/vibe-lab-act202608-game/home?rid=' + encodeURIComponent(r) + '&isAnchorSide=0';
  }

  function defaultCfg() {
    return {
      enabled: true,
      rid: DEFAULT_RID,
      statsMode: 'scale', // 'scale' | 'absolute'
      atkScale: 1.5,
      hpScale: 1.5,
      speedScale: 1.15,
      absAtk: 500,
      absHp: 5000,
      absSpeed: 320,
      healThreshold: 0.45,
      propRadius: 260,
      autoMove: true,
      moveAvoidRadius: 140,
      autoPick: true,
      autoCard: true,
      cardAutoStrategy: 'auto', // 'auto' | 'manual'
      autoHeroSwitch: false,
      heroSwitchEvery: 3,
      autoBox: true,
      paceEnabled: true,
      paceMinMs: 1800,
      paceMaxMs: 4200,
      longRestEvery: 12,
      longRestMs: 18000,
      baseLoopMs: 650,
      uiFolded: true
    };
  }

  function loadCfg() {
    const def = defaultCfg();
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return def;
      return Object.assign(def, JSON.parse(raw));
    } catch (e) {
      return def;
    }
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  function readBus() {
    try {
      const raw = localStorage.getItem(BUS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function writeBus(obj) {
    try {
      localStorage.setItem(BUS_KEY, JSON.stringify(obj || {}));
    } catch (e) {}
  }

  function lsBusField(key, val) {
    const bus = readBus();
    if (arguments.length === 1) return bus[key];
    bus[key] = val;
    writeBus(bus);
    return val;
  }

  function getSwitchInflight() {
    try {
      const raw = localStorage.getItem(SWITCH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSwitchInflight(val) {
    try {
      if (!val) localStorage.removeItem(SWITCH_KEY);
      else localStorage.setItem(SWITCH_KEY, JSON.stringify(val));
    } catch (e) {}
  }

  const state = {
    cfg: loadCfg(),
    statsTimer: null,
    moveTimer: null,
    uiTimer: null,
    loopTimer: null,
    manualUntil: 0,
    cardPending: false,
    battlesDone: 0,
    paceUntil: 0,
    heroIdx: 0,
    statsBaseline: null
  };

  function getGameWindow() {
    if (window.cc && window.cc.director) return window;
    const frames = document.querySelectorAll('iframe');
    for (let i = 0; i < frames.length; i++) {
      try {
        const w = frames[i].contentWindow;
        if (w && w.cc && w.cc.director) return w;
      } catch (e) {}
    }
    return window;
  }

  function findNodeByName(root, name) {
    if (!root) return null;
    if (root.name === name) return root;
    const children = root.children || [];
    for (let i = 0; i < children.length; i++) {
      const found = findNodeByName(children[i], name);
      if (found) return found;
    }
    return null;
  }

  function getScene() {
    const gw = getGameWindow();
    return gw && gw.cc && gw.cc.director ? gw.cc.director.getScene() : null;
  }

  function getFightNode() {
    const sc = getScene();
    return findNodeByName(sc, 'FightNode') || findNodeByName(sc, 'Fight') || findNodeByName(sc, 'GameLayer');
  }

  function getFightS() {
    const fn = getFightNode();
    if (!fn) return null;
    return fn.getComponent ? (fn.getComponent('Fight') || fn.getComponent('FightScene') || fn._components && fn._components[0]) : null;
  }

  function getPauseNode() {
    return findNodeByName(getScene(), 'PauseNode') || findNodeByName(getScene(), 'PausePanel');
  }

  function getPopupNode() {
    return findNodeByName(getScene(), 'PopupNode') || findNodeByName(getScene(), 'PopUp') || findNodeByName(getScene(), 'DialogNode');
  }

  function findPlayerCtl() {
    const fn = getFightNode();
    if (!fn) return null;
    const pNode = findNodeByName(fn, 'Player') || findNodeByName(fn, 'Hero');
    if (!pNode || !pNode.getComponent) return null;
    return pNode.getComponent('PlayerCtl') || pNode.getComponent('Player') || (pNode._components && pNode._components[0]) || null;
  }

  function getPlayerObj() {
    const ctl = findPlayerCtl();
    if (ctl) return ctl.player || ctl.data || ctl;
    const fs = getFightS();
    return fs ? (fs.player || fs.hero || null) : null;
  }

  function applyStats() {
    if (!state.cfg.enabled) return;
    const p = getPlayerObj();
    if (!p) return;
    const cfg = state.cfg;

    if (cfg.statsMode === 'absolute') {
      if (typeof p.atk === 'number') p.atk = Math.max(p.atk, cfg.absAtk);
      if (typeof p.maxHp === 'number') p.maxHp = Math.max(p.maxHp, cfg.absHp);
      if (typeof p.speed === 'number') p.speed = cfg.absSpeed;
    } else {
      // 'scale' mode: track baseline so in-game level-ups float upward without resetting to blank values
      if (!state.statsBaseline || state.statsBaseline.ref !== p) {
        state.statsBaseline = {
          ref: p,
          rawAtk: p.atk || 0,
          rawMaxHp: p.maxHp || 0,
          rawSpeed: p.speed || 0,
          lastAtk: p.atk || 0,
          lastMaxHp: p.maxHp || 0,
          lastSpeed: p.speed || 0
        };
      }
      const b = state.statsBaseline;
      if (typeof p.atk === 'number') {
        if (p.atk > b.lastAtk) b.rawAtk += (p.atk - b.lastAtk);
        const targetAtk = Math.round(b.rawAtk * cfg.atkScale);
        if (p.atk < targetAtk) p.atk = targetAtk;
        b.lastAtk = p.atk;
      }
      if (typeof p.maxHp === 'number') {
        if (p.maxHp > b.lastMaxHp) b.rawMaxHp += (p.maxHp - b.lastMaxHp);
        const targetHp = Math.round(b.rawMaxHp * cfg.hpScale);
        if (p.maxHp < targetHp) p.maxHp = targetHp;
        b.lastMaxHp = p.maxHp;
      }
      if (typeof p.speed === 'number') {
        if (p.speed > b.lastSpeed) b.rawSpeed += (p.speed - b.lastSpeed);
        const targetSpd = Math.round(b.rawSpeed * cfg.speedScale);
        if (p.speed < targetSpd) p.speed = targetSpd;
        b.lastSpeed = p.speed;
      }
    }

    if (typeof p.hp === 'number' && typeof p.maxHp === 'number' && p.maxHp > 0) {
      if (p.hp / p.maxHp < cfg.healThreshold) {
        p.hp = Math.min(p.maxHp, p.hp + Math.ceil(p.maxHp * 0.25));
      }
    }
    if (typeof p.propRadius === 'number' || 'propRadius' in p) {
      p.propRadius = Math.max(p.propRadius || 0, cfg.propRadius);
    }
  }

  function updateStatsTimer() {
    if (state.statsTimer) clearInterval(state.statsTimer);
    state.statsTimer = setInterval(applyStats, 500);
  }

  function mScoreDir(dx, dy, px, py, enemies, avoidR) {
    let score = 0;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.hp <= 0) continue;
      const ex = (e.node ? e.node.x : e.x) || 0;
      const ey = (e.node ? e.node.y : e.y) || 0;
      const nx = px + dx * 40;
      const ny = py + dy * 40;
      const dist = Math.hypot(nx - ex, ny - ey);
      if (dist < avoidR) score -= (avoidR - dist) * 3;
      else score += Math.min(dist, avoidR * 2) * 0.15;
    }
    return score;
  }

  function mComputeDir() {
    const p = getPlayerObj();
    const fs = getFightS();
    if (!p || !fs) return null;
    const px = (p.node ? p.node.x : p.x) || 0;
    const py = (p.node ? p.node.y : p.y) || 0;
    const enemies = fs.enemies || fs.monsterList || [];
    const avoidR = Math.max(20, Number(state.cfg.moveAvoidRadius) || 140);

    let bestAngle = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const sc = mScoreDir(Math.cos(ang), Math.sin(ang), px, py, enemies, avoidR);
      if (sc > bestScore) {
        bestScore = sc;
        bestAngle = ang;
      }
    }
    const mag = 0.84 + Math.random() * 0.16;
    return { x: Math.cos(bestAngle) * mag, y: Math.sin(bestAngle) * mag };
  }

  function mDriveJoystick(dir) {
    if (!dir) return;
    const ctl = findPlayerCtl();
    if (ctl && typeof ctl.setMoveDir === 'function') {
      ctl.setMoveDir(dir.x, dir.y);
      return;
    }
    const fs = getFightS();
    if (fs && fs.joystick && typeof fs.joystick.setDir === 'function') {
      fs.joystick.setDir(dir.x, dir.y);
    }
  }

  function installManualDetect() {
    if (window.__MK_MANUAL_INSTALLED__) return;
    window.__MK_MANUAL_INSTALLED__ = true;
    const markManual = (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('#mk-idle-panel')) return;
      state.manualUntil = Date.now() + 2500;
    };
    window.addEventListener('touchstart', markManual, { passive: true });
    window.addEventListener('mousedown', markManual, { passive: true });
    window.addEventListener('keydown', markManual, { passive: true });
  }

  function updateMoveTimer() {
    if (state.moveTimer) clearInterval(state.moveTimer);
    installManualDetect();
    state.moveTimer = setInterval(() => {
      if (!state.cfg.enabled || !state.cfg.autoMove) return;
      if (Date.now() < state.manualUntil) return;
      const dir = mComputeDir();
      if (dir) mDriveJoystick(dir);
    }, 180);
  }

  function autoPickChests() {
    if (!state.cfg.enabled || !state.cfg.autoPick) return;
    const p = getPlayerObj();
    const fs = getFightS();
    if (!p || !fs) return;
    const px = (p.node ? p.node.x : p.x) || 0;
    const py = (p.node ? p.node.y : p.y) || 0;
    const props = fs.dropProps || fs.dropPropList || fs.chests || [];
    for (let i = 0; i < props.length; i++) {
      const prop = props[i];
      if (!prop || prop._picked) continue;
      const node = prop.node || prop;
      if (node && typeof node.x === 'number') {
        node.x += (px - node.x) * 0.65;
        node.y += (py - node.y) * 0.65;
      }
    }
  }

  function trySelectCard() {
    if (!state.cfg.enabled || !state.cfg.autoCard) return false;
    if (state.cfg.cardAutoStrategy === 'manual') return false;
    if (state.cardPending) return false;
    const pop = getPopupNode();
    const cardPanel = findNodeByName(getScene(), 'CardSelect') || (pop && pop.active ? pop : null);
    if (!cardPanel || !cardPanel.activeInHierarchy) return false;

    const btns = cardPanel.children || [];
    const candidates = btns.filter((c) => c && c.active);
    if (!candidates.length) return false;

    state.cardPending = true;
    const delay = 350 + Math.floor(Math.random() * 601); // 350~950ms
    setTimeout(() => {
      try {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        if (pick && pick.emit) pick.emit('click');
      } catch (e) {}
      state.cardPending = false;
    }, delay);
    return true;
  }

  function uiSwitchHeroTo(heroId) {
    if (!heroId || HERO_ROSTER.indexOf(heroId) === -1) return false;
    setSwitchInflight({ heroId: heroId, ts: Date.now() });
    const gw = getGameWindow();
    const sc = getScene();
    const heroNode = findNodeByName(sc, heroId) || findNodeByName(sc, 'Hero_' + heroId);
    if (heroNode && heroNode.emit) {
      heroNode.emit('click');
      setSwitchInflight(null);
      return true;
    }
    if (gw && typeof gw.switchHero === 'function') {
      gw.switchHero(heroId);
      setSwitchInflight(null);
      return true;
    }
    return false;
  }

  function maybeSwitchHero() {
    if (!state.cfg.enabled || !state.cfg.autoHeroSwitch) return false;
    const inflight = getSwitchInflight();
    if (inflight && Date.now() - inflight.ts < 8000) return false;
    if (state.battlesDone > 0 && state.battlesDone % (state.cfg.heroSwitchEvery || 3) === 0) {
      state.heroIdx = (state.heroIdx + 1) % HERO_ROSTER.length;
      return uiSwitchHeroTo(HERO_ROSTER[state.heroIdx]);
    }
    return false;
  }

  function boxRid() {
    return String(state.cfg.rid || DEFAULT_RID).trim();
  }

  function boxRun() {
    if (!boxRid()) return false;
    const boxNode = findNodeByName(getScene(), 'BoxPanel') || findNodeByName(getScene(), 'TreasureBox');
    if (!boxNode || !boxNode.activeInHierarchy) return false;
    const openBtn = findNodeByName(boxNode, 'OpenBtn') || findNodeByName(boxNode, 'BtnOpen');
    if (openBtn && openBtn.emit) {
      openBtn.emit('click');
      return true;
    }
    return false;
  }

  function autoOpenBoxIfAny() {
    if (!boxRid()) return false;
    if (!state.cfg.enabled || !state.cfg.autoBox) return false;
    return boxRun();
  }

  function planPaceAfterBattle() {
    if (!state.cfg.paceEnabled) {
      state.paceUntil = 0;
      return;
    }
    const min = Number(state.cfg.paceMinMs) || 1800;
    const max = Math.max(min, Number(state.cfg.paceMaxMs) || 4200);
    let wait = min + Math.floor(Math.random() * (max - min + 1));
    if (state.cfg.longRestEvery > 0 && state.battlesDone > 0 && state.battlesDone % state.cfg.longRestEvery === 0) {
      wait += Number(state.cfg.longRestMs) || 18000;
    }
    state.paceUntil = Date.now() + wait;
  }

  function paceBlockInfo() {
    const rem = state.paceUntil - Date.now();
    return { blocked: rem > 0, remainMs: Math.max(0, rem) };
  }

  function mainLoop() {
    try {
      if (state.cfg.enabled) {
        autoPickChests();
        trySelectCard();
        autoOpenBoxIfAny();

        const fs = getFightS();
        if (fs && (fs.isOver || fs.battleEnd || fs.result)) {
          const now = Date.now();
          const lastInc = Number(lsBusField('_lastBattleIncAt') || 0);
          if (now - lastInc > 4000) {
            lsBusField('_lastBattleIncAt', now);
            state.battlesDone += 1;
            planPaceAfterBattle();
            maybeSwitchHero();
          }
        }
        const pace = paceBlockInfo();
        if (!pace.blocked) {
          const startBtn = findNodeByName(getScene(), 'StartBtn') || findNodeByName(getScene(), 'AgainBtn');
          if (startBtn && startBtn.activeInHierarchy && startBtn.emit) startBtn.emit('click');
        }
      }
    } catch (e) {}

    const base = Number(state.cfg.baseLoopMs) || 650;
    const jitter = 0.82 + Math.random() * 0.36; // ±18%
    state.loopTimer = setTimeout(mainLoop, Math.round(base * jitter));
  }

  function persistNow() {
    saveCfg(state.cfg);
    const payload = { type: 'MK_CFG_SYNC', version: VERSION, cfg: state.cfg, url: getGameHomeUrl(state.cfg.rid) };
    const frames = document.querySelectorAll('iframe');
    for (let i = 0; i < frames.length; i++) {
      try {
        frames[i].contentWindow.postMessage(payload, '*');
      } catch (e) {}
    }
    try {
      if (window.parent && window.parent !== window) window.parent.postMessage(payload, '*');
    } catch (e) {}
  }

  function setupUI() {
    if (state.uiTimer) {
      clearInterval(state.uiTimer);
      state.uiTimer = null;
    }
    const old = document.getElementById('mk-idle-panel');
    if (old) old.remove();

    const root = document.createElement('div');
    root.id = 'mk-idle-panel';
    root.style.cssText = [
      'position:fixed;right:12px;bottom:14px;z-index:2147483647;',
      'font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:12px;color:#f3f4f6;',
      'user-select:none;-webkit-user-select:none;touch-action:none;'
    ].join('');

    const pill = document.createElement('div');
    pill.className = 'd3-fold';
    pill.textContent = 'MK v' + VERSION;
    pill.style.cssText = [
      'padding:6px 12px;border-radius:999px;background:rgba(17,24,39,0.92);',
      'border:1px solid rgba(99,102,241,0.7);box-shadow:0 4px 12px rgba(0,0,0,0.4);',
      'cursor:pointer;font-weight:600;text-align:center;'
    ].join('');

    const body = document.createElement('div');
    body.style.cssText = [
      'width:min(320px,88vw);max-height:76vh;overflow-y:auto;',
      'background:rgba(17,24,39,0.95);border:1px solid rgba(99,102,241,0.6);',
      'border-radius:12px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,0.5);'
    ].join('');

    body.innerHTML = [
      '<div id="mk-drag-hdr" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;cursor:move;">',
      '<b>魔法骑士助手 v' + VERSION + '</b>',
      '<button id="mk-btn-fold" style="background:#374151;color:#fff;border:none;border-radius:6px;padding:2px 8px;">折叠</button>',
      '</div>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">总开关 <input id="mk-en" type="checkbox"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">房间号 <input id="mk-rid" type="text" style="width:110px;background:#1f2937;color:#fff;border:1px solid #4b5563;border-radius:4px;padding:2px 4px;"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">自动走位 <input id="mk-mv" type="checkbox"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">避怪半径 <input id="mk-ar" type="number" style="width:70px;background:#1f2937;color:#fff;border:1px solid #4b5563;border-radius:4px;padding:2px 4px;"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">自动吸掉落 <input id="mk-pk" type="checkbox"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">自动选卡 <input id="mk-cd" type="checkbox"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">自动开箱 <input id="mk-bx" type="checkbox"></label>',
      '<label style="display:flex;justify-content:space-between;margin:4px 0;">轮换英雄 <input id="mk-hr" type="checkbox"></label>',
      '<div id="mk-status" style="margin-top:8px;font-size:11px;color:#9ca3af;"></div>'
    ].join('');

    function syncVisibility() {
      pill.style.display = state.cfg.uiFolded ? 'block' : 'none';
      body.style.display = state.cfg.uiFolded ? 'none' : 'block';
    }

    root.appendChild(pill);
    root.appendChild(body);
    (document.body || document.documentElement).appendChild(root);

    const elEn = body.querySelector('#mk-en');
    const elRid = body.querySelector('#mk-rid');
    const elMv = body.querySelector('#mk-mv');
    const elAr = body.querySelector('#mk-ar');
    const elPk = body.querySelector('#mk-pk');
    const elCd = body.querySelector('#mk-cd');
    const elBx = body.querySelector('#mk-bx');
    const elHr = body.querySelector('#mk-hr');
    const elSt = body.querySelector('#mk-status');

    elEn.checked = !!state.cfg.enabled;
    elRid.value = state.cfg.rid || DEFAULT_RID;
    elMv.checked = !!state.cfg.autoMove;
    elAr.value = state.cfg.moveAvoidRadius;
    elPk.checked = !!state.cfg.autoPick;
    elCd.checked = !!state.cfg.autoCard;
    elBx.checked = !!state.cfg.autoBox;
    elHr.checked = !!state.cfg.autoHeroSwitch;

    const onEdit = () => {
      state.cfg.enabled = elEn.checked;
      state.cfg.rid = elRid.value.trim() || DEFAULT_RID;
      state.cfg.autoMove = elMv.checked;
      state.cfg.moveAvoidRadius = Math.max(20, Number(elAr.value) || 140);
      state.cfg.autoPick = elPk.checked;
      state.cfg.autoCard = elCd.checked;
      state.cfg.autoBox = elBx.checked;
      state.cfg.autoHeroSwitch = elHr.checked;
      persistNow();
    };
    [elEn, elRid, elMv, elAr, elPk, elCd, elBx, elHr].forEach((el) => el.addEventListener('change', onEdit));

    let dragged = false;
    let sx = 0, sy = 0, sr = 12, sb = 14;
    function startDrag(cx, cy) {
      dragged = false;
      sx = cx;
      sy = cy;
      sr = parseFloat(root.style.right) || 12;
      sb = parseFloat(root.style.bottom) || 14;
    }
    function moveDrag(cx, cy) {
      const dx = cx - sx;
      const dy = cy - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragged = true;
      root.style.right = Math.max(4, sr - dx) + 'px';
      root.style.bottom = Math.max(4, sb - dy) + 'px';
    }

    const dragTarget = pill;
    const hdr = body.querySelector('#mk-drag-hdr');
    [dragTarget, hdr].forEach((h) => {
      h.addEventListener('mousedown', (e) => {
        startDrag(e.clientX, e.clientY);
        const onMM = (ev) => moveDrag(ev.clientX, ev.clientY);
        const onMU = () => {
          window.removeEventListener('mousemove', onMM);
          window.removeEventListener('mouseup', onMU);
        };
        window.addEventListener('mousemove', onMM);
        window.addEventListener('mouseup', onMU);
      });
      h.addEventListener('touchstart', (e) => {
        const t = e.touches && e.touches[0];
        if (t) startDrag(t.clientX, t.clientY);
      }, { passive: true });
      h.addEventListener('touchmove', (e) => {
        const t = e.touches && e.touches[0];
        if (t) moveDrag(t.clientX, t.clientY);
      }, { passive: true });
      h.addEventListener('touchend', () => {}, { passive: true });
    });

    pill.addEventListener('click', () => {
      if (dragged) return;
      state.cfg.uiFolded = false;
      syncVisibility();
      persistNow();
    });
    body.querySelector('#mk-btn-fold').addEventListener('click', () => {
      state.cfg.uiFolded = true;
      syncVisibility();
      persistNow();
    });

    syncVisibility();
    state.uiTimer = setInterval(() => {
      const pace = paceBlockInfo();
      elSt.textContent = '局数: ' + state.battlesDone + (pace.blocked ? ' | 休息 ' + Math.ceil(pace.remainMs / 1000) + 's' : '');
    }, 1000);
  }

  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (d && d.type === 'MK_CFG_SYNC' && d.cfg) {
      Object.assign(state.cfg, d.cfg);
      saveCfg(state.cfg);
    }
  });

  function boot() {
    setupUI();
    updateStatsTimer();
    updateMoveTimer();
    mainLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
