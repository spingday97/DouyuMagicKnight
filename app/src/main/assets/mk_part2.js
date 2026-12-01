  // ==================== 1. 节奏控制 ====================
  const clamp = (v, lo, hi) => clampNum(v, lo, hi, lo); const nowMs = () => Date.now(); const log = LOG; const warn = WARN; const isTop = safe(() => window === window.top, true); const gameManager = () => { const gw = getGameWindow(); if (!gw) return null; return { w: gw, fight: getFightNode(gw), fightS: getFightS(gw), player: getPlayerObj(gw) || findPlayerCtl(gw), M: typeof gw.M === 'function' ? gw.M : null, G: typeof gw.G === 'function' ? gw.G : null }; }; const battleInfo = () => { const gw = getGameWindow(); if (!gw) return null; const fight = getFightNode(gw); const fightS = getFightS(gw); const fd = safe(() => (typeof gw.M === 'function' ? gw.M('fight') : null), null); return { fight, fightS, fd, inBattle: !!(fight && fight.active) }; }; const findAll = (w, pred) => safe(() => { const win = w || getGameWindow(); if (!win) return []; if (typeof pred === 'string') { return win.document ? Array.from(win.document.querySelectorAll(pred)) : []; } const scene = win.cc && win.cc.director && win.cc.director.getScene(); if (!scene) return []; const out = []; const stack = [scene]; let guard = 0; while (stack.length && guard++ < 25000) { const n = stack.pop(); if (!n) continue; if (typeof pred === 'function' ? pred(n) : true) out.push(n); const cs = n.children; if (cs) for (let i = 0; i < cs.length; i++) stack.push(cs[i]); } return out; }, []);
const PACE_STORE_KEY = '__mk_pace_v752__';
  const paceMem = {
    sessionBattles: 0,
    sessionLimit: 0,
    restUntil: 0,
    sleepStartMin: 0,
    sleepEndMin: 0,
    dayKey: '',
    lastBattleAt: 0,
    nextBattleDelayUntil: 0,
  };

  function randInt(min, max) {
    const lo = Math.ceil(Number(min) || 0);
    const hi = Math.floor(Number(max) || 0);
    if (hi <= lo) return lo;
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  function fmtDur(ms) {
    const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}h${String(m).padStart(2, '0')}m`;
    if (m > 0) return `${m}m${String(sec).padStart(2, '0')}s`;
    return `${sec}s`;
  }

  function readPaceStore() {
    try {
      const raw = localStorage.getItem(PACE_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return { ...paceMem };
  }

  function writePaceStore(patch) {
    const cur = { ...readPaceStore(), ...(patch || {}) };
    Object.assign(paceMem, cur);
    try {
      localStorage.setItem(PACE_STORE_KEY, JSON.stringify(cur));
    } catch (_) {}
    return cur;
  }

  function syncPaceState(force) {
    const cur = readPaceStore();
    Object.assign(paceMem, cur);
    maybeReseedPaceSchedule(!!force);
    return paceMem;
  }

  function maybeReseedPaceSchedule(force) {
    const d = new Date();
    const today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const cur = readPaceStore();
    if (!force && cur.dayKey === today && cur.sessionLimit > 0) return cur;
    const minB = clamp(Number(state.cfg.paceSessionMin ?? 6), 1, 50);
    const maxB = clamp(Number(state.cfg.paceSessionMax ?? 12), minB, 80);
    const sleepStartMin = clamp(Number(state.cfg.sleepStartMin ?? 60) + randInt(-20, 20), 0, 1439);
    const sleepEndMin = clamp(Number(state.cfg.sleepEndMin ?? 450) + randInt(-20, 25), 0, 1439);
    return writePaceStore({
      dayKey: today,
      sessionBattles: force ? 0 : (cur.sessionBattles || 0),
      sessionLimit: randInt(minB, maxB),
      sleepStartMin,
      sleepEndMin,
    });
  }

  function paceBlockInfo() {
    const cfg = state.cfg;
    if (!flagOn('paceEnabled', true)) return { blocked: false, reason: '' };
    const st = syncPaceState(false);
    const now = nowMs();

    if (flagOn('sleepEnabled', false)) {
      const d = new Date();
      const curMin = d.getHours() * 60 + d.getMinutes();
      const sMin = Number(st.sleepStartMin || 60);
      const eMin = Number(st.sleepEndMin || 450);
      const inSleep = sMin <= eMin
        ? (curMin >= sMin && curMin < eMin)
        : (curMin >= sMin || curMin < eMin);
      if (inSleep) {
        return { blocked: true, reason: `夜间作息休眠(${Math.floor(sMin / 60)}:${String(sMin % 60).padStart(2, '0')}-${Math.floor(eMin / 60)}:${String(eMin % 60).padStart(2, '0')})` };
      }
    }

    if (st.restUntil && now < st.restUntil) {
      return { blocked: true, reason: `节奏休息中(${fmtDur(st.restUntil - now)})` };
    }
    if (st.nextBattleDelayUntil && now < st.nextBattleDelayUntil) {
      return { blocked: true, reason: `局间停顿(${fmtDur(st.nextBattleDelayUntil - now)})` };
    }
    return { blocked: false, reason: '' };
  }

  function planPaceAfterBattle() {
    const cfg = state.cfg;
    const st = syncPaceState(false);
    const now = nowMs();
    const nextBattles = (st.sessionBattles || 0) + 1;
    const limit = Math.max(1, Number(st.sessionLimit || 8));
    if (flagOn('paceEnabled', true) && nextBattles >= limit) {
      const restMin = clamp(Number(cfg.paceRestMinSec ?? 180), 10, 3600);
      const restMax = clamp(Number(cfg.paceRestMaxSec ?? 480), restMin, 7200);
      const restMs = randInt(restMin, restMax) * 1000;
      const minB = clamp(Number(cfg.paceSessionMin ?? 6), 1, 50);
      const maxB = clamp(Number(cfg.paceSessionMax ?? 12), minB, 80);
      writePaceStore({
        sessionBattles: 0,
        sessionLimit: randInt(minB, maxB),
        restUntil: now + restMs,
        lastBattleAt: now,
      });
      log(`触发阶段休息 ${fmtDur(restMs)}`);
    } else {
      const gapMin = clamp(Number(cfg.paceGapMinMs ?? 1200), 0, 60000);
      const gapMax = clamp(Number(cfg.paceGapMaxMs ?? 3800), gapMin, 120000);
      const delayMs = flagOn('paceEnabled', true) ? randInt(gapMin, gapMax) : 0;
      writePaceStore({
        sessionBattles: nextBattles,
        nextBattleDelayUntil: delayMs > 0 ? now + delayMs : 0,
        lastBattleAt: now,
      });
    }
  }

  // ==================== 2. 开局与结算 ====================
  function inBattle() {
  const gw = getGameWindow(); if (!gw) return false; const fight = getFightNode(gw); if (!fight || !fight.active) return false; const ctl = findPlayerCtl(gw); return !(ctl && ctl.state && ctl.state.lose);
  }

  async function tryStartGame() {
    if (!flagOn('autoStart', true)) return false;
    const block = paceBlockInfo();
    if (block.blocked) return false;
    if (inBattle()) return false;

   const gw = getGameWindow(); const doc = (gw && gw.document) || document; if (!doc) return false; const gameBtn = safe(() => doc.querySelector('button[data-type="game"]')); if (gameBtn && gameBtn.offsetParent !== null) { gameBtn.click(); return true; } const btns = Array.from(doc.querySelectorAll('button')); for (const btn of btns) { if (!btn || btn.offsetParent === null) continue; const txt = (btn.innerText || btn.textContent || '').trim(); if (CONFIG.START_BTN_PATTERNS && CONFIG.START_BTN_PATTERNS.some((p) => (p instanceof RegExp ? p.test(txt) : txt.includes(p)))) { btn.click(); return true; } } return false;
  }

  async function handlePauseOrDeath() {
   const gw = getGameWindow(); if (!gw) return false; const pNode = safe(() => getPauseNode(gw)); if (!pNode || pNode.active === false || pNode.activeInHierarchy === false) return false; const comps = pNode._components || []; const r = comps.find((c) => c && (c.mode !== undefined || typeof c.exitGame === 'function')); if (r && r.mode === 'death') { if (typeof r.exitGame === 'function') { r.exitGame(); return true; } } const fs = safe(() => getFightS(gw)); if (fs && typeof fs.resumeFromPause === 'function') { fs.resumeFromPause(); return true; } return false;
  }

  async function handleFightStop() { const gw = getGameWindow(); if (!gw) return false; if (gw.cc && gw.cc.find) { let fsNode = safe(() => gw.cc.find('Canvas/popupParent/fightStop')); if (!fsNode || !fsNode.active || fsNode.activeInHierarchy === false) { fsNode = safe(() => findAll(gw, (n) => n && n.name === 'fightStop' && n.activeInHierarchy)[0]); } if (fsNode && fsNode.active !== false && fsNode.activeInHierarchy !== false) { const comps = fsNode._components || fsNode.components || []; const c = comps.find((x) => x && typeof x.collectBtnEvent === 'function'); if (c) { if (!c.isActionLocked) { c.collectBtnEvent(); return true; } return false; } } } return !!safe(() => clickElByText(gw, '收下', true)); }
   

  // ==================== 3. 自动换英雄与自动开箱 ====================
  const HERO_BY_ASSET = {
    hero_01: { id: 1, name: '见习骑士', skillCn: '圣剑斩击' },
    hero_02: { id: 2, name: '火焰法师', skillCn: '烈焰风暴' },
    hero_03: { id: 3, name: '冰霜游侠', skillCn: '寒冰箭雨' },
    hero_04: { id: 4, name: '雷霆刺客', skillCn: '雷光突袭' },
    hero_05: { id: 5, name: '暗影术士', skillCn: '暗影冲击' },
    hero_06: { id: 6, name: '圣光牧师', skillCn: '神圣新星' },
    hero_07: { id: 7, name: '狂战巨斧', skillCn: '旋风重劈' },
    hero_08: { id: 8, name: '风行射手', skillCn: '疾风连射' },
  };

  function heroApi() {
    const gw = getGameWindow();
    const gm = safe(() => gameManager());
    return (gm && gm.heroMgr) || (gw && gw.HeroMgr) || (gw && gw.heroManager) || null;
  }

  function currentHeroAsset() {
    const api = heroApi();
    const a = safe(() => api && (api.curHeroAsset || api.currentHero || api.heroAsset));
    if (a) return String(a);
    const gm = safe(() => gameManager());
    const b = safe(() => gm && (gm.heroAsset || gm.curHeroId));
    return b ? String(b) : (state.cfg.heroId || 'hero_01');
  }

  function heroLabelOf(asset) {
    const k = String(asset || '');
    const info = HERO_BY_ASSET[k];
    return info ? `${info.name}(${k})` : k;
  }

  function heroSkillCnOf(asset) {
    const info = HERO_BY_ASSET[String(asset || '')];
    return info ? info.skillCn : '未知技能';
  }

  const BOX_MOD = {
    ACT_CFG_URL: 'https://' + 'wconf.douyucdn.cn/resource/common/activity/acthero_w.json',
    API: '/japi/revenuenc/web',
    FALLBACK_ACTIVITY_ID: '2425',
    running: false,
    lastRunAt: 0,
    lastMsg: '',
  };

  function boxCtn() {
    const m = document.cookie.match(/(?:^|;\s*)acf_ctn=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function boxRid() {
    const u = new URL(location.href);
    const q = u.searchParams.get('rid') || u.searchParams.get('room_id') || u.searchParams.get('roomId');
    if (q) return q;
    const m = location.pathname.match(/\/(\d{4,})/);
    if (m) return m[1];
    if (state.cfg.roomId) return String(state.cfg.roomId).trim();
    return '';
  }

  async function boxActivityId() {
    try {
      const r = await fetch(BOX_MOD.ACT_CFG_URL, { credentials: 'omit' });
      if (r.ok) {
        const data = await r.json();
        const id = (data && (data.activity_id || data.act_id || (data.data && data.data.activity_id)));
        if (id) return String(id);
      }
    } catch (_) {}
    return BOX_MOD.FALLBACK_ACTIVITY_ID;
  }

  function boxSleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function boxPost(path, params) {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {})) {
      if (v !== undefined && v !== null) body.append(k, String(v));
    }
    const ctn = boxCtn();
    if (ctn && !body.has('ctn')) body.append('ctn', ctn);
    const resp = await fetch(`${BOX_MOD.API}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: body.toString(),
    });
    return resp.json();
  }

  async function boxPanelInfo(actId, rid) {
    return boxPost('/box/panel', { activity_id: actId, rid });
  }

  function boxResolveU(panelRes) {
    const d = (panelRes && panelRes.data) || {};
    return d.u || d.uid || d.user_key || '';
  }

  async function boxRun(opts = {}) {
    if (BOX_MOD.running) return { ok: false, reason: 'already running' };
    const rid = boxRid();
    if (!rid) return { ok: false, reason: 'no rid' };
    BOX_MOD.running = true;
    BOX_MOD.lastRunAt = nowMs();
    try {
      const actId = await boxActivityId();
      const panel = await boxPanelInfo(actId, rid);
      const u = boxResolveU(panel);
      const list = (panel && panel.data && (panel.data.box_list || panel.data.list)) || [];
      const kw = String(opts.keyword ?? state.cfg.boxKeyword ?? '').trim();
      const minCount = Math.max(1, Number(opts.minCount ?? state.cfg.boxMinCount ?? 1));
      let opened = 0;
      let failStreak = 0;

      for (const item of list) {
        const name = String(item.name || item.box_name || '');
        const count = Number(item.count || item.num || 0);
        const boxId = item.box_id || item.id;
        if (!boxId || count < minCount) continue;
        if (kw && !name.includes(kw)) continue;

        let left = count;
        while (left > 0) {
          const batch = left >= 10 ? 10 : 1;
          try {
            const res = await boxPost('/box/open', {
              activity_id: actId,
              rid,
              u,
              box_id: boxId,
              num: batch,
            });
            if (res && (res.error === 0 || res.code === 0)) {
              opened += batch;
              left -= batch;
              failStreak = 0;
            } else if (batch === 10) {
              // 批量10降级逐个开
              let singleFail = 0;
              for (let i = 0; i < 10 && left > 0; i++) {
                const sr = await boxPost('/box/open', { activity_id: actId, rid, u, box_id: boxId, num: 1 });
                if (sr && (sr.error === 0 || sr.code === 0)) {
                  opened += 1;
                  left -= 1;
                  failStreak = 0;
                  singleFail = 0;
                } else {
                  singleFail++;
                  failStreak++;
                  if (failStreak >= 3) break;
                }
                await boxSleep(randInt(250, 500));
              }
              if (singleFail >= 3 || failStreak >= 3) break;
            } else {
              failStreak++;
              if (failStreak >= 3) break;
            }
          } catch (_) {
            failStreak++;
            if (failStreak >= 3) break;
          }
          if (failStreak >= 3) break;
          await boxSleep(randInt(350, 700));
        }
        if (failStreak >= 3) {
          BOX_MOD.lastMsg = `连续失败3次停止(已开${opened})`;
          warn(BOX_MOD.lastMsg);
          return { ok: false, opened, reason: 'fail_streak_3' };
        }
      }
      BOX_MOD.lastMsg = `开箱完成，共开启 ${opened} 个`;
      return { ok: true, opened };
    } finally {
      BOX_MOD.running = false;
    }
  }

  async function autoOpenBoxIfAny() {
    if (!flagOn('autoOpenBox', false)) return false;
    if (!boxRid()) return false;
    const minInterval = Math.max(15000, Number(state.cfg.boxIntervalMs ?? 60000));
    if (nowMs() - BOX_MOD.lastRunAt < minInterval) return false;
    const r = await boxRun();
    return !!(r && r.opened > 0);
  }

  function heroRoster() {
    const list = parseHeroAssets(state.cfg.heroRoster || '');
    return list.length ? list : Object.keys(HERO_BY_ASSET);
  }

  function parseHeroAssets(str) {
    return String(str || '')
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function heroRoundsDone(asset) {
    const map = lsBusField('heroRoundsDone') || {};
    return Number(map[String(asset)] || 0);
  }

  function parseHeroRoundsMap(str) {
    const out = {};
    const parts = String(str || '').split(/[,，;\n]+/);
    for (const p of parts) {
      const m = p.trim().match(/^([^:=]+)[:=](\d+)$/);
      if (m) out[m[1].trim()] = Math.max(1, Number(m[2]));
    }
    return out;
  }

  function heroRoundsMapToText(map) {
    return Object.entries(map || {})
      .map(([k, v]) => `${k}:${v}`)
      .join(', ');
  }

  function heroRoundsPerFor(asset) {
    const map = parseHeroRoundsMap(state.cfg.heroRoundsMap || '');
    const k = String(asset || '');
    if (map[k] > 0) return map[k];
    return Math.max(1, Number(state.cfg.heroDefaultRounds ?? 5));
  }

  function shouldSwitchHero() {
    if (!flagOn('autoSwitchHero', false)) return false;
    const cur = currentHeroAsset();
    const done = heroRoundsDone(cur);
    const limit = heroRoundsPerFor(cur);
    return done >= limit;
  }

  function homeUrlFor(asset) {
    const base = String(state.cfg.homeUrl || location.href).trim();
    try {
      const u = new URL(base);
      u.searchParams.set('hero', String(asset || ''));
      return u.toString();
    } catch (_) {
      return base;
    }
  }

  async function uiSwitchHeroTo(asset) {
    const api = heroApi();
    if (api) {
      try {
        if (typeof api.selectHero === 'function') { api.selectHero(asset); return true; }
        if (typeof api.switchHero === 'function') { api.switchHero(asset); return true; }
        if (typeof api.setHero === 'function') { api.setHero(asset); return true; }
      } catch (_) {}
    }
    const gw = getGameWindow();
    const btns = findAll(gw, 'HeroItem', 'HeroBtn', 'BtnHeroSwitch');
    for (const c of btns) {
      const node = c.node || c;
      if (node && String(node.name || '').includes(String(asset))) {
        try {
          if (typeof c.onClick === 'function') { c.onClick(); return true; }
          if (node.emit) { node.emit('click'); return true; }
        } catch (_) {}
      }
    }
    return false;
  }

  async function switchToNextHero() {
    const list = heroRoster();
    if (!list.length) return false;
    const cur = currentHeroAsset();
    const idx = list.indexOf(cur);
    const next = list[(idx + 1) % list.length];
    const ok = await uiSwitchHeroTo(next);
    if (ok) {
      const map = lsBusField('heroRoundsDone') || {};
      map[cur] = 0;
      lsBusField('heroRoundsDone', map);
      log(`已切换英雄: ${heroLabelOf(cur)} -> ${heroLabelOf(next)}`);
    }
    return ok;
  }

  function heroProbe() {
    const cur = currentHeroAsset();
    return {
      current: cur,
      label: heroLabelOf(cur),
      skillCn: heroSkillCnOf(cur),
      done: heroRoundsDone(cur),
      target: heroRoundsPerFor(cur),
      roster: heroRoster(),
    };
  }

  async function maybeSwitchHero() {
    if (inBattle()) return false;
    if (!shouldSwitchHero()) return false;
    return switchToNextHero();
  }

  // ==================== 4. 选卡评分与执行 ====================
  function parseSkillPriority(raw) {
    return String(raw || '')
      .split(/[,，;\n|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function tokenToMatcher(tok) {
    const s = String(tok || '').trim();
    if (!s) return () => false;
    if (s.startsWith('/') && s.lastIndexOf('/') > 0) {
      const last = s.lastIndexOf('/');
      try {
        const re = new RegExp(s.slice(1, last), s.slice(last + 1) || 'i');
        return (txt) => re.test(txt);
      } catch (_) {}
    }
    const low = s.toLowerCase();
    return (txt) => String(txt || '').toLowerCase().includes(low);
  }

  function getSkillPriorityList() {
    const raw = state.cfg.skillPriority || '斩击,飞剑,火球,雷击,护盾,攻击,暴击';
    return parseSkillPriority(raw);
  }

  function manualPrioRank(name) {
    const list = getSkillPriorityList();
    for (let i = 0; i < list.length; i++) {
      const match = tokenToMatcher(list[i]);
      if (match(name)) return i;
    }
    return -1;
  }

  function popupFingerprint(cards) {
    return (cards || []).map((c) => dispName(c)).join('|');
  }

  function dispName(card) {
    if (!card) return '';
    return String(card.name || card.title || card.skillName || card.desc || card.id || '');
  }

  function isAtkCard(card) {
    const s = dispName(card);
    return /攻|伤|暴|斩|剑|火|雷|冰|毒|击|射/.test(s) || card.type === 'atk' || card.isAtk;
  }

  function skillPrioBonus(card) {
    const rank = manualPrioRank(dispName(card));
    if (rank < 0) return 0;
    return Math.max(10, 200 - rank * 15);
  }

  function manualPrioScore(card) {
    return skillPrioBonus(card);
  }

  function ownedSkillTypes() {
    const bi = safe(() => battleInfo()) || {};
    const skills = bi.skills || bi.ownedSkills || [];
    const set = new Set();
    if (Array.isArray(skills)) {
      for (const s of skills) set.add(String((s && (s.type || s.name || s.id)) || s));
    }
    return set;
  }

  function scoreOption(card, owned) {
    if (!card) return -9999;
    let score = 0;
    const name = dispName(card);
    score += manualPrioScore(card);
    if (isAtkCard(card)) score += Number(state.cfg.atkCardWeight ?? 25);
    if (owned && owned.has(String(card.type || card.id || name))) {
      score += Number(state.cfg.ownedSkillWeight ?? 15);
    }
    if (card.level && Number(card.level) > 1) score += Number(card.level) * 5;
    if (/治疗|回血|生命/.test(name) && flagOn('autoHeal', true)) score += 12;
    return score;
  }

  function pickCardIdx(cards) { if (!Array.isArray(cards) || !cards.length || !flagOn('autoSkill', true)) return -1; const active = []; for (let i = 0; i < cards.length; i++) { const d = cards[i] || {}; if (d.isPassive === false) active.push({ i, d }); } if (active.length) { const upgradable = active.filter(x => (Number(x.d.level) || 0) > 0).sort((a, b) => (Number(b.d.level) || 0) - (Number(a.d.level) || 0)); if (upgradable.length) return upgradable[0].i; if (String(state.cfg.skillPriority || '').trim()) { let bestIdx = -1, bestRank = Infinity; for (const x of active) { const r = manualPrioRank(dispName(x.d)); if (r >= 0 && r < bestRank) { bestRank = r; bestIdx = x.i; } } if (bestIdx >= 0) return bestIdx; } return active[0].i; } for (let i = 0; i < cards.length; i++) { const d = cards[i] || {}; if (!/propRadius/i.test(String(d.type || d.id || d.name || ''))) return i; } return 0; }

  function pickTargetIdx(targets) {
    if (!Array.isArray(targets) || !targets.length) return 0;
    return 0;
  }

  let _lastPopupFp = '';
  let _lastPopupAt = 0;
  async function trySelectCard() {
    if (Date.now() - (state._lastTouchAt || 0) < 3000) return false;
    if (!flagOn('autoSkill', true)) return false;
   const gw = getGameWindow(); if (!gw) return false; const fightS = safe(() => getFightS(gw)); const node = safe(() => getPopupNode(gw)); if (!node || !node.active || node.activeInHierarchy === false) return false; const popupComp = safe(() => getPopupComp(node)); if (!popupComp) return false; const cardItems = Array.isArray(popupComp.cardItems) ? popupComp.cardItems : []; if (!cardItems.length) return false; const opts = safe(() => (fightS && typeof fightS.getServerSkillChoiceOptions === 'function' ? fightS.getServerSkillChoiceOptions() : []), []); const cards = cardItems.map((item, i) => { const d = (item && item.data) || opts[i] || {}; return d; }); const fp = popupFingerprint(cards); if (fp && fp === _lastPopupFp && nowMs() - _lastPopupAt < 1500) return false; _lastPopupFp = fp; _lastPopupAt = nowMs(); const idx = pickCardIdx(cards); const chosenItem = cardItems[idx]; if (idx < 0 || !chosenItem) return false; await sleep(350 + Math.floor(Math.random() * 501)); if ('isSelectionLocked' in popupComp) popupComp.isSelectionLocked = false; if (fightS && 'isSelectionLocked' in fightS) fightS.isSelectionLocked = false; if (typeof popupComp.selectCard === 'function') { popupComp.selectCard(chosenItem); return true; } return false;
  }

  // ==================== 5. 完整手机端适配 setupUI() ====================
  function setupUI() {
    if (!isTop) return;
    if (window.__mkStTimer) {
      clearInterval(window.__mkStTimer);
      window.__mkStTimer = null;
    }
    const old = document.getElementById('d3-panel');
    if (old) old.remove();
    const oldStyle = document.getElementById('d3-style');
    if (oldStyle) oldStyle.remove();

    const style = document.createElement('style');
    style.id = 'd3-style';
    style.textContent = `
      #d3-panel{position:fixed;right:12px;bottom:12px;z-index:999999;width:min(320px,90vw);max-height:75vh;display:flex;flex-direction:column;background:rgba(18,22,30,.94);color:#e6edf3;border:1px solid rgba(255,255,255,.15);border-radius:10px;font:12px/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);overflow:hidden;touch-action:none;}
      #d3-panel.d3-fold{width:auto;max-height:none;}
      #d3-panel.d3-fold #d3-body,#d3-panel.d3-fold #d3-st,#d3-panel.d3-fold #d3-ft{display:none;}
      #d3-hd{display:flex;align-items:center;justify-content:space-between;padding:7px 10px;background:rgba(255,255,255,.06);cursor:move;user-select:none;font-weight:600;}
      #d3-hd button{background:none;border:none;color:#9ecbff;font-size:12px;cursor:pointer;padding:2px 6px;}
      #d3-body{overflow-y:auto;padding:6px 8px;flex:1;touch-action:pan-y;}
      .d3-sec{border:1px solid rgba(255,255,255,.1);border-radius:6px;margin-bottom:6px;overflow:hidden;}
      .d3-sec-hd{padding:5px 8px;background:rgba(255,255,255,.05);cursor:pointer;font-weight:600;display:flex;justify-content:space-between;}
      .d3-sec-bd{padding:6px 8px;display:grid;gap:5px;}
      .d3-sec.closed .d3-sec-bd,.d3-sec.fold .d3-sec-bd{display:none;}
      .d3-row{display:flex;align-items:center;justify-content:space-between;gap:6px;}
      .d3-row input[type=text],.d3-row input[type=number],.d3-row textarea{background:#0d1117;color:#e6edf3;border:1px solid #30363d;border-radius:4px;padding:3px 5px;font-size:12px;width:54%;}
      #d3-st{padding:6px 10px;background:rgba(0,0,0,.35);border-top:1px solid rgba(255,255,255,.1);font-size:11px;color:#8b949e;white-space:pre-line;}
      #d3-ft{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px;border-top:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);}
      #d3-ft button{flex:1 1 auto;min-width:56px;padding:5px 6px;font-size:11px;border-radius:5px;border:1px solid rgba(255,255,255,.18);background:#21262d;color:#e6edf3;cursor:pointer;}
      #d3-ft button.primary{background:#238636;border-color:#2ea043;}
    `;
    document.head.appendChild(style);

    const panel = document.createElement('div');
    panel.id = 'd3-panel';
    panel.classList.add('d3-fold');

    const c = state.cfg;
    const mkCheck = (id, label, val) =>
      `<label class="d3-row"><span>${label}</span><input type="checkbox" id="${id}" ${val ? 'checked' : ''}></label>`;
    const mkInput = (id, label, val, type = 'text') =>
      `<label class="d3-row"><span>${label}</span><input type="${type}" id="${id}" value="${String(val ?? '').replace(/"/g, '&quot;')}"></label>`;

    panel.innerHTML = `
      <div id="d3-hd">
        <span>魔骑士助手 v7.5.2</span>
        <button id="d3-toggle" type="button">展开</button>
      </div>
      <div id="d3-body">
        <div class="d3-sec">
          <div class="d3-sec-hd"><span>1. 挂机设置</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-enabled', '总开关启用', flagOn('enabled', true))}
            ${mkCheck('f-autoStart', '自动开局', flagOn('autoStart', true))}
            ${mkCheck('f-autoRevive', '死亡自动复活', flagOn('autoRevive', false))}
            ${mkInput('f-maxRounds', '最大局数(0不限)', c.maxRounds ?? 0, 'number')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>2. 节奏/作息</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-paceEnabled', '启用拟人节奏', flagOn('paceEnabled', true))}
            ${mkInput('f-paceSessionMin', '每轮最少局数', c.paceSessionMin ?? 6, 'number')}
            ${mkInput('f-paceSessionMax', '每轮最多局数', c.paceSessionMax ?? 12, 'number')}
            ${mkInput('f-paceRestMinSec', '阶段休息最短(秒)', c.paceRestMinSec ?? 180, 'number')}
            ${mkInput('f-paceRestMaxSec', '阶段休息最长(秒)', c.paceRestMaxSec ?? 480, 'number')}
            ${mkCheck('f-sleepEnabled', '启用夜间作息', flagOn('sleepEnabled', false))}
            ${mkInput('f-sleepStartMin', '休眠开始(分钟)', c.sleepStartMin ?? 60, 'number')}
            ${mkInput('f-sleepEndMin', '休眠结束(分钟)', c.sleepEndMin ?? 450, 'number')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>3. 技能设置</span><span>▾</span></div><div class="d3-sec-bd">${mkCheck('f-autoSkill', '自动选主动技能（开启即优先只选主动技能）', flagOn('autoSkill', true))}${mkInput('f-skillPriority', '偏好主动技能（可选，逗号分隔）', c.skillPriority ?? '')}</div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>4. 走位避伤</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-autoMove', '自动走位', flagOn('autoMove', true))}
            ${mkInput('f-moveAvoidRadius', '避伤半径', c.moveAvoidRadius ?? 120, 'number')}
            ${mkCheck('f-autoHeal', '低血优先回血', flagOn('autoHeal', true))}
            ${mkInput('f-healThreshold', '回血阈值(0-1)', c.healThreshold ?? 0.5, 'number')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>5. 增强设置</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-boostEnabled', '属性增强', flagOn('boostEnabled', false))}
                    ${mkCheck('d3-lockhp', '锁血（锁定满血）', flagOn('lockHP', true))}
            ${mkInput('f-atkScale', '攻击倍率', c.atkScale ?? 1, 'number')}
            ${mkInput('f-hpScale', '生命倍率', c.hpScale ?? 1, 'number')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>6. 宝箱设置</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-autoBox', '局内自动吸宝箱', flagOn('autoBox', true))}
            ${mkInput('f-chestRadius', '吸附半径', c.chestRadius ?? 9999, 'number')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>7. 换英雄设置</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-autoSwitchHero', '自动轮换英雄', flagOn('autoSwitchHero', false))}
            ${mkInput('f-heroRoster', '英雄名单', c.heroRoster ?? Object.keys(HERO_BY_ASSET).join(','))}
            ${mkInput('f-heroDefaultRounds', '默认每人局数', c.heroDefaultRounds ?? 5, 'number')}
            ${mkInput('f-heroRoundsMap', '单独指定(如hero_01:10)', c.heroRoundsMap ?? '')}
          </div>
        </div>
        <div class="d3-sec closed">
          <div class="d3-sec-hd"><span>8. 自动开箱</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('f-autoOpenBox', '启用自动开箱', flagOn('autoOpenBox', false))}
            ${mkInput('f-roomId', '房间号(RID)', c.roomId ?? '')}
            ${mkInput('f-boxKeyword', '宝箱关键词', c.boxKeyword ?? '')}
            ${mkInput('f-boxMinCount', '最低开箱数量', c.boxMinCount ?? 1, 'number')}
          </div>
        </div>
        <div class="d3-sec closed fold" data-sec="adv">
          <div class="d3-sec-hd"><span>9. 高级倍率 / 掉落（默认关）</span><span>▾</span></div>
          <div class="d3-sec-bd">
            ${mkCheck('d3-focuskeep', '防后台暂停', flagOn('focusKeep', true))}
            ${mkCheck('d3-advon', '启用高级参数覆盖', flagOn('advOverride', false))}
            ${mkInput('d3-firedrop', '火球掉落%（总和自动≤75%保经验） (-1不改)', c.advFireDrop ?? -1, 'number')}
            ${mkInput('d3-magdrop', '磁铁掉落%（总和自动≤75%保经验） (-1不改)', c.advMagnetDrop ?? -1, 'number')}
            ${mkInput('d3-hpdrop', '回血掉落%（总和自动≤75%保经验） (-1不改)', c.advHealthDrop ?? -1, 'number')}
            ${mkInput('d3-firedmg', '火球伤害 (-1不改)', c.advFireDmg ?? -1, 'number')}
            ${mkInput('d3-healpct', '回血比例%（总和自动≤75%保经验） (-1不改)', c.advHealPct ?? -1, 'number')}
            ${mkInput('d3-maxboss', 'Boss上限 (-1不改)', c.advMaxBoss ?? -1, 'number')}
            ${mkInput('d3-maxrange', '远程上限 (-1不改)', c.advMaxRange ?? -1, 'number')}
            ${mkInput('d3-maxnear', '近战上限 (-1不改)', c.advMaxNear ?? -1, 'number')}
            ${mkInput('d3-maxprop', '道具上限 (-1不改)', c.advMaxProp ?? -1, 'number')}
            <div id="d3-advskills" style="margin-top:4px;font-size:11px;color:#8b949e;"></div>
            <button id="d3-advreset" type="button" style="margin-top:6px;width:100%;padding:4px 6px;font-size:11px;border-radius:5px;border:1px solid rgba(255,255,255,.18);background:#21262d;color:#e6edf3;cursor:pointer;">恢复原始属性</button>
          </div>
        </div>
      </div>
      <div id="d3-st">状态初始化中...</div>
      <div id="d3-ft">
        <button id="b-save" class="primary" type="button">保存并应用</button>
        <button id="b-refresh" type="button">刷新</button>
        <button id="b-hero" type="button">立即换英雄</button>
        <button id="b-box" type="button">自动开箱</button>
        <button id="b-reset" type="button">恢复默认</button>
      </div>
    `;
    document.body.appendChild(panel);

    panel.querySelectorAll('.d3-sec-hd').forEach((hd) => {
      hd.addEventListener('click', () => { const sec = hd.parentElement; if (sec.classList.contains('fold')) { sec.classList.remove('fold'); sec.classList.remove('closed'); } else { sec.classList.toggle('closed'); } });
    });

    const toggleBtn = panel.querySelector('#d3-toggle');
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const folded = panel.classList.toggle('d3-fold');
      toggleBtn.textContent = folded ? '展开' : '折叠';
    });

    function persistNow() {
      const g = (id) => panel.querySelector('#' + id);
      const next = {
        ...state.cfg,
        enabled: g('f-enabled').checked,
        autoStart: g('f-autoStart').checked,
        autoRevive: g('f-autoRevive').checked,
        maxRounds: Number(g('f-maxRounds').value || 0),
        paceEnabled: g('f-paceEnabled').checked,
        paceSessionMin: Number(g('f-paceSessionMin').value || 6),
        paceSessionMax: Number(g('f-paceSessionMax').value || 12),
        paceRestMinSec: Number(g('f-paceRestMinSec').value || 180),
        paceRestMaxSec: Number(g('f-paceRestMaxSec').value || 480),
        sleepEnabled: g('f-sleepEnabled').checked,
        sleepStartMin: Number(g('f-sleepStartMin').value || 60),
        sleepEndMin: Number(g('f-sleepEndMin').value || 450),
        autoSkill: g('f-autoSkill').checked,
        skillPriority: g('f-skillPriority').value,
        autoMove: g('f-autoMove').checked,
        moveAvoidRadius: Number(g('f-moveAvoidRadius').value || 120),
        autoHeal: g('f-autoHeal').checked,
        healThreshold: Number(g('f-healThreshold').value || 0.5),
        boostEnabled: g('f-boostEnabled').checked,
      lockHP: g('d3-lockhp').checked,
        atkScale: Number(g('f-atkScale').value || 1),
        hpScale: Number(g('f-hpScale').value || 1),
        autoBox: g('f-autoBox').checked,
        chestRadius: Number(g('f-chestRadius').value || 9999),
        autoSwitchHero: g('f-autoSwitchHero').checked,
        heroRoster: g('f-heroRoster').value,
        heroDefaultRounds: Number(g('f-heroDefaultRounds').value || 5),
        heroRoundsMap: g('f-heroRoundsMap').value,
        autoOpenBox: g('f-autoOpenBox').checked,
        roomId: g('f-roomId').value.trim(),
        boxKeyword: g('f-boxKeyword').value.trim(),
        boxMinCount: Number(g('f-boxMinCount').value || 1),
        focusKeep: g('d3-focuskeep').checked,
        advOverride: g('d3-advon').checked,
        advFireDrop: g('d3-firedrop').value === '' ? -1 : Number(g('d3-firedrop').value),
        advMagnetDrop: g('d3-magdrop').value === '' ? -1 : Number(g('d3-magdrop').value),
        advHealthDrop: g('d3-hpdrop').value === '' ? -1 : Number(g('d3-hpdrop').value),
        advFireDmg: g('d3-firedmg').value === '' ? -1 : Number(g('d3-firedmg').value),
        advHealPct: g('d3-healpct').value === '' ? -1 : Number(g('d3-healpct').value),
        advMaxBoss: g('d3-maxboss').value === '' ? -1 : Number(g('d3-maxboss').value),
        advMaxRange: g('d3-maxrange').value === '' ? -1 : Number(g('d3-maxrange').value),
        advMaxNear: g('d3-maxnear').value === '' ? -1 : Number(g('d3-maxnear').value),
        advMaxProp: g('d3-maxprop').value === '' ? -1 : Number(g('d3-maxprop').value),
        advSkillMulti: Object.assign({}, (state.cfg && state.cfg.advSkillMulti) || {}),
      };
      state.cfg = next;
      saveCfg(next);
      document.querySelectorAll('iframe').forEach((ifr) => {
        try {
          ifr.contentWindow && ifr.contentWindow.postMessage({ type: '__mk_cfg_sync__', cfg: next }, '*');
        } catch (_) {}
      });
      refreshSt();
    }

    function refreshSt() {
      const stEl = panel.querySelector('#d3-st');
      if (!stEl) return;
      const hp = heroProbe();
      const blk = paceBlockInfo();
      const rounds = Number(lsBusField('totalRounds') || 0);
      const fighting = inBattle();
    let battleLine = '';
    let buildLine = '';
    if (fighting) {
      const fs = safe(() => getFightS(getGameWindow()));
      const ld = fs && fs.ld;
      const fc = fs && fs.fc;
      if (ld || fc) {
        const stage = ld && ld.stage != null ? ld.stage : '-';
        const sec = (fc && fc.secondLabel && fc.secondLabel.string) || '-';
        const kill = (fc && fc.killCountLabel && fc.killCountLabel.string) || '-';
        const gold = (fc && fc.goldCountLabel && fc.goldCountLabel.string) || '-';
        const lv = (fc && fc.levelLabel && fc.levelLabel.string) || '-';
        battleLine = `\n战况: 关卡${stage} | 时长${sec} | 击杀${kill} | 金币${gold} | 等级${lv}`;
        const fmt = (arr) => (Array.isArray(arr) ? arr.map((s) => `${s.skillName || s.name || '?'} Lv.${s.level != null ? s.level : (s.lv != null ? s.lv : '?')}`) : []);
        const act = fmt(fc && fc.serverActiveSkills);
        const pas = fmt(fc && fc.serverPassiveSkills);
        const parts = [];
        if (act.length) parts.push('主:' + act.join(', '));
        if (pas.length) parts.push('被:' + pas.join(', '));
        if (parts.length) buildLine = `\n构筑: ${parts.join(' | ')}`;
        if (typeof renderAdvSkills === 'function') renderAdvSkills(fc && fc.serverActiveSkills);
      }
    }
    stEl.textContent =
      `英雄: ${hp.label} [${hp.skillCn}] (${hp.done}/${hp.target}局)\n` +
      `累计局数: ${rounds} | 战斗: ${fighting ? '进行中' : '空闲'}\n` +
      `节奏: ${blk.blocked ? blk.reason : '正常挂机'}` +
      battleLine +
      buildLine +
      (BOX_MOD.lastMsg ? `\n开箱: ${BOX_MOD.lastMsg}` : '');
    }

    let _advSkillSig = '';
  function renderAdvSkills(skills) {
    const box = panel.querySelector('#d3-advskills');
    if (!box) return;
    const list = Array.isArray(skills) ? skills.map((s) => s.skillName || s.name).filter(Boolean) : [];
    const sig = list.join('|') + '::' + JSON.stringify((state.cfg && state.cfg.advSkillMulti) || {});
    if (sig === _advSkillSig && box.childElementCount) return;
    _advSkillSig = sig;
    if (!list.length) { box.textContent = '战斗中自动识别主动技能倍率'; return; }
    const multiMap = (state.cfg && state.cfg.advSkillMulti) || {};
    box.innerHTML = list.map((name) => `<label class="d3-row"><span>${name}倍率</span><input type="number" step="0.1" data-advskill="${name.replace(/"/g, '&quot;')}" value="${multiMap[name] != null ? multiMap[name] : 1}"></label>`).join('');
    box.querySelectorAll('input[data-advskill]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.getAttribute('data-advskill');
        const v = Number(inp.value);
        if (!state.cfg.advSkillMulti) state.cfg.advSkillMulti = {};
        if (!isFinite(v) || v <= 0 || v === 1) delete state.cfg.advSkillMulti[k];
        else state.cfg.advSkillMulti[k] = v;
        persistNow();
      });
    });
  }
  renderAdvSkills([]);

  ['d3-lockhp', 'd3-focuskeep', 'd3-advon', 'd3-firedrop', 'd3-magdrop', 'd3-hpdrop', 'd3-firedmg', 'd3-healpct', 'd3-maxboss', 'd3-maxrange', 'd3-maxnear', 'd3-maxprop'].forEach((id) => {
    const el = panel.querySelector('#' + id);
    if (el) el.addEventListener('change', persistNow);
  });
  const advResetBtn = panel.querySelector('#d3-advreset');
  if (advResetBtn) {
    advResetBtn.addEventListener('click', () => {
      state.cfg.advSkillMulti = {};
      state.cfg.advOverride = false;
      const advOnEl = panel.querySelector('#d3-advon');
      if (advOnEl) advOnEl.checked = false;
      _advSkillSig = '';
      renderAdvSkills([]);
      persistNow();
    });
  }

  panel.querySelector('#b-save').addEventListener('click', persistNow);
    panel.querySelector('#b-refresh').addEventListener('click', refreshSt);
    panel.querySelector('#b-hero').addEventListener('click', async () => {
      await switchToNextHero();
      refreshSt();
    });
    panel.querySelector('#b-box').addEventListener('click', async () => {
      await boxRun();
      refreshSt();
    });
    panel.querySelector('#b-reset').addEventListener('click', () => {
      state.cfg = defaultCfg();
      saveCfg(state.cfg);
      setupUI();
    });

    // 鼠标拖动 + 触摸拖动
    const hd = panel.querySelector('#d3-hd');
    let drag = null;
    const startDrag = (cx, cy) => {
      const rect = panel.getBoundingClientRect();
      drag = { sx: cx, sy: cy, sl: rect.left, st: rect.top };
    };
    const moveDrag = (cx, cy) => {
      if (!drag) return;
      const nl = clamp(drag.sl + (cx - drag.sx), 4, window.innerWidth - 60);
      const nt = clamp(drag.st + (cy - drag.sy), 4, window.innerHeight - 40);
      panel.style.left = `${nl}px`;
      panel.style.top = `${nt}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    };
    const endDrag = () => { drag = null; };

    hd.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      startDrag(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endDrag);

    hd.addEventListener('touchstart', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      const t = e.touches && e.touches[0];
      if (t) startDrag(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!drag) return;
      const t = e.touches && e.touches[0];
      if (t) moveDrag(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('touchend', endDrag);

    refreshSt();
    window.__mkStTimer = setInterval(refreshSt, 2000);
  }

  // ==================== 6. 宝箱吸附、主循环与启动 ====================
  function isChestComp(comp) {
    if (!comp) return false;
    const n = String((comp.node && comp.node.name) || comp.name || '').toLowerCase();
    return n.includes('chest') || n.includes('box') || n.includes('treasure') || n.includes('baoxiang');
  }

  function chestDropList() {
   const gw = getGameWindow(); const dropMgr = gw && typeof gw.G === 'function' ? safe(() => gw.G('dropProp')) : null; const list = dropMgr && typeof dropMgr.getDropProps === 'function' ? safe(() => dropMgr.getDropProps()) : null; const raw = Array.isArray(list) ? list : findAll(gw, 'DropItem', 'ChestItem', 'BoxItem', 'TreasureBox'); return raw.filter((comp) => { if (!comp) return false; const node = comp.node || comp; const name = String((node && node.name) || ''); return comp.type === 'box' || /drop(Equip)?Box$/i.test(name) || isChestComp(comp); });
  }

  async function autoPickChests() {
    if (!flagOn('autoBox', true)) return false;
    if (!inBattle()) return false;
    const gm = safe(() => gameManager());
    const player = safe(() => gm && (gm.player || gm.hero));
    const pNode = player && (player.node || player);
   const targetNode = (player && (player.bodyNode || player.node)) || pNode; if (!targetNode) return false; const pPos = safe(() => (typeof targetNode.getWorldPosition === 'function' ? targetNode.getWorldPosition() : targetNode.worldPosition)) || { x: targetNode.x || 0, y: targetNode.y || 0, z: targetNode.z || 0 }; const radius = Number(state.cfg.chestRadius ?? 9999); const list = chestDropList(); let picked = false; for (const c of list) { const node = c.node || c; if (!node || node.active === false || node.activeInHierarchy === false) continue; const nPos = safe(() => (typeof node.getWorldPosition === 'function' ? node.getWorldPosition() : node.worldPosition)) || { x: node.x || 0, y: node.y || 0, z: node.z || 0 }; const dx = (nPos.x || 0) - (pPos.x || 0); const dy = (nPos.y || 0) - (pPos.y || 0); if (Math.hypot(dx, dy) <= radius) { try { if (typeof node.setWorldPosition === 'function') node.setWorldPosition(pPos.x, pPos.y, pPos.z || 0); else { node.x = targetNode.x; node.y = targetNode.y; } if (typeof c.onPick === 'function') c.onPick(player); picked = true; } catch (_) {} } }
    return picked;
  }

  const MY_GEN = (window.__mkGen = (Number(window.__mkGen) || 0) + 1);
  let _wasInBattle = false;

  async function mainLoop() {
    if (MY_GEN !== window.__mkGen) return; state.running = flagOn('enabled'); if (!state.running) { const gw0 = getGameWindow(); updateMoveTimer(gw0); updateStatsTimer(gw0); if (gw0) safe(() => mReleaseJoystick(getFightView(gw0))); }
    const baseMs = clamp(Number(CONFIG.LOOP_MS || 450), 150, 3000);
    try {
        if (flagOn('enabled')) {
        const stopped = await handleFightStop(); await handlePauseOrDeath(); if (stopped) { const gw1 = getGameWindow(); if (gw1) safe(() => mReleaseJoystick(getFightView(gw1))); _wasInBattle = false; const lastInc = Number(lsBusField('_lastBattleIncAt') || 0); if (nowMs() - lastInc > 5000) { lsBusField('_lastBattleIncAt', nowMs()); const total = Number(lsBusField('totalRounds') || 0) + 1; lsBusField('totalRounds', total); const cur = currentHeroAsset(); const hMap = lsBusField('heroRoundsDone') || {}; hMap[cur] = Number(hMap[cur] || 0) + 1; lsBusField('heroRoundsDone', hMap); planPaceAfterBattle(); } } else { const fighting = inBattle();
        if (fighting) {
          _wasInBattle = true;
          await trySelectCard();
          await autoPickChests();
            const gw = getGameWindow();    if (flagOn('autoMove')) updateMoveTimer(gw); if (flagOn('boostEnabled') || flagOn('lockHP') || flagOn('autoHeal')) { updateStatsTimer(gw); applyStats(gw); }
          // handlePauseOrDeath handled above
        } else { const gw1 = getGameWindow(); if (gw1) safe(() => mReleaseJoystick(getFightView(gw1)));
          // handleFightStop handled above
          if (_wasInBattle) {
            _wasInBattle = false;
            const lastInc = Number(lsBusField('_lastBattleIncAt') || 0);
            if (nowMs() - lastInc > 5000) {
              lsBusField('_lastBattleIncAt', nowMs());
              const total = Number(lsBusField('totalRounds') || 0) + 1;
              lsBusField('totalRounds', total);
              const cur = currentHeroAsset();
              const hMap = lsBusField('heroRoundsDone') || {};
              hMap[cur] = Number(hMap[cur] || 0) + 1;
              lsBusField('heroRoundsDone', hMap);
              planPaceAfterBattle();
            }
          }
          await maybeSwitchHero();
          await autoOpenBoxIfAny();
          await tryStartGame(); }
        }
      }
    } catch (e) {
      warn('mainLoop err:', e && e.message);
    }
    setTimeout(mainLoop, Math.round(baseMs * (0.82 + Math.random() * 0.36)));
  }

  window.addEventListener('message', (ev) => {
    const d = ev && ev.data;
    if (d && d.type === '__mk_cfg_sync__' && d.cfg) {
      state.cfg = { ...state.cfg, ...d.cfg };
      saveCfg(state.cfg);
    }
  });
  
try {
  if (isTop) {
    setupUI();
    window.addEventListener('keydown', (e) => {
      if (e.key === 'b' || e.key === 'B') {
        const p = document.getElementById('d3-panel');
        if (p) {
          const folded = p.classList.toggle('d3-fold');
          const btn = p.querySelector('#d3-toggle');
          if (btn) btn.textContent = folded ? '展开' : '折叠';
        }
      }
    });
  }
  } catch (err) { window.__mkBootErr = String(err && (err.stack || err)); }

  log('DouyuMagicKnight v7.5.2 part2 loaded');
  setTimeout(mainLoop, CONFIG.START_DELAY_MS || 1200);
})();
