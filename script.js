'use strict';
/* DUEL OF SPEED — corrida rítmica para 2 jogadores (Canvas + JS puro) */
let RACE = 1500, SOUND = true, MODE = 2, botT = -1, botPrev = 0; const PEN = 2, MAXV = 92;
const CFG = [{ name: 'JOGADOR 1', label: 'ESPAÇO', color: '#27e1ff', mod: { spd: 1, acc: 1, ctl: 1 } }, { name: 'JOGADOR 2', label: 'ENTER', color: '#ff4d6d', mod: { spd: 1, acc: 1, ctl: 1 } }];
const $ = id => document.getElementById(id), cv = $('game'), g = cv.getContext('2d');
let W, H, phase = 'menu', clock = 0, lt = 0, lightsOn = 0, goDelay = 0, raceT = 0, endT = null, bannerT = 0, players = [];
const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
addEventListener('resize', resize); resize();

/* ---------- áudio (WebAudio, sem arquivos) ---------- */
let ac;
function beep(f, d = .12, type = 'square', v = .05) {
  if (!SOUND) return;
  try { ac = ac || new AudioContext(); const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f;
    a.gain.setValueAtTime(v, ac.currentTime); a.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d);
    o.connect(a); a.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {}
}

/* ---------- estado ---------- */
const mk = c => ({ c, dist: 0, speed: 0, rpm: .15, ph: 0, fs: false, pen: 0, fin: null, perf: 0, good: 0, miss: 0, combo: 0, top: 0,
  react: null, presses: 0, hits: 0, fb: '', fbT: 0, fbCol: '#fff', flash: 0, kick: 0 });
players = CFG.map(mk);
const tri = v => { v %= 2; return v < 1 ? v : 2 - v; };
const hs = a => { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x); };
const curve = z => Math.sin(z / 420) * .5 + Math.sin(z / 175) * .28;
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const banner = (t, ms = 0) => { $('banner').textContent = t; bannerT = ms; };
function setLights() { [...$('lights').children].forEach((l, i) => l.classList.toggle('on', i < lightsOn)); }

function startRace() {
  botT = -1; botPrev = 0; players = CFG.map(mk); phase = 'grid'; clock = 0; lt = 0; lightsOn = 0; goDelay = 0; raceT = 0; endT = null;
  UI.hideAll(); show('lights', true); setLights(); banner('PREPARE-SE...');
}
function showMenu() { phase = 'menu'; players = CFG.map(mk); show('lights', false); banner(''); UI.go('menu'); }

/* ---------- entrada ---------- */
function press(i) {
  const p = players[i]; if (!p) return;
  if (phase === 'grid') { p.kick = 1; beep(110, .06, 'sawtooth'); return; }
  if (phase === 'lights') { // largada queimada: penalidade só para quem apertou
    if (!p.fs) { p.fs = true; p.pen = PEN; p.fb = 'LARGADA QUEIMADA! +' + PEN + 's'; p.fbT = 3; p.fbCol = '#ff3b30'; beep(90, .4, 'sawtooth'); }
    return; }
  if (phase !== 'race' || p.fin !== null) return;
  if (p.react === null) p.react = raceT;
  p.presses++; p.kick = 1;
  const m = p.c.mod, prog = p.dist / RACE, pw = (.06 - .025 * prog) * m.ctl, gw = (.17 - .06 * prog) * m.ctl, err = Math.abs(tri(p.ph) - .5);
  if (err < pw) { p.perf++; p.hits++; p.combo++; p.speed += (11 + Math.min(p.combo, 10) * .7) * m.acc; p.fb = 'PERFEITO!'; p.fbCol = '#ffd60a'; p.flash = 1; beep(880, .08, 'triangle', .07); }
  else if (err < gw) { p.good++; p.hits++; p.speed += 6 * m.acc; p.fb = 'BOM'; p.fbCol = '#7affc7'; beep(520, .06, 'triangle'); }
  else { p.miss++; p.combo = 0; p.speed = Math.max(0, p.speed - 2.5); p.fb = 'FORA DO RITMO'; p.fbCol = '#ff6b6b'; beep(140, .08, 'sawtooth'); }
  p.speed = Math.min(p.speed, MAXV * m.spd); p.fbT = .7;
}
/* CPU (modo 1 jogador): aperta logo após o marcador cruzar o centro, com atraso e erros aleatórios */
function bot(dt) { const p = players[1]; if (p.fin !== null) return; const a = tri(p.ph);
  if (botT >= 0) { if ((botT -= dt) < 0) { botT = -1; if (Math.random() > .1) press(1); } }
  else if ((botPrev - .5) * (a - .5) < 0) botT = Math.random() * .06; botPrev = a; }
const down = {}, idOf = c => c === 'Space' ? 0 : (c === 'Enter' || c === 'NumpadEnter') ? 1 : -1;
addEventListener('keydown', e => { const i = idOf(e.code); if (i < 0) return; e.preventDefault();
  if ((i === 1 && MODE === 1) || e.repeat || down[i]) return; down[i] = true; press(i); }); // tecla mantida = 1 aperto só
addEventListener('keyup', e => { const i = idOf(e.code); if (i < 0) return; e.preventDefault(); down[i] = false; });
addEventListener('blur', () => { down[0] = down[1] = false; });
const btn = (id, fn) => $(id).addEventListener('click', e => { e.currentTarget.blur(); fn(); });

/* ---------- lógica ---------- */
function update(dt) {
  if (bannerT > 0 && (bannerT -= dt) <= 0) banner('');
  if (phase === 'menu' || phase === 'intro') { players.forEach(p => { p.speed = 55; p.dist = (p.dist + 55 * dt) % 1300; }); return; }
  if (phase === 'grid') { clock += dt; players.forEach(p => { p.kick *= .9; p.rpm = .15 + p.kick * .5; });
    if (clock > 2.5) { phase = 'lights'; lt = 0; banner('ATENÇÃO...'); } return; }
  if (phase === 'lights') { lt += dt; players.forEach(p => { p.fbT = Math.max(0, p.fbT - dt); p.kick *= .9; p.rpm = .15; });
    if (lightsOn < 5 && lt >= .9) { lt = 0; lightsOn++; setLights(); beep(440, .15); if (lightsOn === 5) goDelay = .8 + Math.random() * 2.4; }
    else if (lightsOn === 5 && (goDelay -= dt) <= 0) { lightsOn = 0; setLights(); phase = 'race'; raceT = 0; banner('LARGADA!', 1.2); beep(1040, .5, 'square', .08); }
    return; }
  if (phase === 'race' || phase === 'ending') {
    raceT += dt; if (MODE === 1 && phase === 'race') bot(dt);
    players.forEach(p => {
      p.fbT = Math.max(0, p.fbT - dt); p.flash = Math.max(0, p.flash - dt * 3); p.kick *= .88;
      if (p.fin === null) {
        const prog = Math.min(1, p.dist / RACE), period = 1.25 - .55 * prog;
        p.ph += dt / period * 2;
        p.speed = Math.max(0, p.speed - (3 + p.speed * .07) * dt); // desaceleração gradual
        p.dist += p.speed * dt; p.top = Math.max(p.top, p.speed);
        if (p.dist >= RACE) { p.fin = raceT - (p.dist - RACE) / Math.max(p.speed, 1); p.fb = 'CHEGADA!'; p.fbT = 99; p.fbCol = '#fff'; beep(660, .4, 'triangle'); }
      } else { p.speed *= 1 - .6 * dt; p.dist += p.speed * dt; }
      const gear = Math.min(6, 1 + Math.floor(p.speed / 15)), fr = (p.speed - (gear - 1) * 15) / 15;
      p.rpm = Math.min(1, .25 + .65 * Math.min(1, Math.max(0, fr)) + p.kick * .1);
    });
    const f = players.filter(p => p.fin !== null), first = f.length ? Math.min(...f.map(p => p.fin)) : 0;
    if (phase === 'race' && (f.length === 2 || (f.length === 1 && raceT - first > 20))) { phase = 'ending'; endT = 0; banner('FIM DE CORRIDA!'); }
    if (phase === 'ending' && (endT += dt) > 1.8) showResults();
  }
}
const total = p => p.fin === null ? Infinity : p.fin + p.pen;
function rank(i) { const p = players[i], o = players[1 - i];
  if (p.fin !== null || o.fin !== null) { const a = total(p), b = total(o); return a <= b ? 1 : 2; }
  return p.dist >= o.dist ? 1 : 2; }
function showResults() {
  phase = 'results'; show('lights', false); banner('');
  const a = total(players[0]), b = total(players[1]), w = Math.abs(a - b) < .001 ? -1 : a < b ? 0 : 1;
  $('winner').textContent = w < 0 ? 'EMPATE!' : CFG[w].name + ' VENCEU!'; UI.afterRace(w);
  $('stats2').innerHTML = players.map((p, i) => { const t = total(p), dnf = t === Infinity;
    return `<div class="card p${i + 1} ${w === i ? 'win' : ''}"><h3>${w === i ? '🏆 ' : ''}${CFG[i].name}</h3>
    Tempo: ${dnf ? 'DNF' : p.fin.toFixed(2) + 's'}<br>Penalidade: +${p.pen.toFixed(1)}s<br><b>Final: ${dnf ? 'DNF' : t.toFixed(2) + 's'}</b><br>
    Distância: ${Math.min(RACE, Math.floor(p.dist))} m<br>Vel. máx: ${Math.round(p.top * 3.6)} km/h<br>Vel. média: ${p.fin ? Math.round(RACE / p.fin * 3.6) : '-'} km/h<br>
    Perfeitos: ${p.perf} · Bons: ${p.good} · Erros: ${p.miss}<br>Precisão: ${p.presses ? Math.round(p.hits / p.presses * 100) : 0}%<br>Reação: ${p.react === null ? '-' : p.react.toFixed(2) + 's'}</div>`; }).join('');
  UI.go('results');
}

/* ---------- renderização ---------- */
function geom(dz, pd, w, cam) { const t = 20 / dz; return [w / 2 + (curve(pd + dz) - curve(pd)) * t * w * 5 + cam * t * w, t * w * .85, t]; }
function drawView(p, i, x0, w, h) {
  const tm = performance.now() / 1000, sp = Math.min(1, p.speed / MAXV), cam = Math.sin(tm * 1.1 + i) * .012 * sp,
    hy = h * .4 + Math.sin(tm * 2.3 + i) * sp * 2 + (Math.random() - .5) * sp * 3;
  g.save(); g.translate(x0, 0); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  let gr = g.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, '#0b1d4a'); gr.addColorStop(.6, '#ff6a3d'); gr.addColorStop(1, '#ffc46b');
  g.fillStyle = gr; g.fillRect(0, 0, w, hy + 2);
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(w * .7, hy * .78, h * .07, 0, 7); g.fill();
  const sh = (curve(p.dist + 300) - curve(p.dist)) * w * .8;
  for (let L = 0; L < 2; L++) { g.fillStyle = L ? '#1b2a52' : '#2c3b6b'; g.beginPath(); g.moveTo(0, hy);
    for (let x = 0; x <= w; x += 12) { const xx = x + sh * (L ? 1.4 : .8); g.lineTo(x, hy - (Math.sin(xx * .011 + L * 3) * .5 + .6 + Math.sin(xx * .031) * .2) * h * (L ? .07 : .11)); }
    g.lineTo(w, hy); g.fill(); }
  // pista em perspectiva (scanlines)
  for (let y = Math.floor(hy) + 1; y < h; y += 2) {
    const t = (y - hy) / (h - hy), dz = 20 / t, wz = p.dist + dz, b = (wz / 8 | 0) & 1, [cx, hw] = geom(dz, p.dist, w, cam);
    g.fillStyle = b ? '#1d7a38' : '#238c42'; g.fillRect(0, y, w, 2);
    g.fillStyle = b ? '#e8262d' : '#f2f2f2'; g.fillRect(cx - hw * 1.14, y, hw * 2.28, 2);
    g.fillStyle = b ? '#3a3d46' : '#41454f'; g.fillRect(cx - hw, y, hw * 2, 2);
    if (b) { g.fillStyle = '#e6e6e6'; g.fillRect(cx - hw * .012, y, hw * .024, 2); }
    g.fillStyle = '#ddd'; g.fillRect(cx - hw * .96, y, hw * .02, 2); g.fillRect(cx + hw * .94, y, hw * .02, 2);
    if (wz >= RACE && wz < RACE + 6) for (let k = 0; k < 14; k++) { g.fillStyle = (k + (wz / 3 | 0)) & 1 ? '#fff' : '#111'; g.fillRect(cx - hw + k * hw / 7, y, hw / 7 + 1, 2); }
    if (wz > 6 && wz < 9) { g.fillStyle = '#fff'; g.fillRect(cx - hw, y, hw * 2, 2); }
  }
  // cenário
  const cols = ['#ff3b30', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'], words = ['TURBO', 'NITRO', 'APEX', 'DUEL', 'SPEED'];
  for (let z = Math.ceil((p.dist + 500) / 40) * 40; z > p.dist + 26; z -= 40) {
    const dz = z - p.dist, [cx, hw, t] = geom(dz, p.dist, w, cam), y = hy + t * (h - hy), u = t * w, k = z / 40;
    for (const s of [-1, 1]) {
      g.fillStyle = k & 1 ? '#d8d8d8' : '#c0262d'; g.fillRect(cx + s * hw * 1.25 - u * .15, y - u * .035, u * .3, u * .035);
      const kind = Math.floor(hs(k * 2 + s) * 5), x = cx + s * hw * 1.75;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - u * .14, y - u * .006, u * .28, u * .012);
      if (kind === 0) { const c = Math.floor(hs(k) * 5); g.fillStyle = '#333'; g.fillRect(x - u * .1, y - u * .22, u * .012, u * .22); g.fillRect(x + u * .09, y - u * .22, u * .012, u * .22);
        g.fillStyle = cols[c]; g.fillRect(x - u * .15, y - u * .36, u * .3, u * .15); g.fillStyle = '#fff'; g.font = `bold ${u * .07}px Arial`; g.textAlign = 'center'; g.fillText(words[c], x, y - u * .26); }
      else if (kind === 1) { g.fillStyle = '#4a4f60'; g.fillRect(x - u * .25, y - u * .2, u * .5, u * .2);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { g.fillStyle = `hsl(${hs(k + r * 9 + c * 3 + s) * 360},70%,60%)`; g.fillRect(x - u * .24 + c * u * .048, y - u * .19 + r * u * .045, u * .03, u * .03); } }
      else if (kind === 2) { g.fillStyle = '#5a3a1e'; g.fillRect(x - u * .012, y - u * .12, u * .024, u * .12); g.fillStyle = '#157a35'; g.beginPath(); g.arc(x, y - u * .17, u * .09, 0, 7); g.fill(); }
      else if (kind === 3) { g.fillStyle = '#888'; g.fillRect(x - u * .008, y - u * .3, u * .016, u * .3); g.fillStyle = '#fffbc0'; g.fillRect(x - u * .05, y - u * .31, u * .06, u * .02); }
    }
  }
  const fd = RACE - p.dist;
  if (fd > 26 && fd < 500) { const [cx, hw, t] = geom(fd, p.dist, w, cam), y = hy + t * (h - hy), u = t * w;
    g.fillStyle = '#222'; g.fillRect(cx - hw * 1.2, y - u * .5, u * .03, u * .5); g.fillRect(cx + hw * 1.2, y - u * .5, u * .03, u * .5);
    for (let k = 0; k < 16; k++) { g.fillStyle = k & 1 ? '#fff' : '#111'; g.fillRect(cx - hw * 1.2 + k * hw * 2.4 / 16, y - u * .5, hw * 2.4 / 16 + 1, u * .1); } }
  gr = g.createLinearGradient(0, hy - 8, 0, hy + h * .1); gr.addColorStop(0, 'rgba(255,190,120,.5)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(0, hy - 8, w, h * .1 + 8);
  // efeitos de velocidade
  if (sp > .2) { g.strokeStyle = `rgba(255,255,255,${(sp - .2) * .5})`; g.lineWidth = 2; const fr = Math.floor(tm * 30);
    for (let n = 0; n < 30; n++) { const a = hs(n + fr * .37) * 6.28, r1 = h * (.15 + hs(n * 3 + fr) * .3), r2 = r1 + h * .25 * sp;
      g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r1 * 1.4, hy + Math.sin(a) * r1 * .8); g.lineTo(w / 2 + Math.cos(a) * r2 * 1.4, hy + Math.sin(a) * r2 * .8); g.stroke(); } }
  if (p.flash > 0) { g.fillStyle = `rgba(255,230,120,${p.flash * .25})`; g.fillRect(0, 0, w, h); }
  gr = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * (.9 - sp * .15)); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  cockpit(p, i, w, h, curve(p.dist + 60) - curve(p.dist), tm); hud(p, i, w, h); g.restore();
}
function gauge(cx, cy, r, v, max, label, txt, col) {
  g.save(); g.translate(cx, cy); g.fillStyle = '#05070d'; g.beginPath(); g.arc(0, 0, r * 1.12, 0, 7); g.fill(); g.strokeStyle = '#2a3350'; g.lineWidth = 3; g.stroke();
  const a0 = .75 * Math.PI, a1 = 2.25 * Math.PI;
  for (let k = 0; k <= 10; k++) { const a = a0 + (a1 - a0) * k / 10; g.strokeStyle = k >= 8 && label === 'RPM' ? '#ff3b30' : '#9fb0d8'; g.lineWidth = k % 5 ? 1 : 2;
    g.beginPath(); g.moveTo(Math.cos(a) * r * .82, Math.sin(a) * r * .82); g.lineTo(Math.cos(a) * r * .98, Math.sin(a) * r * .98); g.stroke(); }
  const a = a0 + (a1 - a0) * Math.min(1, v / max); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .85, Math.sin(a) * r * .85); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold ${r * .34}px Arial`; g.fillText(txt, 0, r * .55); g.font = `${r * .2}px Arial`; g.fillStyle = '#8fa'; g.fillText(label, 0, r * .78); g.restore();
}
function cockpit(p, i, w, h, bend, tm) {
  g.fillStyle = '#07090f'; g.fillRect(0, 0, w, h * .05);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .12, 0); g.lineTo(w * .035, h * .72); g.lineTo(0, h * .78); g.fill();
  g.beginPath(); g.moveTo(w, 0); g.lineTo(w * .88, 0); g.lineTo(w * .965, h * .72); g.lineTo(w, h * .78); g.fill();
  g.fillStyle = '#10131c'; g.fillRect(w * .4, h * .03, w * .2, h * .07); g.fillStyle = 'rgba(120,160,220,.25)'; g.fillRect(w * .41, h * .04, w * .18, h * .05);
  let gr = g.createLinearGradient(0, h * .66, 0, h); gr.addColorStop(0, '#242a3b'); gr.addColorStop(.15, '#0e111a'); gr.addColorStop(1, '#05060a'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, h * .8); g.quadraticCurveTo(w * .5, h * .6, w, h * .8); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.strokeStyle = p.c.color; g.lineWidth = 2; g.globalAlpha = .7; g.beginPath(); g.moveTo(0, h * .8); g.quadraticCurveTo(w * .5, h * .6, w, h * .8); g.stroke(); g.globalAlpha = 1;
  const r = Math.min(w * .085, h * .095), gear = Math.min(6, 1 + Math.floor(p.speed / 15));
  gauge(w * .27, h * .82, r, p.rpm, 1, 'RPM', 'G' + gear, p.rpm > .85 ? '#ff3b30' : p.c.color);
  gauge(w * .73, h * .82, r, p.speed, MAXV, 'KM/H', Math.round(p.speed * 3.6), p.c.color);
  g.save(); g.translate(w / 2, h * 1.03); g.rotate(bend * 1.5 + Math.sin(tm * 3 + i) * .01 * (p.speed / MAXV)); g.scale(1, .8);
  g.strokeStyle = '#0a0a0e'; g.lineWidth = h * .04; g.beginPath(); g.arc(0, 0, h * .24, 0, 7); g.stroke();
  g.strokeStyle = '#2b2f3d'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, h * .26, 0, 7); g.stroke();
  g.strokeStyle = p.c.color; g.lineWidth = h * .045; g.beginPath(); g.moveTo(0, -h * .24); g.lineTo(0, -h * .2); g.stroke();
  g.strokeStyle = '#14161e'; g.lineWidth = h * .035; g.beginPath(); g.moveTo(-h * .22, 0); g.lineTo(h * .22, 0); g.moveTo(0, 0); g.lineTo(0, h * .22); g.stroke(); g.restore();
}
function rrect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function hud(p, i, w, h) {
  const L = i === 0, px = L ? w * .04 : w * .96, m = p.c.mod, d = Math.min(1, p.dist / RACE), pos = rank(i);
  g.textAlign = L ? 'left' : 'right'; g.font = `bold ${h * .022}px Arial`; g.fillStyle = p.c.color; g.fillText(p.c.name + ' [' + p.c.label + ']', px, h * .03);
  g.font = `italic 900 ${h * .09}px Arial`; g.fillStyle = pos === 1 ? '#ffd60a' : '#cbd5ff'; g.fillText(pos + 'º', px, h * .115);
  const tw = g.measureText(pos + 'º').width; g.font = `bold ${h * .026}px Arial`; g.fillStyle = '#fff'; g.fillText('/2', px + (L ? tw + 6 : -tw - 6), h * .115);
  g.font = `bold ${h * .02}px Arial`; g.fillText('Distância: ' + Math.round(d * 100) + '%', px, h * .15);
  rrect(L ? px : px - w * .16, h * .16, w * .16, h * .01, '#0008'); rrect(L ? px : px - w * .16 * d, h * .16, w * .16 * d, h * .01, p.c.color);
  if (p.pen) { g.fillStyle = '#ff3b30'; g.fillText('⚠ PENALIDADE +' + p.pen + 's', px, h * .2); }
  if (phase !== 'menu' && phase !== 'results') {
    const bx = w * .24, bw = w * .52, by = h * .055, bh = h * .03, prog = Math.min(1, p.dist / RACE), pw = (.06 - .025 * prog) * m.ctl, gw = (.17 - .06 * prog) * m.ctl;
    g.textAlign = 'center'; g.font = `bold ${h * .02}px Arial`; g.fillStyle = '#fff'; g.fillText('RITMO', w / 2, by - h * .01);
    rrect(bx - 3, by - 3, bw + 6, bh + 6, 'rgba(0,0,0,.65)'); const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#ff3b6b'); gr.addColorStop(.5, '#3a2d5c'); gr.addColorStop(1, '#ff3b6b'); rrect(bx, by, bw, bh, gr);
    rrect(bx + bw * (.5 - gw), by, bw * gw * 2, bh, 'rgba(122,255,199,.55)'); rrect(bx + bw * (.5 - pw), by, bw * pw * 2, bh, '#ffd60a');
    if (phase !== 'grid' && phase !== 'lights' && p.fin === null) { const mx = bx + bw * tri(p.ph); g.shadowColor = p.c.color; g.shadowBlur = 14; rrect(mx - 3, by - 6, 6, bh + 12, '#fff'); g.shadowBlur = 0; }
    const acc = p.presses ? p.hits / p.presses : 0; g.font = `bold ${h * .02}px Arial`; g.fillStyle = '#cbd5ff'; g.fillText('PRECISÃO ' + Math.round(acc * 100) + '%  ·  COMBO x' + p.combo, w / 2, by + bh + h * .03);
  }
  if (p.fbT > 0) { const big = p.fb.length > 12 || p.fb === 'CHEGADA!'; g.textAlign = 'center'; g.globalAlpha = Math.min(1, p.fbT * 2); g.fillStyle = p.fbCol;
    g.font = `italic 900 ${h * (big ? .06 : .05)}px Arial`; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText(p.fb, w / 2, big ? h * .3 : h * .4);
    if (p.fb === 'CHEGADA!' && p.fin) { g.font = `bold ${h * .04}px Arial`; g.fillText((p.fin + p.pen).toFixed(2) + 's', w / 2, h * .36); }
    g.shadowBlur = 0; g.globalAlpha = 1; }
}
function render() {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (MODE === 1) { drawView(players[0], 0, 0, W, H); return; }
  const hw = W / 2; players.forEach((p, i) => drawView(p, i, i * hw, hw, H));
  g.fillStyle = '#000'; g.fillRect(hw - 3, 0, 6, H); g.fillStyle = '#ffffff55'; g.fillRect(hw - 1, 0, 2, H);
}
let last = performance.now();
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); render(); requestAnimationFrame(loop); }
window.__duel = { update, render, press, get phase() { return phase; }, get players() { return players; }, startRace, showResults };
requestAnimationFrame(loop);
