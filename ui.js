'use strict';
/* Menus, economia, garagem, apostas e estatísticas (salvo em localStorage) */
const CARS = [{ n: 'Racer', c: '#ff2fa8', price: 0, s: [.6, .5, .5] }, { n: 'Turbo', c: '#2f7bff', price: 5000, s: [.7, .6, .6] },
  { n: 'Apex', c: '#6bff2f', price: 10000, s: [.8, .7, .6] }, { n: 'Phantom', c: '#b8bccc', price: 15000, s: [.9, .8, .8] }];
const UPS = [['VELOCIDADE', '⏱'], ['ACELERAÇÃO', '⚡'], ['CONTROLE', '🎮']], DISTS = [1000, 1500, 2000];
let S = { coins: 12500, owned: [1, 0, 0, 0], sel: [0, 0], up: [0, 0, 0], bet: [500, 500], col: [0, 1], st: { races: 0, w: [0, 0], best: null, perf: [0, 0] }, sound: true, dist: 1500 };
try { Object.assign(S, JSON.parse(localStorage.getItem('duel_save') || '{}')); } catch (e) {}
if (!Array.isArray(S.bet)) S.bet = [S.bet || 500, S.bet || 500]; if (!S.col) S.col = [0, 1];
const save = () => { try { localStorage.setItem('duel_save', JSON.stringify(S)); } catch (e) {} };
const fm = n => '$ ' + n.toLocaleString('pt-BR'), SCREENS = ['menu', 'mode', 'lobby', 'shop', 'stats', 'settings', 'results'];
let pot = 0, tab = 'car', lobbyOn = false; const L = { row: [0, 0], rd: [0, 0], cd: -1 }, PAL = ['#ff2fa8', '#2f7bff', '#6bff2f', '#ffd60a', '#ff7a1a', '#b84dff', '#e8eaf5'];
function drawCar(cv, col) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height; x.clearRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(w / 2, h * .86, w * .42, h * .07, 0, 0, 7); x.fill();
  x.strokeStyle = col; x.globalAlpha = .6; x.lineWidth = 2; x.beginPath(); x.ellipse(w / 2, h * .86, w * .46, h * .09, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
  const gr = x.createLinearGradient(0, h * .3, 0, h * .85); gr.addColorStop(0, col); gr.addColorStop(1, '#1a0a22'); x.fillStyle = gr;
  x.beginPath(); [[.06, .72], [.08, .55], [.3, .48], [.42, .3], [.66, .3], [.84, .5], [.95, .58], [.95, .74]].forEach(([a, b], k) => k ? x.lineTo(w * a, h * b) : x.moveTo(w * a, h * b)); x.fill();
  x.fillStyle = '#0b0f1d'; x.beginPath(); x.moveTo(w * .35, h * .49); x.lineTo(w * .45, h * .34); x.lineTo(w * .64, h * .34); x.lineTo(w * .77, h * .5); x.fill();
  x.fillStyle = col; x.fillRect(w * .03, h * .4, w * .14, h * .04); x.fillRect(w * .05, h * .44, w * .02, h * .1);
  [.27, .76].forEach(cx => { x.fillStyle = '#111'; x.beginPath(); x.arc(w * cx, h * .74, h * .14, 0, 7); x.fill(); x.strokeStyle = '#ccd'; x.lineWidth = 3; x.beginPath(); x.arc(w * cx, h * .74, h * .08, 0, 7); x.stroke(); });
  x.fillStyle = '#ff2020'; x.fillRect(w * .06, h * .58, w * .06, h * .03);
}
const UI = {
  hideAll() { SCREENS.forEach(s => show(s, false)); show('wallet', false); },
  go(id) { UI.hideAll(); if (id !== 'results') phase = 'menu'; lobbyOn = id === 'lobby'; if (lobbyOn) { L.rd = [0, 0]; L.cd = -1; L.row = [0, 0]; } show(id, true); $('coins').textContent = S.coins.toLocaleString('pt-BR'); show('wallet', true); (UI['r_' + id] || (() => {}))(); },
  afterRace(w) {
    const won = w < 0 ? pot : (MODE === 1 && w === 1) ? 0 : pot + 1000; S.coins += won; $('prize').textContent = won ? '🪙 + ' + fm(won) : 'Você perdeu a aposta (' + fm(pot / 2) + ')';
    const st = S.st; st.races++; if (w >= 0) st.w[w]++; players.forEach((p, i) => { st.perf[i] += p.perf; const t = total(p); if (t < Infinity && (st.best === null || t < st.best)) st.best = t; });
    save(); },
  r_menu() { players = CFG.map(mk); },
  r_lobby() { lobbyRender(); },
  r_shop() { $('tabCar').classList.toggle('on', tab === 'car'); $('tabUp').classList.toggle('on', tab === 'up'); const b = $('shopBody'); b.innerHTML = '';
    if (tab === 'car') CARS.forEach((c, k) => { const d = document.createElement('div'); d.className = 'card car' + (S.owned[k] ? ' sel' : ''); d.innerHTML = '<canvas width="150" height="72"></canvas><div>' + c.n + ' — ' + (S.owned[k] ? 'SEU' : fm(c.price)) + '</div>';
      d.onclick = () => { if (!S.owned[k]) buyCar(k); UI.r_shop(); }; b.appendChild(d); drawCar(d.firstChild, c.c); });
    else UPS.forEach(([n, ic], k) => { const lv = S.up[k], cost = 1000 * (lv + 1), d = document.createElement('div'); d.className = 'urow';
      d.innerHTML = `<span>${ic} ${n}</span><div class="bar"><i><b style="width:${lv * 20}%"></b></i></div><span>NV ${lv}/5</span>`;
      const bt = document.createElement('button'); bt.textContent = lv >= 5 ? 'MÁX' : 'COMPRAR ' + fm(cost); bt.onclick = () => { if (lv >= 5) return; if (S.coins < cost) return toast('Moedas insuficientes!'); S.coins -= cost; S.up[k]++; save(); UI.go('shop'); toast('Upgrade comprado!'); };
      d.appendChild(bt); b.appendChild(d); }); },
  r_stats() { const s = S.st, m = n => Math.floor(n / 60) + ':' + (n % 60).toFixed(2).padStart(5, '0');
    $('statBody').innerHTML = `<div class="card">Corridas: ${s.races}<br>Melhor tempo: ${s.best === null ? '-' : m(s.best)}</div><div class="card p1">Jogador 1<br>Vitórias: ${s.w[0]}<br>Perfeitos: ${s.perf[0]}</div><div class="card p2">Jogador 2<br>Vitórias: ${s.w[1]}<br>Perfeitos: ${s.perf[1]}</div>`; },
  r_settings() { $('setSound').textContent = '🔊 SOM: ' + (S.sound ? 'LIGADO' : 'DESLIGADO'); $('setDist').textContent = '🏁 DISTÂNCIA: ' + S.dist + ' m'; $('setReset').textContent = '🗑 APAGAR PROGRESSO'; }
};
function toast(t) { const e = $('toast'); e.textContent = t; setTimeout(() => e.textContent = '', 1800); }
function buyCar(k) { if (S.coins < CARS[k].price) { toast('Moedas insuficientes!'); return false; } S.coins -= CARS[k].price; S.owned[k] = 1; save(); $('coins').textContent = S.coins.toLocaleString('pt-BR'); return true; }
function applyCfg() { SOUND = S.sound; RACE = S.dist; CFG.forEach((c, i) => { const car = CARS[S.sel[i]]; c.color = PAL[S.col[i]]; c.name = i && MODE === 1 ? 'CPU' : 'JOGADOR ' + (i + 1); c.label = i ? (MODE === 1 ? 'AUTO' : 'ENTER') : 'ESPAÇO';
  c.mod = { spd: (.8 + .3 * car.s[0]) * (1 + .03 * S.up[0]), acc: (.8 + .4 * car.s[1]) * (1 + .06 * S.up[1]), ctl: (.8 + .4 * car.s[2]) * (1 + .08 * S.up[2]) }; }); }
btn('btnShop', () => { tab = 'car'; UI.go('shop'); }); btn('btnStats', () => UI.go('stats')); btn('btnSet', () => UI.go('settings'));
btn('tabCar', () => { tab = 'car'; UI.go('shop'); }); btn('tabUp', () => { tab = 'up'; UI.go('shop'); });
['shopBack', 'statBack', 'setBack'].forEach(id => btn(id, () => UI.go('menu')));
btn('setSound', () => { S.sound = !S.sound; SOUND = S.sound; save(); UI.r_settings(); });
btn('setDist', () => { S.dist = DISTS[(DISTS.indexOf(S.dist) + 1) % 3]; save(); UI.r_settings(); });
let sure = false; btn('setReset', () => { if (!sure) { sure = true; $('setReset').textContent = 'CLIQUE DE NOVO PARA CONFIRMAR'; return; } sure = false; try { localStorage.removeItem('duel_save'); } catch (e) {} location.reload(); });
btn('btnAgain', () => UI.go('lobby')); btn('btnMenu', showMenu);

const KM = { KeyA: [0, 'l'], KeyD: [0, 'r'], KeyW: [0, 'u'], KeyS: [0, 'd'], Space: [0, 'ok'], ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowUp: [1, 'u'], ArrowDown: [1, 'd'], Enter: [1, 'ok'], NumpadEnter: [1, 'ok'] };
const maxBet = i => Math.max(0, Math.floor((S.coins - (MODE === 2 ? S.bet[1 - i] : S.bet[i])) / 100) * 100);
function lobbyAct(i, a) {
  if (a === 'ok') {
    if (L.rd[i]) { L.rd[i] = 0; L.cd = -1; }
    else if (!S.owned[S.sel[i]]) { if (!buyCar(S.sel[i])) toast('Moedas insuficientes!'); }
    else if (S.bet[i] > maxBet(i) + (MODE === 2 ? 0 : 0) && S.bet[0] + (MODE === 2 ? S.bet[1] : S.bet[0]) > S.coins) toast('Aposta maior que suas moedas!');
    else { L.rd[i] = 1; if (L.rd.slice(0, MODE).every(Boolean)) L.cd = 1.5; }
  } else if (!L.rd[i]) {
    if (a === 'u' || a === 'd') L.row[i] = (L.row[i] + (a === 'd' ? 1 : 2)) % 3;
    else { const d = a === 'r' ? 1 : -1, r = L.row[i];
      if (r === 0) S.sel[i] = (S.sel[i] + d + 4) % 4; else if (r === 1) S.col[i] = (S.col[i] + d + PAL.length) % PAL.length;
      else S.bet[i] = Math.max(0, Math.min(maxBet(i), S.bet[i] + d * 100)); }
  }
  save(); lobbyRender();
}
addEventListener('keydown', e => { if (!lobbyOn) return; const m = KM[e.code]; if (!m) return; e.preventDefault(); const [i, a] = m;
  if (i >= MODE || e.repeat || (L.cd >= 0 && a !== 'ok')) return; lobbyAct(i, a); });
function lobbyTick(dt) { if (!lobbyOn || L.cd < 0) return; L.cd -= dt; toast('Todos prontos! Largando...'); if (L.cd <= 0) launch(); }
setInterval(() => lobbyTick(.1), 100);
function launch() { lobbyOn = false; L.cd = -1; applyCfg(); pot = MODE === 2 ? S.bet[0] + S.bet[1] : S.bet[0] * 2; S.coins -= pot; save(); startRace(); }
function lobbyRender() {
  const keys = [['A/D', 'W/S', 'ESPAÇO'], ['← →', '↑ ↓', 'ENTER']], bars = v => '■'.repeat(Math.round(v * 5)) + '□'.repeat(5 - Math.round(v * 5));
  $('lobbyBody').innerHTML = [0, 1].slice(0, MODE).map(i => { const car = CARS[S.sel[i]], own = S.owned[S.sel[i]], r = L.row[i], cur = k => r === k && !L.rd[i] ? ' cur' : '';
    return `<div class="lp p${i + 1}"><h2>${MODE === 1 ? 'JOGADOR 1 vs CPU' : 'JOGADOR ' + (i + 1)}</h2><canvas class="pv" data-i="${i}" width="380" height="180"></canvas>
    <div class="lrow${cur(0)}">◀ CARRO: ${car.n} ${own ? '' : '🔒 ' + fm(car.price)} ▶</div>
    <div class="lrow${cur(1)}">◀ COR: <span class="dot" style="background:${PAL[S.col[i]]}"></span> ▶</div>
    <div class="lrow${cur(2)}">◀ APOSTA: ${fm(S.bet[i])} ▶</div>
    <div class="stat">VEL ${bars(car.s[0])} · ACEL ${bars(car.s[1])} · CTRL ${bars(car.s[2])}</div>
    <div class="rdy${L.rd[i] ? ' ok' : ''}">${L.rd[i] ? '✔ PRONTO! (aperte de novo p/ cancelar)' : 'APERTE ' + keys[i][2] + (own ? ' PARA CONFIRMAR' : ' PARA COMPRAR')}</div>
    <small>${keys[i][0]} trocar valor · ${keys[i][1]} trocar linha</small></div>`; }).join('');
  document.querySelectorAll('.pv').forEach(c => drawCar(c, PAL[S.col[+c.dataset.i]])); $('coins').textContent = S.coins.toLocaleString('pt-BR');
}
btn('btnPlay', () => UI.go('mode')); btn('mode1', () => { MODE = 1; UI.go('lobby'); }); btn('mode2', () => { MODE = 2; UI.go('lobby'); });
btn('modeBack', () => UI.go('menu')); btn('lobbyBack', () => UI.go('mode'));
applyCfg(); UI.go('menu');
