
(function(){
"use strict";
if (window.__dmapLoaded) return;
window.__dmapLoaded = true;

/* ===== Configuração (ajustável) ===== */
const N = 512;            // resolução do mapa base (N x N amostras)
const MINI_PX = 200;      // tamanho do minimapa em px
const MINI_SPAN = 360;    // unidades do mundo visíveis no minimapa
const CONTOURS = 10;      // curvas de nível
const EXAGG = 4.0;        // exagero do sombreamento do relevo
const TICK_ROWS = 8;      // linhas amostradas por tick (evita travar o jogo)
const FONT = "Georgia, 'Times New Roman', serif";

let H = 1024, cell = 4;
let base = null, bctx = null, wl = 0, landMax = 1;
let peaks = [], started = false, ready = false;
const view = { cx: 0, cz: 0, scale: 1, init: false };
let isOpen = false, dpr = 1;
let mini, miniCtx, full, fullCtx, overlay, legendEl, fullW = 0, fullH = 0;
let drag = null;
let miniSig = null; // último estado desenhado no minimapa (null força repintura)

/* ===== Utilidades ===== */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (c1, c2, t) => [c1[0]+(c2[0]-c1[0])*t, c1[1]+(c2[1]-c1[1])*t, c1[2]+(c2[2]-c1[2])*t];

// Posição e direção no MUNDO (funciona a pé e montado: o rig fica preso ao assento do cavalo,
// então position/rotation locais deixam de corresponder ao mundo).
function getPlayer(){
  try {
    const r = window.__game && window.__game.getRig && window.__game.getRig();
    if (!r || !r.position) return null;
    let x = r.position.x, z = r.position.z;
    if (typeof r.getWorldPosition === "function") {
      const wp = r.getWorldPosition(r.position.clone());
      x = wp.x; z = wp.z;
    }
    // Direção da câmera: o jogo anda com W para (-sin yaw, -cos yaw), que é o sentido em que a câmera olha.
    let fx, fz;
    const orbit = window.__game && window.__game.getOrbit && window.__game.getOrbit();
    if (orbit && isFinite(orbit.yaw)) {
      fx = -Math.sin(orbit.yaw); fz = -Math.cos(orbit.yaw);
    } else {
      const ry = r.rotation ? r.rotation.y : 0;
      fx = Math.sin(ry); fz = Math.cos(ry);
    }
    return { x, z, fx, fz };
  } catch (e) { return null; }
}

// Ângulo da seta no plano do mapa (norte = -Z = para cima; y da tela cresce com z).
function headingAng(p){
  return Math.atan2(p.fz, p.fx);
}

function getCities(){
  const out = [];
  const a = window.__aurSite;
  if (a && isFinite(a.cx)) out.push({ x: a.cx, z: a.cz, name: "Aurelas", kind: "capital", r: 95 });
  const m = window.__midCityCenter;
  if (m && isFinite(m.x)) out.push({ x: m.x, z: m.z, name: "Cidade média", kind: "city", r: 85 });
  const p = window.__poorCityCenter;
  if (p && isFinite(p.x)) out.push({ x: p.x, z: p.z, name: "Vila pobre", kind: "village", r: 85 });
  return out;
}
let cities = [];

/* ===== Ícones desenhados ===== */
function drawCity(g, kind, x, y, s){
  g.save(); g.translate(x, y);
  g.lineWidth = Math.max(1, s * 0.08); g.strokeStyle = "#2f2014"; g.fillStyle = "#f3e4bd";
  if (kind === "capital") {
    g.beginPath(); g.rect(-s*.6, -s*.15, s*1.2, s*.75); g.fill(); g.stroke();
    [-.6, 0, .6].forEach(dx => {
      g.beginPath(); g.rect(dx*s - s*.14, -s*.55, s*.28, s*.45); g.fill(); g.stroke();
    });
    g.beginPath(); g.moveTo(0, -s*.55); g.lineTo(0, -s*.98); g.stroke();
    g.fillStyle = "#a3322a";
    g.beginPath(); g.moveTo(0, -s*.98); g.lineTo(s*.38, -s*.85); g.lineTo(0, -s*.72); g.closePath(); g.fill();
  } else {
    const houses = kind === "city"
      ? [[-.42, .05, .36, .42], [.02, -.08, .42, .55], [.46, .08, .34, .38]]
      : [[-.2, .1, .4, .36], [.28, .18, .34, .3]];
    houses.forEach(([dx, dy, w, h]) => {
      const x0 = dx*s - w*s/2, y0 = dy*s;
      g.beginPath(); g.rect(x0, y0 - h*s*.1, w*s, h*s); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x0 - s*.03, y0 - h*s*.1); g.lineTo(x0 + w*s/2, y0 - h*s*.1 - w*s*.6); g.lineTo(x0 + w*s + s*.03, y0 - h*s*.1); g.closePath(); g.fill(); g.stroke();
    });
  }
  g.restore();
}

// Bola vermelha acima da capital (identifica Aurelas como capital no mapa)
function drawCapitalMarker(g, x, y, r){
  g.save();
  g.beginPath(); g.arc(x + r*0.15, y + r*0.2, r*1.05, 0, Math.PI*2);
  g.fillStyle = "rgba(0,0,0,.28)"; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, Math.PI*2);
  g.fillStyle = "#c8202a"; g.fill();
  g.beginPath(); g.arc(x - r*0.3, y - r*0.3, r*0.35, 0, Math.PI*2);
  g.fillStyle = "rgba(255,200,190,.55)"; g.fill();
  g.lineWidth = Math.max(1, r*0.22); g.strokeStyle = "#fff5e0"; g.stroke();
  g.restore();
}

function drawPeak(g, x, y, s){
  g.beginPath(); g.moveTo(x - s, y + s*.6); g.lineTo(x, y - s*.75); g.lineTo(x + s, y + s*.6); g.closePath();
  g.fillStyle = "#e9dcb8"; g.fill(); g.strokeStyle = "#4a3520"; g.lineWidth = 1; g.stroke();
  g.beginPath(); g.moveTo(x, y - s*.75); g.lineTo(x + s, y + s*.6); g.lineTo(x + s*.15, y + s*.6); g.closePath();
  g.fillStyle = "#6d5234"; g.fill();
}

function drawPlayer(g, x, y, ang, s, pulse){
  if (pulse !== undefined) {
    g.beginPath(); g.arc(x, y, s*(1.6 + pulse*0.8), 0, Math.PI*2);
    g.strokeStyle = `rgba(194,65,45,${0.5 - pulse*0.4})`; g.lineWidth = 2; g.stroke();
  }
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s*.7, s*.6); g.lineTo(-s*.35, 0); g.lineTo(-s*.7, -s*.6); g.closePath();
  g.fillStyle = "#c2412d"; g.strokeStyle = "#fff8e6"; g.lineWidth = 2; g.fill(); g.stroke();
  g.restore();
}

function drawCompass(g, x, y, r){
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI*2); g.fillStyle = "rgba(244,232,202,.92)"; g.fill();
  g.strokeStyle = "#8a6a3c"; g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.moveTo(0, -r*.8); g.lineTo(r*.22, 0); g.lineTo(0, r*.15); g.lineTo(-r*.22, 0); g.closePath();
  g.fillStyle = "#8c2f22"; g.fill();
  g.beginPath(); g.moveTo(0, r*.8); g.lineTo(r*.22, 0); g.lineTo(0, r*.15); g.lineTo(-r*.22, 0); g.closePath();
  g.fillStyle = "#6d5234"; g.fill();
  g.font = `700 ${Math.round(r*.45)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#3b2a18"; g.fillText("N", 0, -r*1.25);
  g.restore();
}

/* ===== Bake do mapa base (estático, feito uma vez) ===== */
const RAMP = [
  [0.00, [233, 211, 160]], [0.18, [218, 186, 126]], [0.40, [190, 168, 106]],
  [0.62, [160, 126, 86]],  [0.82, [128, 98, 70]],   [1.00, [104, 84, 62]]
];
function ramp(t){
  for (let k = 1; k < RAMP.length; k++) {
    if (t <= RAMP[k][0]) {
      const a = RAMP[k-1], b = RAMP[k];
      return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
    }
  }
  return RAMP[RAMP.length-1][1].slice();
}

function finishBake(hs, rm){
  const gs = window.__game;
  wl = (gs && typeof gs.surfY === "function") ? gs.surfY() : 0;
  if (!isFinite(wl)) wl = 0;

  let hMax = -Infinity;
  for (let k = 0; k < hs.length; k++) if (hs[k] > hMax) hMax = hs[k];
  landMax = Math.max(1, hMax - wl);

  base = document.createElement("canvas");
  base.width = N; base.height = N;
  bctx = base.getContext("2d");
  const img = bctx.createImageData(N, N);
  const d = img.data;
  const step = landMax / CONTOURS;
  const lvl = h => Math.floor((h - wl) / step);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j*N + i, h = hs[k];
      let c;
      if (h < wl) {
        const depth = wl - h;
        const shore = (i>0 && hs[k-1]>=wl) || (i<N-1 && hs[k+1]>=wl) || (j>0 && hs[k-N]>=wl) || (j<N-1 && hs[k+N]>=wl);
        if (shore) c = [186, 214, 200];
        else c = mix([120, 170, 168], [38, 88, 110], Math.min(1, depth / Math.max(8, landMax*0.2)));
      } else {
        c = ramp(Math.min(1, (h - wl) / landMax));
        // sombreamento (luz de noroeste)
        const il = Math.max(0, i-1), ir = Math.min(N-1, i+1);
        const jt = Math.max(0, j-1), jb = Math.min(N-1, j+1);
        const dzdx = (hs[j*N+ir] - hs[j*N+il]) / ((ir-il) * cell) * EXAGG;
        const dzdz = (hs[jb*N+i] - hs[jt*N+i]) / ((jb-jt) * cell) * EXAGG;
        const nl = Math.hypot(dzdx, 1, dzdz);
        const dotN = (0.52*dzdx + 0.677 + 0.52*dzdz) / nl;
        const f = clamp(1 + (dotN - 0.677) * 1.2, 0.6, 1.15);
        c = [c[0]*f, c[1]*f, c[2]*f];
        // curvas de nível
        const nr = i < N-1 ? hs[k+1] : h, nd = j < N-1 ? hs[k+N] : h;
        if ((nr >= wl && lvl(nr) !== lvl(h)) || (nd >= wl && lvl(nd) !== lvl(h))) {
          c = mix(c, [70, 48, 26], 0.35);
        }
        // estradas
        const m = rm[k];
        if (m > 0.3) c = mix(c, [150, 108, 62], Math.min(1, (m - 0.3) / 0.35) * 0.9);
      }
      // textura de papel
      const grain = (((Math.sin(i*12.9898 + j*78.233) * 43758.5453) % 1 + 1) % 1 - 0.5) * 8;
      d[4*k]   = clamp(c[0] + grain, 0, 255);
      d[4*k+1] = clamp(c[1] + grain, 0, 255);
      d[4*k+2] = clamp(c[2] + grain, 0, 255);
      d[4*k+3] = 255;
    }
  }
  bctx.putImageData(img, 0, 0);

  // picos individuais (máximo local por bloco)
  const B = 12, nb = Math.ceil(N / B), best = new Float32Array(nb*nb), bx = new Int32Array(nb*nb), bz = new Int32Array(nb*nb);
  for (let by = 0; by < nb; by++) for (let bxi = 0; bxi < nb; bxi++) {
    let bv = -Infinity, ix = 0, iz = 0;
    for (let j = by*B; j < Math.min(N, by*B+B); j++) for (let i = bxi*B; i < Math.min(N, bxi*B+B); i++) {
      const h = hs[j*N+i]; if (h > bv) { bv = h; ix = i; iz = j; }
    }
    best[by*nb+bxi] = bv; bx[by*nb+bxi] = ix; bz[by*nb+bxi] = iz;
  }
  peaks = [];
  for (let by = 0; by < nb; by++) for (let bxi = 0; bxi < nb; bxi++) {
    const v = best[by*nb+bxi];
    if (v - wl < 0.4 * landMax || v < wl) continue;
    let isMax = true;
    for (let dy = -1; dy <= 1 && isMax; dy++) for (let dx = -1; dx <= 1; dx++) {
      const ny = by+dy, nx = bxi+dx;
      if (ny<0||nx<0||ny>=nb||nx>=nb||(dx===0&&dy===0)) continue;
      if (best[ny*nb+nx] > v) { isMax = false; break; }
    }
    if (isMax) peaks.push({ x: -H + (bx[by*nb+bxi]+0.5)*cell, z: -H + (bz[by*nb+bxi]+0.5)*cell, h: v });
  }
  peaks.sort((a, b) => b.h - a.h);
  peaks = peaks.slice(0, 220);

  cities = getCities();
  ready = true;
}

function startBake(){
  const W = window.__world;
  H = (W.land && W.land.half) || 1024;
  cell = 2*H / N;
  const hs = new Float32Array(N*N), rm = new Float32Array(N*N);
  let row = 0;
  function tick(){
    try {
      const end = Math.min(N, row + TICK_ROWS);
      for (let j = row; j < end; j++) {
        const z = -H + (j+0.5)*cell;
        for (let i = 0; i < N; i++) {
          const x = -H + (i+0.5)*cell;
          let h = W.surfaceAt(x, z);
          hs[j*N+i] = Number.isFinite(h) ? h : 0;
          const m = window.__roadNet.roadMaskAt(x, z);
          rm[j*N+i] = Number.isFinite(m) ? m : 0;
        }
      }
      row = end;
      if (row < N) setTimeout(tick, 0);
      else finishBake(hs, rm);
    } catch (e) {
      console.error("[mapa] falha ao gerar mapa:", e);
    }
  }
  tick();
}

/* ===== DOM ===== */
function buildDOM(){
  const css = `
  #dmap-mini{position:fixed;top:14px;right:14px;width:${MINI_PX}px;height:${MINI_PX}px;z-index:40;pointer-events:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
  #dmap-mini canvas{width:100%;height:100%;display:block}
  #dmap-overlay{position:fixed;inset:0;z-index:9000;display:none;background:#1d170f;user-select:none;-webkit-user-select:none}
  #dmap-overlay canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}
  #dmap-overlay.drag canvas{cursor:grabbing}
  #dmap-bar{position:absolute;top:14px;left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center;font:600 13px ${FONT};color:#3b2a18;background:rgba(244,232,202,.95);border:1px solid #8a6a3c;border-radius:999px;padding:6px 10px;box-shadow:0 4px 14px rgba(0,0,0,.4)}
  .dmap-btn{font:600 13px ${FONT};background:#e3cf9c;color:#3b2a18;border:1px solid #8a6a3c;border-radius:8px;padding:5px 12px;cursor:pointer}
  .dmap-btn:hover{background:#efdcaa}
  #dmap-legend{position:absolute;left:16px;bottom:16px;width:220px;background:rgba(244,232,202,.95);border:1px solid #8a6a3c;border-radius:10px;padding:12px 14px;font:13px ${FONT};color:#3b2a18;box-shadow:0 4px 14px rgba(0,0,0,.4)}
  #dmap-legend h4{margin:0 0 8px;font:700 15px ${FONT}}
  #dmap-legend .row{display:flex;align-items:center;gap:8px;margin:5px 0}
  #dmap-legend svg{width:22px;height:22px;flex:none}
  #dmap-legend .sw{width:22px;height:12px;flex:none;border-radius:3px}
  #dmap-hint{position:absolute;right:16px;bottom:16px;font:12px ${FONT};color:#f4e8ca;background:rgba(0,0,0,.5);padding:6px 10px;border-radius:8px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  mini = document.createElement("canvas");
  const mw = document.createElement("div"); mw.id = "dmap-mini"; mw.appendChild(mini);
  document.body.appendChild(mw);
  miniCtx = mini.getContext("2d");

  overlay = document.createElement("div"); overlay.id = "dmap-overlay";
  full = document.createElement("canvas"); overlay.appendChild(full);
  fullCtx = full.getContext("2d");

  const bar = document.createElement("div"); bar.id = "dmap-bar";
  bar.innerHTML = `<button class="dmap-btn" data-a="center">Centralizar no jogador</button><button class="dmap-btn" data-a="world">Mundo inteiro</button><button class="dmap-btn" data-a="close">Fechar (M / ESC)</button>`;
  overlay.appendChild(bar);

  legendEl = document.createElement("div"); legendEl.id = "dmap-legend";
  legendEl.innerHTML = `<h4>Legenda</h4>
    <div class="row"><svg viewBox="-12 -12 24 24"><circle cx="0" cy="-10" r="3.5" fill="#c8202a" stroke="#fff5e0" stroke-width="1.2"/></svg>Capital (bola vermelha)</div>
    <div class="row"><svg viewBox="-12 -12 24 24">${svgCapital()}</svg>Capital: Aurelas</div>
    <div class="row"><svg viewBox="-12 -12 24 24">${svgCity()}</svg>Cidade</div>
    <div class="row"><svg viewBox="-12 -12 24 24">${svgVillage()}</svg>Vila</div>
    <div class="row"><svg viewBox="-12 -12 24 24"><path d="M-9 7 L0 -8 L9 7 Z" fill="#e9dcb8" stroke="#4a3520"/></svg>Pico / elevação</div>
    <div class="row"><span class="sw" style="background:#26586e"></span>Lago, rio ou mar</div>
    <div class="row"><span class="sw" style="background:#9a6c3e;height:4px"></span>Estrada e trilha</div>
    <div class="row"><span class="sw" style="border:1.5px dashed #5a2814;background:none"></span>Área urbana</div>
    <div class="row"><svg viewBox="-12 -12 24 24"><path d="M10 0 L-6 7 L-3 0 L-6 -7 Z" fill="#c2412d" stroke="#fff8e6"/></svg>Você (direção)</div>`;
  overlay.appendChild(legendEl);

  const hint = document.createElement("div"); hint.id = "dmap-hint";
  hint.textContent = "Arraste para mover · Roda do mouse para zoom";
  overlay.appendChild(hint);
  document.body.appendChild(overlay);

  bar.addEventListener("click", e => {
    const a = e.target.dataset && e.target.dataset.a;
    if (a === "close") closeMap();
    if (a === "center") { const p = getPlayer(); if (p) { view.cx = p.x; view.cz = p.z; } }
    if (a === "world") { view.cx = 0; view.cz = 0; view.scale = fitScale(); }
  });

  full.addEventListener("wheel", e => {
    e.preventDefault();
    const before = screenToWorld(e.clientX, e.clientY);
    view.scale = clamp(view.scale * (e.deltaY < 0 ? 1.15 : 1/1.15), minScale(), 3);
    const after = screenToWorld(e.clientX, e.clientY);
    view.cx += before.x - after.x; view.cz += before.z - after.z;
  }, { passive: false });

  full.addEventListener("pointerdown", e => {
    drag = { x: e.clientX, y: e.clientY };
    overlay.classList.add("drag");
    full.setPointerCapture && full.setPointerCapture(e.pointerId);
  });
  full.addEventListener("pointermove", e => {
    if (!drag) return;
    view.cx -= (e.clientX - drag.x) / view.scale;
    view.cz -= (e.clientY - drag.y) / view.scale;
    drag = { x: e.clientX, y: e.clientY };
  });
  const endDrag = () => { drag = null; overlay.classList.remove("drag"); };
  full.addEventListener("pointerup", endDrag);
  full.addEventListener("pointercancel", endDrag);

  window.addEventListener("resize", resizeCanvases);
  resizeCanvases();
}

function svgCapital(){ return `<path d="M-8 -2 H8 V8 H-8 Z" fill="#f3e4bd" stroke="#2f2014"/><path d="M-8 -2 V-7 H-4 V-2 M-1 -2 V-7 H3 V-2 M5 -2 V-7 H8 V-2" fill="#f3e4bd" stroke="#2f2014"/><path d="M0 -7 V-11 L4 -9.5 L0 -8" fill="#a3322a"/>`; }
function svgCity(){ return `<path d="M-9 4 H-2 V-2 H-9 Z M-1 6 V-5 H5 V6 Z" fill="#f3e4bd" stroke="#2f2014"/><path d="M-10 -2 L-5.5 -6 L-1 -2 M0 -5 L2 -8 L6 -5" fill="none" stroke="#2f2014"/>`; }
function svgVillage(){ return `<path d="M-9 6 V0 H-3 V6 Z M1 6 V-2 H7 V6 Z" fill="#f3e4bd" stroke="#2f2014"/><path d="M-10 0 L-6 -4 L-2 0 M0 -2 L4 -6 L8 -2" fill="none" stroke="#2f2014"/>`; }

function resizeCanvases(){
  dpr = window.devicePixelRatio || 1;
  fullW = window.innerWidth; fullH = window.innerHeight;
  full.width = Math.round(fullW*dpr); full.height = Math.round(fullH*dpr);
  mini.width = Math.round(MINI_PX*dpr); mini.height = Math.round(MINI_PX*dpr);
  miniSig = null;
}

/* ===== Vista do mapa completo ===== */
function fitScale(){ return Math.min(fullW, fullH) * 0.88 / (2*H); }
function minScale(){ return Math.min(fullW, fullH) * 0.4 / (2*H); }
function screenToWorld(sx, sy){
  return { x: view.cx + (sx - fullW/2) / view.scale, z: view.cz + (sy - fullH/2) / view.scale };
}

function drawFull(){
  const g = fullCtx, s = view.scale;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#1d170f"; g.fillRect(0, 0, fullW, fullH);
  const ox = fullW/2 - view.cx*s, oz = fullH/2 - view.cz*s;
  const toX = x => ox + x*s, toY = z => oz + z*s;

  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(base, toX(-H), toY(-H), 2*H*s, 2*H*s);
  g.strokeStyle = "#5a4426"; g.lineWidth = 2; g.strokeRect(toX(-H), toY(-H), 2*H*s, 2*H*s);

  const ps = clamp(s*12, 3, 10);
  for (const p of peaks) drawPeak(g, toX(p.x), toY(p.z), ps);

  g.setLineDash([6, 5]);
  for (const c of cities) {
    g.beginPath(); g.arc(toX(c.x), toY(c.z), c.r*s, 0, Math.PI*2);
    g.strokeStyle = "rgba(90,40,20,.6)"; g.lineWidth = 1.5; g.stroke();
  }
  g.setLineDash([]);

  const cs = clamp(s*40, 10, 26);
  g.font = `600 ${clamp(Math.round(s*60), 11, 16)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "top";
  for (const c of cities) {
    const x = toX(c.x), y = toY(c.z);
    drawCity(g, c.kind, x, y, cs);
    if (c.kind === "capital") drawCapitalMarker(g, x, y - cs*1.55, clamp(cs*0.32, 4, 8));
    g.lineWidth = 3; g.strokeStyle = "rgba(244,232,202,.9)"; g.strokeText(c.name, x, y + cs*0.9);
    g.fillStyle = "#2f2014"; g.fillText(c.name, x, y + cs*0.9);
  }

  const p = getPlayer();
  if (p) {
    const pulse = (performance.now() % 1200) / 1200;
    drawPlayer(g, toX(p.x), toY(p.z), headingAng(p), 12, pulse);
  }
  drawCompass(g, fullW - 46, 56, 26);
}

/* ===== Minimapa (cache do base + só o marcador dinâmico) ===== */
function drawMini(){
  const g = miniCtx, S = MINI_PX, r = S/2;
  // O canvas mantém a última imagem: se nada visível mudou, repintar daria exatamente o mesmo resultado.
  const pp = ready ? getPlayer() : null;
  const sig = (!ready ? "loading" : (pp ? [pp.x, pp.z, headingAng(pp), pp.fx, pp.fz].join("|") : "none"))
    + "#" + cities.map(c => c.x + "," + c.z + "," + c.kind).join(";");
  if (sig === miniSig) return;
  miniSig = sig;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, S, S);
  if (!ready) {
    g.fillStyle = "rgba(20,16,10,.85)"; g.beginPath(); g.arc(r, r, r-2, 0, Math.PI*2); g.fill();
    g.fillStyle = "#f4e8ca"; g.font = `12px ${FONT}`; g.textAlign = "center"; g.fillText("Carregando mapa…", r, r);
    return;
  }
  const p = getPlayer(); if (!p) return;
  const k = S / MINI_SPAN;
  const x0 = p.x - MINI_SPAN/2, z0 = p.z - MINI_SPAN/2;

  g.save();
  g.beginPath(); g.arc(r, r, r-2, 0, Math.PI*2); g.clip();
  g.fillStyle = "#26586e"; g.fillRect(0, 0, S, S);
  const bx = (x0 + H) / (2*H) * N, by = (z0 + H) / (2*H) * N, bw = MINI_SPAN / (2*H) * N;
  g.imageSmoothingEnabled = true;
  g.drawImage(base, bx, by, bw, bw, 0, 0, S, S);

  const ps = 2.5;
  for (const pk of peaks) {
    const sx = (pk.x - x0)*k, sy = (pk.z - z0)*k;
    if (sx < -10 || sy < -10 || sx > S+10 || sy > S+10) continue;
    drawPeak(g, sx, sy, ps * 1.4);
  }
  for (const c of cities) {
    const sx = (c.x - x0)*k, sy = (c.z - z0)*k;
    if (sx < -20 || sy < -20 || sx > S+20 || sy > S+20) continue;
    drawCity(g, c.kind, sx, sy, 14);
    if (c.kind === "capital") drawCapitalMarker(g, sx, sy - 19, 4.5);
  }
  g.restore();

  // anel e orientação
  g.beginPath(); g.arc(r, r, r-2, 0, Math.PI*2);
  g.strokeStyle = "#c9a66b"; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(r, r, r-5, 0, Math.PI*2);
  g.strokeStyle = "rgba(60,40,20,.7)"; g.lineWidth = 1; g.stroke();
  g.fillStyle = "#3b2a18"; g.font = `700 12px ${FONT}`; g.textAlign = "center"; g.textBaseline = "top";
  g.fillStyle = "#f4e8ca"; g.strokeStyle = "#3b2a18"; g.lineWidth = 3;
  g.strokeText("N", r, 6); g.fillText("N", r, 6);

  drawPlayer(g, r, r, headingAng(p), 9);
}

/* ===== Loop e controles ===== */
let wasLocked = false;
function releasePointer(){
  try {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  } catch (e) {}
}
function lockPointer(){
  try {
    const c = document.getElementById("c");
    const r = c && c.requestPointerLock && c.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (e) {}
}
function openMap(){
  if (!ready || isOpen) return;
  isOpen = true;
  window.__dmapOpen = true;
  wasLocked = !!document.pointerLockElement;
  overlay.style.display = "block";
  releasePointer();
  // o jogo pode pedir o travamento de forma assíncrona logo após a tecla M; desfaz isso também
  setTimeout(() => { if (isOpen) releasePointer(); }, 60);
  const p = getPlayer();
  if (!view.init) { view.scale = fitScale(); view.init = true; }
  if (p) { view.cx = p.x; view.cz = p.z; }
}
function closeMap(){
  if (!isOpen) return;
  isOpen = false;
  window.__dmapOpen = false;
  overlay.style.display = "none";
  drag = null; overlay.classList.remove("drag");
  if (wasLocked) lockPointer();
}
function toggleMap(){ isOpen ? closeMap() : openMap(); }

window.addEventListener("keydown", e => {
  if (e.repeat) return;
  const t = e.target;
  if (t && t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if (e.code === "KeyM") { toggleMap(); }
  else if (e.code === "Escape" && isOpen) { closeMap(); }
}, true);

function loop(){
  if (ready) {
    cities = getCities();
    drawMini();
    if (isOpen) drawFull();
  }
  requestAnimationFrame(loop);
}

/* ===== Inicialização: espera o mundo estar pronto ===== */
function whenReady(){
  const W = window.__world, rn = window.__roadNet, gm = window.__game;
  const ok = W && typeof W.surfaceAt === "function" && W.ready !== false
    && rn && typeof rn.roadMaskAt === "function"
    && gm && typeof gm.getRig === "function" && window.__aurSiteReady
    && getPlayer();
  if (!ok) { setTimeout(whenReady, 300); return; }
  if (started) return;
  started = true;
  buildDOM();
  requestAnimationFrame(loop);
  startBake();
}
window.__dmap = { get ready(){ return ready; }, open: openMap, close: closeMap, peaks: () => peaks, cities: () => cities };
whenReady();
})();

