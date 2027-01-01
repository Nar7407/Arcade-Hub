function baseStyle(accent: string, bg: string): string {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: ${bg}; color: #f4f4f5; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .hud { position: fixed; inset: 0; pointer-events: none; padding: 18px 22px; display: flex; flex-direction: column; justify-content: space-between; }
    body[data-state="title"] .hud { display: none; }
    .hud-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .cluster { display: flex; align-items: baseline; gap: 20px; }
    .stat { display: flex; flex-direction: column; gap: 2px; }
    .stat-label { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(244,244,245,0.58); font-weight: 600; }
    .stat-val { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; text-shadow: 0 2px 10px rgba(0,0,0,0.65); }
    .pips { display: flex; gap: 6px; margin-top: 4px; }
    .pip { width: 18px; height: 8px; border-radius: 2px; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2); }
    .pip.full { background: ${accent}; border-color: ${accent}; box-shadow: 0 0 10px ${accent}55; }
    .tools { display: flex; gap: 8px; pointer-events: auto; }
    .icon-btn { width: 34px; height: 34px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.18); background: rgba(12,12,15,0.72); color: #f4f4f5; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; font-weight: 600; transition: background 150ms ease, border-color 150ms ease; }
    .icon-btn:hover { background: rgba(39,39,42,0.92); border-color: ${accent}; }
    .overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 45%, rgba(9,9,11,0.52), rgba(9,9,11,0.88)); padding: 24px; transition: opacity 180ms ease; }
    .overlay.hidden { display: none; }
    .card { width: min(440px, 100%); background: rgba(18,18,22,0.96); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 30px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,0.65); }
    .card h1, .card h2 { font-size: 30px; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 8px; }
    .card p { font-size: 14px; line-height: 1.5; color: #a1a1aa; margin-bottom: 22px; }
    .stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 22px; padding: 14px 0; border-top: 1px solid rgba(255,255,255,0.08); border-bottom: 1px solid rgba(255,255,255,0.08); }
    .stats-row .stat-val { font-size: 20px; text-shadow: none; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 24px; border-radius: 8px; border: 0; background: ${accent}; color: #09090b; font-size: 14px; font-weight: 700; cursor: pointer; transition: transform 120ms ease, filter 120ms ease; }
    .btn:hover { filter: brightness(1.08); }
    .btn:active { transform: translateY(1px); }
    .btn-ghost { background: rgba(255,255,255,0.07); color: #f4f4f5; border: 1px solid rgba(255,255,255,0.14); }
    .btn-row { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
    .hint { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); font-size: 12px; color: rgba(244,244,245,0.58); letter-spacing: 0.04em; white-space: nowrap; }
    .touch-pad { position: fixed; bottom: 16px; left: 16px; right: 16px; display: none; justify-content: space-between; align-items: flex-end; pointer-events: none; }
    @media (pointer: coarse), (max-width: 640px) { .touch-pad { display: flex; } }
    .tbtn { width: 52px; height: 52px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.18); background: rgba(15,15,20,0.68); color: #f4f4f5; font-size: 16px; font-weight: 700; pointer-events: auto; display: inline-flex; align-items: center; justify-content: center; }
    .tbtn:active { background: ${accent}; color: #09090b; }
  `;
}

export const HELLCELL_DEMO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Hellcell — Containment Demo</title>
<style>${baseStyle('#f97316', '#0c0b0a')}</style>
</head>
<body data-state="title">
<canvas id="c"></canvas>
<div class="hud">
  <div class="hud-top">
    <div class="cluster">
      <div class="stat"><span class="stat-label">Hull</span><div class="pips" id="hpPips"></div></div>
      <div class="stat"><span class="stat-label">Score</span><span class="stat-val" id="scoreEl">0</span></div>
      <div class="stat"><span class="stat-label">Wave</span><span class="stat-val" id="waveEl">1</span></div>
    </div>
    <div class="tools">
      <button class="icon-btn" id="muteBtn" title="Mute (M)" tabindex="-1">SFX</button>
      <button class="icon-btn" id="pauseBtn" title="Pause (P)" tabindex="-1">II</button>
      <button class="icon-btn" id="restartBtn" title="Restart (R)" tabindex="-1">↻</button>
    </div>
  </div>
</div>
<div class="overlay" id="titleOverlay">
  <div style="text-align:center;max-width:480px;">
    <svg width="260" height="58" viewBox="0 0 260 58" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin:0 auto 14px;display:block;">
      <path d="M8 29L22 10H36L22 29L36 48H22L8 29Z" fill="#f97316"/>
      <rect x="42" y="25" width="12" height="8" fill="#fb923c"/>
      <text x="64" y="38" fill="#f4f4f5" font-family="ui-sans-serif,system-ui,sans-serif" font-weight="800" font-size="34" letter-spacing="0.08em">HELLCELL</text>
    </svg>
    <p style="font-size:14px;color:#d4d4d8;margin-bottom:22px;text-wrap:balance;">Clear the furnace bay. Three enemy rigs escalate every wave.</p>
    <button class="btn" id="startBtn" data-start="true">Deploy</button>
  </div>
  <div class="hint">WASD Move · Mouse Aim &amp; Fire · Shift Dash · Esc Pause</div>
</div>
<div class="overlay hidden" id="pauseOverlay">
  <div class="card">
    <h2>Paused</h2>
    <p>Containment lock engaged.</p>
    <div class="btn-row">
      <button class="btn" id="resumeBtn">Resume</button>
      <button class="btn btn-ghost" id="pauseRestartBtn">Restart</button>
    </div>
  </div>
</div>
<div class="overlay hidden" id="overOverlay">
  <div class="card">
    <h2>Reactor Breached</h2>
    <div class="stats-row">
      <div class="stat"><span class="stat-label">Score</span><span class="stat-val" id="finalScore">0</span></div>
      <div class="stat"><span class="stat-label">Best</span><span class="stat-val" id="bestScore">0</span></div>
      <div class="stat"><span class="stat-label">Wave</span><span class="stat-val" id="finalWave">1</span></div>
    </div>
    <button class="btn" id="retryBtn" data-start="true">Try Again</button>
  </div>
</div>
<script>
(() => {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  const hpPips = document.getElementById('hpPips');
  const scoreEl = document.getElementById('scoreEl');
  const waveEl = document.getElementById('waveEl');
  const titleOverlay = document.getElementById('titleOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const overOverlay = document.getElementById('overOverlay');
  const finalScore = document.getElementById('finalScore');
  const bestScoreEl = document.getElementById('bestScore');
  const finalWave = document.getElementById('finalWave');
  let W = 960, H = 540, dpr = 1;
  const resize = () => {
    const r = c.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(200, r.height);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  let audioCtx = null, muted = false;
  const beep = (freq, dur, type = 'triangle', vol = 0.08) => {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), audioCtx.currentTime + dur);
      g.gain.setValueAtTime(vol, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch {}
  };

  let state = 'title', best = 0;
  try { best = parseInt(localStorage.getItem('hellcell_best') || '0', 10) || 0; } catch {}
  const keys = new Set();
  const mouse = { x: W * 0.65, y: H * 0.5, down: false };
  const player = { x: 0, y: 0, vx: 0, vy: 0, hp: 5, maxHp: 5, cd: 0, dashCd: 0, dashT: 0, inv: 0, angle: 0 };
  let bullets = [], eBullets = [], enemies = [], score = 0, wave = 1, kills = 0, spawnT = 0.8, shake = 0, hitstop = 0, time = 0;
  const POOL = 140;
  const particles = Array.from({ length: POOL }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, s: 2, col: '#f97316' }));
  let pIdx = 0;
  const spawnPart = (x, y, vx, vy, life, s, col) => {
    const p = particles[pIdx]; pIdx = (pIdx + 1) % POOL;
    p.active = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.s = s; p.col = col;
  };

  const renderHud = () => {
    let html = '';
    for (let i = 0; i < player.maxHp; i++) html += '<span class="pip' + (i < player.hp ? ' full' : '') + '"></span>';
    hpPips.innerHTML = html;
    scoreEl.textContent = String(Math.round(score));
    waveEl.textContent = String(wave);
  };

  const setState = (next) => {
    state = next;
    document.body.dataset.state = next;
    titleOverlay.classList.toggle('hidden', next !== 'title');
    pauseOverlay.classList.toggle('hidden', next !== 'paused');
    overOverlay.classList.toggle('hidden', next !== 'gameover');
    if (next === 'playing') { keys.clear(); mouse.down = false; }
  };

  const resetGame = () => {
    player.x = W / 2; player.y = H / 2; player.vx = 0; player.vy = 0;
    player.hp = 5; player.cd = 0; player.dashCd = 0; player.dashT = 0; player.inv = 0.8;
    bullets = []; eBullets = []; enemies = [];
    score = 0; wave = 1; kills = 0; spawnT = 0.9; shake = 0; hitstop = 0;
    for (const p of particles) p.active = false;
    renderHud();
    setState('playing');
    beep(340, 0.14, 'sawtooth', 0.06);
  };

  const spawnEnemy = () => {
    const edge = Math.floor(Math.random() * 4);
    let x = 30, y = 30;
    if (edge === 0) { x = Math.random() * W; y = -24; }
    else if (edge === 1) { x = W + 24; y = Math.random() * H; }
    else if (edge === 2) { x = Math.random() * W; y = H + 24; }
    else { x = -24; y = Math.random() * H; }
    const roll = Math.random();
    const kind = wave >= 2 && roll > 0.72 ? 'turret' : roll > 0.42 ? 'charger' : 'drone';
    enemies.push({
      x, y, vx: 0, vy: 0, kind,
      hp: kind === 'turret' ? 3 : kind === 'charger' ? 2 : 1,
      r: kind === 'turret' ? 16 : kind === 'charger' ? 13 : 11,
      timer: 0.7 + Math.random() * 0.9, tele: 0, flash: 0, dashX: 0, dashY: 0
    });
  };

  const hurtPlayer = () => {
    if (player.inv > 0 || state !== 'playing') return;
    player.hp -= 1; player.inv = 0.95; shake = 0.9; hitstop = 0.06;
    beep(130, 0.25, 'sawtooth', 0.11);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2; const sp = 90 + Math.random() * 200;
      spawnPart(player.x, player.y, Math.cos(a) * sp, Math.sin(a) * sp, 0.45, 3.2, '#fb923c');
    }
    renderHud();
    if (player.hp <= 0) {
      if (score > best) { best = Math.round(score); try { localStorage.setItem('hellcell_best', String(best)); } catch {} }
      finalScore.textContent = String(Math.round(score));
      bestScoreEl.textContent = String(best);
      finalWave.textContent = String(wave);
      setTimeout(() => setState('gameover'), 320);
    }
  };

  const step = (dt) => {
    time += dt;
    if (hitstop > 0) { hitstop -= dt; shake = Math.max(0, shake - dt * 2.2); return; }
    shake = Math.max(0, shake - dt * 2.6);
    if (state !== 'playing') return;

    let ix = 0, iy = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy) || 1;
    const speed = player.dashT > 0 ? 540 : 250;
    if (player.dashT > 0) { player.dashT -= dt; spawnPart(player.x, player.y, (Math.random()-0.5)*30, (Math.random()-0.5)*30, 0.2, 4, '#fb923c'); }
    player.vx += ((ix / mag) * speed - player.vx) * Math.min(1, dt * 14);
    player.vy += ((iy / mag) * speed - player.vy) * Math.min(1, dt * 14);
    player.x = Math.max(22, Math.min(W - 22, player.x + player.vx * dt));
    player.y = Math.max(22, Math.min(H - 22, player.y + player.vy * dt));
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    player.cd = Math.max(0, player.cd - dt);
    player.dashCd = Math.max(0, player.dashCd - dt);
    player.inv = Math.max(0, player.inv - dt);

    if ((mouse.down || keys.has('Space')) && player.cd <= 0) {
      player.cd = 0.14;
      const dx = Math.cos(player.angle), dy = Math.sin(player.angle);
      bullets.push({ x: player.x + dx * 18, y: player.y + dy * 18, vx: dx * 680, vy: dy * 680, life: 1.4 });
      spawnPart(player.x + dx * 20, player.y + dy * 20, dx * 140 + (Math.random()-0.5)*80, dy * 140 + (Math.random()-0.5)*80, 0.12, 3, '#fde68a');
      beep(520 + (Math.random()-0.5)*70, 0.07, 'square', 0.04);
    }

    spawnT -= dt;
    if (spawnT <= 0 && enemies.length < 4 + wave * 2) {
      spawnEnemy();
      spawnT = Math.max(0.45, 1.55 - wave * 0.12);
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) bullets.splice(i, 1);
    }
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (Math.hypot(b.x - player.x, b.y - player.y) < 16) { eBullets.splice(i, 1); hurtPlayer(); continue; }
      if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) eBullets.splice(i, 1);
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.flash = Math.max(0, e.flash - dt);
      const dx = player.x - e.x, dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (e.kind === 'drone') {
        e.vx = (dx / dist) * (95 + wave * 8); e.vy = (dy / dist) * (95 + wave * 8);
        e.x += e.vx * dt; e.y += e.vy * dt;
      } else if (e.kind === 'charger') {
        if (e.tele > 0) {
          e.tele -= dt;
          if (e.tele <= 0) { e.dashX = (dx / dist) * 340; e.dashY = (dy / dist) * 340; e.timer = 0.45; beep(240, 0.1, 'sawtooth', 0.04); }
        } else if (e.timer > 0 && (e.dashX || e.dashY)) {
          e.timer -= dt; e.x += e.dashX * dt; e.y += e.dashY * dt;
          if (e.timer <= 0) { e.dashX = 0; e.dashY = 0; e.timer = 1.4; }
        } else {
          e.x += (dx / dist) * 65 * dt; e.y += (dy / dist) * 65 * dt; e.timer -= dt;
          if (e.timer <= 0 && dist < 340) e.tele = 0.48;
        }
      } else {
        const targetDist = 230;
        const move = dist > targetDist + 20 ? 55 : dist < targetDist - 30 ? -45 : 0;
        e.x += ((dx / dist) * move + (-dy / dist) * 42) * dt;
        e.y += ((dy / dist) * move + (dx / dist) * 42) * dt;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.timer = Math.max(1.2, 2.1 - wave * 0.08);
          eBullets.push({ x: e.x, y: e.y, vx: (dx / dist) * 240, vy: (dy / dist) * 240, life: 3.5 });
          beep(190, 0.12, 'triangle', 0.05);
        }
      }

      if (Math.hypot(e.x - player.x, e.y - player.y) < e.r + 12) hurtPlayer();

      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 5) {
          bullets.splice(j, 1); e.hp -= 1; e.flash = 0.08;
          for (let k = 0; k < 5; k++) spawnPart(b.x, b.y, (Math.random()-0.5)*220, (Math.random()-0.5)*220, 0.25, 2.4, '#fdba74');
          if (e.hp <= 0) {
            enemies.splice(i, 1); kills += 1;
            score += e.kind === 'turret' ? 250 : e.kind === 'charger' ? 160 : 100;
            wave = 1 + Math.floor(kills / 7);
            hitstop = 0.035; shake = Math.min(0.6, shake + 0.25);
            beep(220, 0.14, 'sawtooth', 0.07);
            for (let k = 0; k < 14; k++) {
              const a = Math.random() * Math.PI * 2; const sp = 60 + Math.random() * 190;
              spawnPart(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, 0.4, 3.2, '#f97316');
            }
            renderHud();
          } else beep(400, 0.05, 'triangle', 0.035);
          break;
        }
      }
    }

    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt; if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
  };

  const draw = () => {
    ctx.save();
    const sx = (Math.random() - 0.5) * shake * shake * 18;
    const sy = (Math.random() - 0.5) * shake * shake * 18;
    ctx.translate(sx, sy);

    ctx.fillStyle = '#0c0b0a';
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Industrial steel grate floor
    ctx.strokeStyle = 'rgba(249,115,22,0.06)';
    ctx.lineWidth = 1;
    const stepG = 48;
    ctx.beginPath();
    for (let x = 0; x < W; x += stepG) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += stepG) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // Subtle magma furnace vignette
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    grad.addColorStop(0, 'rgba(249,115,22,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Ambient embers on title
    if (state === 'title') {
      for (let i = 0; i < 22; i++) {
        const px = ((i * 97 + time * 18) % W);
        const py = H - ((i * 63 + time * 32) % H);
        ctx.fillStyle = 'rgba(251,146,60,' + (0.18 + (i % 4) * 0.12) + ')';
        ctx.fillRect(px, py, 3, 3);
      }
    }

    // Particles
    for (const p of particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x - p.s * 0.5, p.y - p.s * 0.5, p.s, p.s);
    }
    ctx.globalAlpha = 1;

    // Bullets
    ctx.fillStyle = '#fde68a';
    for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444';
    for (const b of eBullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2); ctx.fill(); }

    // Enemies
    for (const e of enemies) {
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(239,68,68,0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, e.r + 8 + Math.sin(time * 28) * 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.kind === 'turret' ? '#f59e0b' : e.kind === 'charger' ? '#ef4444' : '#a1a1aa';
      if (e.kind === 'turret') {
        ctx.fillRect(-e.r, -e.r, e.r * 2, e.r * 2);
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3; ctx.strokeRect(-e.r, -e.r, e.r * 2, e.r * 2);
      } else if (e.kind === 'charger') {
        ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.lineTo(e.r, 0); ctx.lineTo(0, e.r); ctx.lineTo(-e.r, 0); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Player
    if (state !== 'title') {
      ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
      if (player.inv > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(4, -3, 14, 6);
      ctx.restore();
    }

    // Crosshair
    if (state === 'playing') {
      ctx.strokeStyle = 'rgba(251,146,60,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mouse.x - 13, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
      ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 13, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 13); ctx.lineTo(mouse.x, mouse.y - 5);
      ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 13);
      ctx.stroke();
    }
    ctx.restore();
  };

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) resetGame();
    else if (state === 'gameover' && e.code === 'Enter') resetGame();
    else if ((e.code === 'Escape' || e.code === 'KeyP') && (state === 'playing' || state === 'paused')) setState(state === 'playing' ? 'paused' : 'playing');
    else if (e.code === 'KeyR' && state !== 'title') resetGame();
    else if (e.code === 'KeyM') { muted = !muted; document.getElementById('muteBtn').textContent = muted ? 'OFF' : 'SFX'; }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (state === 'playing' && player.dashCd <= 0) { player.dashT = 0.16; player.dashCd = 0.9; player.inv = Math.max(player.inv, 0.22); beep(420, 0.09, 'sine', 0.06); }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
  c.addEventListener('mousemove', (e) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  c.addEventListener('mousedown', () => { mouse.down = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  document.getElementById('startBtn').onclick = resetGame;
  document.getElementById('retryBtn').onclick = resetGame;
  document.getElementById('resumeBtn').onclick = () => setState('playing');
  document.getElementById('pauseRestartBtn').onclick = resetGame;
  document.getElementById('restartBtn').onclick = (e) => { e.currentTarget.blur(); resetGame(); };
  document.getElementById('pauseBtn').onclick = (e) => { e.currentTarget.blur(); if (state === 'playing' || state === 'paused') setState(state === 'playing' ? 'paused' : 'playing'); };
  document.getElementById('muteBtn').onclick = (e) => { e.currentTarget.blur(); muted = !muted; e.currentTarget.textContent = muted ? 'OFF' : 'SFX'; };

  if (new URLSearchParams(location.search).get('autostart') === '1') resetGame();
})();
</script>
</body>
</html>`;

export const BREACH_PROTOCOL_DEMO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Breach Protocol — Stealth Demo</title>
<style>${baseStyle('#f59e0b', '#090b10')}</style>
</head>
<body data-state="title">
<canvas id="c"></canvas>
<div class="hud">
  <div class="hud-top">
    <div class="cluster">
      <div class="stat"><span class="stat-label">Relays</span><span class="stat-val" id="relaysEl">0/3</span></div>
      <div class="stat"><span class="stat-label">Exposure</span><span class="stat-val" id="alertEl">0%</span></div>
      <div class="stat"><span class="stat-label">Floor</span><span class="stat-val" id="floorEl">1</span></div>
    </div>
    <div class="tools">
      <button class="icon-btn" id="pauseBtn" title="Pause (P)" tabindex="-1">II</button>
      <button class="icon-btn" id="restartBtn" title="Restart (R)" tabindex="-1">↻</button>
    </div>
  </div>
</div>
<div class="overlay" id="titleOverlay">
  <div style="text-align:center;max-width:480px;">
    <svg width="390" height="58" viewBox="0 0 390 58" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin:0 auto 14px;display:block;max-width:100%;">
      <rect x="8" y="14" width="28" height="28" stroke="#f59e0b" stroke-width="3"/>
      <polygon points="18,22 30,28 18,34" fill="#f59e0b"/>
      <text x="50" y="38" fill="#f4f4f5" font-family="ui-sans-serif,system-ui,sans-serif" font-weight="800" font-size="25" letter-spacing="0.1em">BREACH PROTOCOL</text>
    </svg>
    <p style="font-size:14px;color:#d4d4d8;margin-bottom:22px;">Stay behind concrete cover, evade amber searchlights, and hack all three relay terminals.</p>
    <button class="btn" id="startBtn" data-start="true">Infiltrate</button>
  </div>
  <div class="hint">WASD / Arrows Move · Space Dash · Esc Pause</div>
</div>
<div class="overlay hidden" id="pauseOverlay">
  <div class="card">
    <h2>Paused</h2>
    <p>Operation suspended.</p>
    <div class="btn-row">
      <button class="btn" id="resumeBtn">Resume</button>
      <button class="btn btn-ghost" id="pauseRestartBtn">Restart</button>
    </div>
  </div>
</div>
<div class="overlay hidden" id="overOverlay">
  <div class="card">
    <h2 id="endTitle">Detected</h2>
    <div class="stats-row">
      <div class="stat"><span class="stat-label">Floor</span><span class="stat-val" id="endFloor">1</span></div>
      <div class="stat"><span class="stat-label">Relays</span><span class="stat-val" id="endRelays">0/3</span></div>
      <div class="stat"><span class="stat-label">Time</span><span class="stat-val" id="endTime">0s</span></div>
    </div>
    <button class="btn" id="retryBtn" data-start="true">Play Again</button>
  </div>
</div>
<script>
(() => {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  const relaysEl = document.getElementById('relaysEl');
  const alertEl = document.getElementById('alertEl');
  const floorEl = document.getElementById('floorEl');
  let W = 960, H = 540, dpr = 1;
  const resize = () => {
    const r = c.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(200, r.height);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); window.addEventListener('resize', resize);

  let state = 'title', floor = 1, exposure = 0, elapsed = 0, time = 0;
  const keys = new Set();
  const p = { x: 80, y: 80, dashT: 0, dashCd: 0 };
  let blocks = [], nodes = [], lights = [];

  const setState = (s) => {
    state = s; document.body.dataset.state = s;
    document.getElementById('titleOverlay').classList.toggle('hidden', s !== 'title');
    document.getElementById('pauseOverlay').classList.toggle('hidden', s !== 'paused');
    document.getElementById('overOverlay').classList.toggle('hidden', s !== 'gameover');
    if (s === 'playing') keys.clear();
  };

  const buildFloor = (f) => {
    floor = f; exposure = 0;
    p.x = W * 0.1; p.y = H * 0.5; p.dashT = 0; p.dashCd = 0;
    blocks = [
      { x: W * 0.25, y: H * 0.22, w: W * 0.08, h: H * 0.24 },
      { x: W * 0.25, y: H * 0.58, w: W * 0.08, h: H * 0.24 },
      { x: W * 0.52, y: H * 0.34, w: W * 0.11, h: H * 0.32 },
      { x: W * 0.74, y: H * 0.16, w: W * 0.07, h: H * 0.22 },
    ];
    nodes = [
      { x: W * 0.42, y: H * 0.18, done: false },
      { x: W * 0.44, y: H * 0.82, done: false },
      { x: W * 0.88, y: H * 0.52, done: false },
    ];
    lights = [
      { x: W * 0.38, y: H * 0.48, a: 0, span: 0.48, len: 210, spd: 0.65 + f * 0.14 },
      { x: W * 0.69, y: H * 0.22, a: 1.9, span: 0.46, len: 220, spd: -(0.55 + f * 0.12) },
      { x: W * 0.72, y: H * 0.82, a: -1.4, span: 0.44, len: 210, spd: 0.72 + f * 0.1 },
    ];
    updateHud();
  };

  const updateHud = () => {
    const done = nodes.filter((n) => n.done).length;
    relaysEl.textContent = done + '/3';
    alertEl.textContent = Math.round(exposure) + '%';
    alertEl.style.color = exposure > 60 ? '#ef4444' : exposure > 25 ? '#f59e0b' : '#f4f4f5';
    floorEl.textContent = String(floor);
  };

  const startRun = (f = 1) => { elapsed = 0; buildFloor(f); setState('playing'); };

  const hitsBlock = (nx, ny, r = 10) => blocks.some((b) => nx + r > b.x && nx - r < b.x + b.w && ny + r > b.y && ny - r < b.y + b.h);

  const step = (dt) => {
    time += dt;
    if (state !== 'playing') { for (const l of lights) l.a += l.spd * 0.4 * dt; return; }
    elapsed += dt;
    let ix = 0, iy = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy) || 1;
    const sp = p.dashT > 0 ? 410 : 195;
    p.dashT = Math.max(0, p.dashT - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    const nx = Math.max(18, Math.min(W - 18, p.x + (ix / mag) * sp * dt));
    if (!hitsBlock(nx, p.y)) p.x = nx;
    const ny = Math.max(18, Math.min(H - 18, p.y + (iy / mag) * sp * dt));
    if (!hitsBlock(p.x, ny)) p.y = ny;

    let seen = false;
    for (const l of lights) {
      l.a += l.spd * dt;
      const dx = p.x - l.x, dy = p.y - l.y;
      const dist = Math.hypot(dx, dy);
      if (dist < l.len) {
        let diff = Math.atan2(dy, dx) - l.a;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < l.span * 0.5) seen = true;
      }
    }
    exposure = seen ? Math.min(100, exposure + 68 * dt) : Math.max(0, exposure - 34 * dt);

    for (const n of nodes) {
      if (!n.done && Math.hypot(p.x - n.x, p.y - n.y) < 26) { n.done = true; }
    }
    updateHud();

    if (exposure >= 100) {
      document.getElementById('endTitle').textContent = 'Compromised';
      document.getElementById('endFloor').textContent = String(floor);
      document.getElementById('endRelays').textContent = nodes.filter((n) => n.done).length + '/3';
      document.getElementById('endTime').textContent = Math.round(elapsed) + 's';
      setState('gameover');
    } else if (nodes.every((n) => n.done)) {
      if (floor < 3) buildFloor(floor + 1);
      else {
        document.getElementById('endTitle').textContent = 'Sector Cleared';
        document.getElementById('endFloor').textContent = '3/3';
        document.getElementById('endRelays').textContent = '3/3';
        document.getElementById('endTime').textContent = Math.round(elapsed) + 's';
        setState('gameover');
      }
    }
  };

  const draw = () => {
    ctx.fillStyle = '#090b10'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Searchlight cones
    for (const l of lights) {
      ctx.save();
      const gr = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.len);
      gr.addColorStop(0, 'rgba(245,158,11,0.38)');
      gr.addColorStop(1, 'rgba(245,158,11,0.02)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.arc(l.x, l.y, l.len, l.a - l.span / 2, l.a + l.span / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(l.x, l.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Cover blocks
    for (const b of blocks) {
      ctx.fillStyle = '#181c24'; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    // Relay nodes
    for (const n of nodes) {
      ctx.save(); ctx.translate(n.x, n.y);
      ctx.strokeStyle = n.done ? '#22c55e' : '#f59e0b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 14 + (n.done ? 0 : Math.sin(time * 5) * 2), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = n.done ? '#22c55e' : '#f59e0b';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }

    // Operative
    ctx.fillStyle = p.dashT > 0 ? '#fde68a' : '#f4f4f5';
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#090b10'; ctx.lineWidth = 2; ctx.stroke();
  };

  buildFloor(1);
  let last = performance.now();
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) startRun(1);
    else if (state === 'gameover' && e.code === 'Enter') startRun(1);
    else if ((e.code === 'Escape' || e.code === 'KeyP') && (state === 'playing' || state === 'paused')) setState(state === 'playing' ? 'paused' : 'playing');
    else if (e.code === 'KeyR' && state !== 'title') startRun(1);
    else if (e.code === 'Space' && state === 'playing' && p.dashCd <= 0) { p.dashT = 0.16; p.dashCd = 0.9; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  document.getElementById('startBtn').onclick = () => startRun(1);
  document.getElementById('retryBtn').onclick = () => startRun(1);
  document.getElementById('resumeBtn').onclick = () => setState('playing');
  document.getElementById('pauseRestartBtn').onclick = () => startRun(1);
  document.getElementById('restartBtn').onclick = (e) => { e.currentTarget.blur(); startRun(1); };
  document.getElementById('pauseBtn').onclick = (e) => { e.currentTarget.blur(); if (state === 'playing' || state === 'paused') setState(state === 'playing' ? 'paused' : 'playing'); };
  if (new URLSearchParams(location.search).get('autostart') === '1') startRun(1);
})();
</script>
</body>
</html>`;

export const SPORE_LINE_DEMO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Spore Line — Rail Runner Demo</title>
<style>${baseStyle('#2dd4bf', '#070b0b')}</style>
</head>
<body data-state="title">
<canvas id="c"></canvas>
<div class="hud">
  <div class="hud-top">
    <div class="cluster">
      <div class="stat"><span class="stat-label">Spores</span><span class="stat-val" id="scoreEl">0</span></div>
      <div class="stat"><span class="stat-label">Speed</span><span class="stat-val" id="spdEl">1.0x</span></div>
      <div class="stat"><span class="stat-label">Shield</span><div class="pips" id="hpPips"></div></div>
    </div>
    <div class="tools">
      <button class="icon-btn" id="pauseBtn" title="Pause (P)" tabindex="-1">II</button>
      <button class="icon-btn" id="restartBtn" title="Restart (R)" tabindex="-1">↻</button>
    </div>
  </div>
</div>
<div class="overlay" id="titleOverlay">
  <div style="text-align:center;max-width:480px;">
    <svg width="280" height="58" viewBox="0 0 280 58" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin:0 auto 14px;display:block;">
      <circle cx="24" cy="29" r="14" stroke="#2dd4bf" stroke-width="3"/>
      <circle cx="24" cy="29" r="5" fill="#fbbf24"/>
      <text x="52" y="38" fill="#f4f4f5" font-family="ui-sans-serif,system-ui,sans-serif" font-weight="800" font-size="30" letter-spacing="0.08em">SPORE LINE</text>
    </svg>
    <p style="font-size:14px;color:#d4d4d8;margin-bottom:22px;">Switch basalt transit tracks, harvest glowing amber cores, and clear collapsed rail pylons.</p>
    <button class="btn" id="startBtn" data-start="true">Board Train</button>
  </div>
  <div class="hint">A / D or Arrows Switch Rail · Space Jump · Esc Pause</div>
</div>
<div class="overlay hidden" id="pauseOverlay">
  <div class="card">
    <h2>Paused</h2>
    <p>Transit line halted.</p>
    <div class="btn-row">
      <button class="btn" id="resumeBtn">Resume</button>
      <button class="btn btn-ghost" id="pauseRestartBtn">Restart</button>
    </div>
  </div>
</div>
<div class="overlay hidden" id="overOverlay">
  <div class="card">
    <h2>Derailed</h2>
    <div class="stats-row">
      <div class="stat"><span class="stat-label">Spores</span><span class="stat-val" id="finalScore">0</span></div>
      <div class="stat"><span class="stat-label">Best</span><span class="stat-val" id="bestScore">0</span></div>
      <div class="stat"><span class="stat-label">Dist</span><span class="stat-val" id="finalDist">0m</span></div>
    </div>
    <button class="btn" id="retryBtn" data-start="true">Run Again</button>
  </div>
</div>
<div class="touch-pad">
  <div style="display:flex;gap:10px;">
    <button class="tbtn" id="tLeft" aria-label="Left Rail">◀</button>
    <button class="tbtn" id="tRight" aria-label="Right Rail">▶</button>
  </div>
  <button class="tbtn" id="tJump" aria-label="Jump">▲</button>
</div>
<script>
(() => {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  const scoreEl = document.getElementById('scoreEl');
  const spdEl = document.getElementById('spdEl');
  const hpPips = document.getElementById('hpPips');
  let W = 960, H = 540, dpr = 1;
  const resize = () => {
    const r = c.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(320, r.width); H = Math.max(200, r.height);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); window.addEventListener('resize', resize);

  let state = 'title', lane = 1, laneX = 0, hp = 3, score = 0, dist = 0, speed = 1, best = 0;
  try { best = parseInt(localStorage.getItem('sporeline_best') || '0', 10) || 0; } catch {}
  let jumpY = 0, jumpV = 0, inv = 0, items = [], spawnT = 0.6, scroll = 0, time = 0;

  const setState = (s) => {
    state = s; document.body.dataset.state = s;
    document.getElementById('titleOverlay').classList.toggle('hidden', s !== 'title');
    document.getElementById('pauseOverlay').classList.toggle('hidden', s !== 'paused');
    document.getElementById('overOverlay').classList.toggle('hidden', s !== 'gameover');
  };

  const renderHud = () => {
    scoreEl.textContent = String(score);
    spdEl.textContent = speed.toFixed(1) + 'x';
    hpPips.innerHTML = [0,1,2].map((i) => '<span class="pip' + (i < hp ? ' full' : '') + '"></span>').join('');
  };

  const start = () => {
    lane = 1; laneX = 0; hp = 3; score = 0; dist = 0; speed = 1; jumpY = 0; jumpV = 0; inv = 0; items = []; spawnT = 0.7;
    renderHud(); setState('playing');
  };

  const laneToScreen = (l, z) => {
    const horizon = H * 0.24;
    const y = horizon + (H - horizon) * Math.pow(z, 1.85);
    const spread = (W * 0.42) * (0.14 + z * 0.92);
    return { x: W * 0.5 + l * spread * 0.62, y, scale: 0.16 + z * 1.15 };
  };

  const moveLane = (d) => { if (state === 'playing') lane = Math.max(0, Math.min(2, lane + d)); };
  const doJump = () => { if (state === 'playing' && jumpY <= 2) jumpV = 540; };

  const step = (dt) => {
    time += dt;
    if (state !== 'playing') { scroll = (scroll + dt * 0.5) % 1; return; }
    speed = Math.min(2.6, 1 + dist * 0.00055);
    dist += dt * 110 * speed;
    scroll = (scroll + dt * speed * 1.6) % 1;
    laneX += ((lane - 1) - laneX) * Math.min(1, dt * 15);
    if (jumpY > 0 || jumpV !== 0) {
      jumpY += jumpV * dt; jumpV -= 1550 * dt;
      if (jumpY <= 0) { jumpY = 0; jumpV = 0; }
    }
    inv = Math.max(0, inv - dt);
    spawnT -= dt * speed;
    if (spawnT <= 0) {
      const l = Math.floor(Math.random() * 3);
      const isSpore = Math.random() < 0.56;
      items.push({ lane: l, z: 0.02, kind: isSpore ? 'spore' : 'barrier', hit: false });
      spawnT = 0.52 + Math.random() * 0.35;
    }

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.z += dt * speed * 0.78;
      if (!it.hit && it.z >= 0.84 && it.z <= 0.97 && Math.abs((it.lane - 1) - laneX) < 0.42) {
        it.hit = true;
        if (it.kind === 'spore') { score += 10; renderHud(); items.splice(i, 1); continue; }
        else if (jumpY < 32 && inv <= 0) {
          hp -= 1; inv = 0.9; renderHud();
          if (hp <= 0) {
            if (score > best) { best = score; try { localStorage.setItem('sporeline_best', String(best)); } catch {} }
            document.getElementById('finalScore').textContent = String(score);
            document.getElementById('bestScore').textContent = String(best);
            document.getElementById('finalDist').textContent = Math.round(dist) + 'm';
            setState('gameover');
          }
        }
      }
      if (it.z > 1.15) items.splice(i, 1);
    }
  };

  const draw = () => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070b0b'); bg.addColorStop(0.32, '#0f1c1c'); bg.addColorStop(1, '#09090b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Horizon glow
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.24, 8, W * 0.5, H * 0.24, W * 0.36);
    glow.addColorStop(0, 'rgba(45,212,191,0.22)'); glow.addColorStop(1, 'rgba(45,212,191,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H * 0.65);

    // Three perspective rails
    for (let l = -1; l <= 1; l++) {
      const a = laneToScreen(l, 0), b = laneToScreen(l, 1.05);
      ctx.strokeStyle = 'rgba(45,212,191,0.3)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // Moving ties
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    for (let i = 0; i < 12; i++) {
      const z = ((i / 12) + scroll / 12) % 1;
      const pL = laneToScreen(-1.35, z), pR = laneToScreen(1.35, z);
      ctx.lineWidth = Math.max(1, z * 3.5);
      ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();
    }

    // Items sorted far -> near
    const sorted = [...items].sort((a, b) => a.z - b.z);
    for (const it of sorted) {
      const pt = laneToScreen(it.lane - 1, it.z);
      if (it.kind === 'spore') {
        const rad = 14 * pt.scale;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(pt.x, pt.y - 16 * pt.scale, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 2; ctx.stroke();
      } else {
        const w = 52 * pt.scale, h = 28 * pt.scale;
        ctx.fillStyle = '#27272a'; ctx.fillRect(pt.x - w / 2, pt.y - h, w, h);
        ctx.fillStyle = '#f97316'; ctx.fillRect(pt.x - w / 2, pt.y - h, w, 6 * pt.scale);
      }
    }

    // Train pod
    const pp = laneToScreen(laneX, 0.9);
    ctx.save(); ctx.translate(pp.x, pp.y - jumpY * 0.72);
    if (inv > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, jumpY * 0.72, 28, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b'; ctx.fillRect(-26, -34, 52, 30);
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 2.5; ctx.strokeRect(-26, -34, 52, 30);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(-10, -24, 20, 8);
    ctx.restore();
  };

  let last = performance.now();
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) start();
    else if (state === 'gameover' && e.code === 'Enter') start();
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') moveLane(-1);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') moveLane(1);
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') doJump();
    else if ((e.code === 'Escape' || e.code === 'KeyP') && (state === 'playing' || state === 'paused')) setState(state === 'playing' ? 'paused' : 'playing');
    else if (e.code === 'KeyR' && state !== 'title') start();
  });
  document.getElementById('startBtn').onclick = start;
  document.getElementById('retryBtn').onclick = start;
  document.getElementById('resumeBtn').onclick = () => setState('playing');
  document.getElementById('pauseRestartBtn').onclick = start;
  document.getElementById('restartBtn').onclick = (e) => { e.currentTarget.blur(); start(); };
  document.getElementById('pauseBtn').onclick = (e) => { e.currentTarget.blur(); if (state === 'playing' || state === 'paused') setState(state === 'playing' ? 'paused' : 'playing'); };
  document.getElementById('tLeft').onclick = () => moveLane(-1);
  document.getElementById('tRight').onclick = () => moveLane(1);
  document.getElementById('tJump').onclick = doJump;
  if (new URLSearchParams(location.search).get('autostart') === '1') start();
})();
</script>
</body>
</html>`;
