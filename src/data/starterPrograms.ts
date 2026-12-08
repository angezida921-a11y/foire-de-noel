import type { ProgramItem, ProgramRuntime } from '../types/program';

export const STARTER_PROGRAMS: ProgramItem[] = [
  {
    id: 'starter-convertisseur-unites',
    title: 'Convertisseur Universel d’Unités',
    description:
      'Convertit instantanément longueurs, masses, températures et volumes informatiques avec mise à jour en direct.',
    category: 'Utilitaire',
    runtime: 'web',
    authorId: 'codexlibre-atelier',
    authorName: 'Camille Laurent',
    isPublic: true,
    likesCount: 38,
    runsCount: 412,
    createdAtMs: Date.UTC(2026, 10, 18),
    updatedAtMs: Date.UTC(2026, 10, 18),
    isStarter: true,
    defaultInput: '',
    code: `<style>
  .app { max-width: 520px; margin: 0 auto; font-family: system-ui, sans-serif; color: #0f172a; }
  .tabs { display: flex; gap: 6px; margin-bottom: 16px; background: #f1f5f9; padding: 4px; border-radius: 8px; }
  .tab { flex: 1; border: 0; padding: 8px 10px; border-radius: 6px; background: transparent; cursor: pointer; font-weight: 600; font-size: 13px; color: #475569; }
  .tab.active { background: #ffffff; color: #0f172a; box-shadow: 0 1px 2px rgba(0,0,0,0.08); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  label { display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 6px; }
  input, select { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 15px; background: #fff; }
  .result { margin-top: 18px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; }
  .result-val { font-size: 26px; font-weight: 700; color: #2563eb; font-variant-numeric: tabular-nums; }
</style>
<div class="app">
  <div class="tabs" id="tabs">
    <button class="tab active" data-cat="length">Longueur</button>
    <button class="tab" data-cat="mass">Masse</button>
    <button class="tab" data-cat="temp">Température</button>
    <button class="tab" data-cat="data">Données</button>
  </div>
  <div style="margin-bottom: 12px;">
    <label for="val">Valeur d’entrée</label>
    <input id="val" type="number" step="any" value="100" />
  </div>
  <div class="grid">
    <div>
      <label for="from">De</label>
      <select id="from"></select>
    </div>
    <div>
      <label for="to">Vers</label>
      <select id="to"></select>
    </div>
  </div>
  <div class="result">
    <div style="font-size: 12px; color: #64748b; margin-bottom: 4px;">Résultat converti</div>
    <div class="result-val" id="out">—</div>
  </div>
</div>
<script>
  const UNITS = {
    length: { m: ['Mètre (m)', 1], km: ['Kilomètre (km)', 1000], cm: ['Centimètre (cm)', 0.01], mi: ['Mile (mi)', 1609.344], ft: ['Pied (ft)', 0.3048] },
    mass: { kg: ['Kilogramme (kg)', 1], g: ['Gramme (g)', 0.001], lb: ['Livre (lb)', 0.453592], oz: ['Once (oz)', 0.0283495] },
    temp: { c: ['Celsius (°C)'], f: ['Fahrenheit (°F)'], k: ['Kelvin (K)'] },
    data: { mo: ['Mégaoctet (Mo)', 1], go: ['Gigaoctet (Go)', 1024], to: ['Téraoctet (To)', 1048576], ko: ['Kilooctet (Ko)', 1/1024] }
  };
  let cat = 'length';
  const valEl = document.getElementById('val');
  const fromEl = document.getElementById('from');
  const toEl = document.getElementById('to');
  const outEl = document.getElementById('out');

  function populate() {
    const entries = Object.entries(UNITS[cat]);
    fromEl.innerHTML = entries.map(([k, v]) => '<option value="' + k + '">' + v[0] + '</option>').join('');
    toEl.innerHTML = entries.map(([k, v]) => '<option value="' + k + '">' + v[0] + '</option>').join('');
    if (entries.length > 1) toEl.selectedIndex = 1;
    convert();
  }

  function convert() {
    const num = parseFloat(valEl.value);
    if (Number.isNaN(num)) { outEl.textContent = 'Valeur invalide'; return; }
    const f = fromEl.value, t = toEl.value;
    let res = num;
    if (cat === 'temp') {
      let c = f === 'c' ? num : f === 'f' ? (num - 32) * 5/9 : num - 273.15;
      res = t === 'c' ? c : t === 'f' ? c * 9/5 + 32 : c + 273.15;
    } else {
      res = num * UNITS[cat][f][1] / UNITS[cat][t][1];
    }
    outEl.textContent = Number(res.toFixed(6)).toLocaleString('fr-FR') + ' ' + t.toUpperCase();
  }

  document.getElementById('tabs').addEventListener('click', (e) => {
    if (!e.target.dataset.cat) return;
    cat = e.target.dataset.cat;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
    populate();
  });
  [valEl, fromEl, toEl].forEach(el => el.addEventListener('input', convert));
  populate();
</script>`,
  },
  {
    id: 'starter-serpent-canvas',
    title: 'Jeu du Serpent (Canvas)',
    description:
      'Classique jeu d’arcade jouable immédiatement aux touches fléchées ou avec les boutons tactiles intégrés.',
    category: 'Jeu',
    runtime: 'web',
    authorId: 'codexlibre-atelier',
    authorName: 'Lucas Moreau',
    isPublic: true,
    likesCount: 64,
    runsCount: 730,
    createdAtMs: Date.UTC(2026, 10, 20),
    updatedAtMs: Date.UTC(2026, 10, 20),
    isStarter: true,
    defaultInput: '',
    code: `<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; font-family: system-ui, sans-serif; }
  .bar { width: 320px; display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 600; }
  canvas { border: 1px solid #cbd5e1; border-radius: 8px; background: #0f172a; display: block; }
  .controls { display: grid; grid-template-columns: repeat(3, 48px); gap: 6px; }
  button { padding: 8px 12px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font-weight: 600; }
  button:hover { background: #f1f5f9; }
</style>
<div class="wrap">
  <div class="bar">
    <span>Score : <strong id="score">0</strong></span>
    <button id="restart">Rejouer</button>
  </div>
  <canvas id="game" width="320" height="320"></canvas>
  <div class="controls">
    <div></div><button data-dir="up">▲</button><div></div>
    <button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button>
  </div>
</div>
<script>
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const CELL = 16, GRID = 20;
  let snake, dir, nextDir, food, score, dead, timer;

  function spawnFood() {
    food = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  }

  function init() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    dead = false;
    scoreEl.textContent = '0';
    spawnFood();
    clearInterval(timer);
    timer = setInterval(tick, 130);
    draw();
  }

  function setDirection(name) {
    if (name === 'up' && dir.y !== 1) nextDir = { x: 0, y: -1 };
    if (name === 'down' && dir.y !== -1) nextDir = { x: 0, y: 1 };
    if (name === 'left' && dir.x !== 1) nextDir = { x: -1, y: 0 };
    if (name === 'right' && dir.x !== -1) nextDir = { x: 1, y: 0 };
  }

  function tick() {
    if (dead) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID || snake.some(s => s.x === head.x && s.y === head.y)) {
      dead = true;
      draw();
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = String(score);
      spawnFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
    snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#60a5fa' : '#2563eb';
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
    });
    if (dead) {
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Partie terminée — Score : ' + score, canvas.width / 2, canvas.height / 2);
    }
  }

  window.addEventListener('keydown', (e) => {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (map[e.key]) { e.preventDefault(); setDirection(map[e.key]); }
  });
  document.querySelectorAll('[data-dir]').forEach(btn => btn.addEventListener('click', () => setDirection(btn.dataset.dir)));
  document.getElementById('restart').addEventListener('click', init);
  init();
</script>`,
  },
  {
    id: 'starter-traceur-courbes',
    title: 'Traceur de Fonctions Mathématiques',
    description:
      'Trace en temps réel n’importe quelle fonction f(x) sur un repère gradué avec zoom réglable.',
    category: 'Visualisation',
    runtime: 'web',
    authorId: 'codexlibre-atelier',
    authorName: 'Inès Benali',
    isPublic: true,
    likesCount: 29,
    runsCount: 284,
    createdAtMs: Date.UTC(2026, 10, 22),
    updatedAtMs: Date.UTC(2026, 10, 22),
    isStarter: true,
    defaultInput: '',
    code: `<style>
  .box { max-width: 560px; margin: 0 auto; font-family: system-ui, sans-serif; }
  .row { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; }
  input[type="text"] { flex: 1; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-family: monospace; font-size: 14px; }
  canvas { width: 100%; height: 280px; border: 1px solid #cbd5e1; border-radius: 8px; background: #ffffff; }
  .presets { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
  .presets button { padding: 4px 10px; font-size: 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; cursor: pointer; }
</style>
<div class="box">
  <div class="row">
    <strong style="font-family: monospace;">f(x) =</strong>
    <input id="expr" type="text" value="Math.sin(x) * 2 + Math.cos(x * 2)" />
    <label style="font-size:12px;">Zoom <input id="zoom" type="range" min="15" max="70" value="32" /></label>
  </div>
  <div class="presets">
    <button data-fn="Math.sin(x) * 2 + Math.cos(x * 2)">Onde composée</button>
    <button data-fn="0.2 * x * x - 2">Parabole</button>
    <button data-fn="Math.tan(x)">Tangente</button>
    <button data-fn="Math.exp(-0.1 * x * x) * 4">Gaussienne</button>
  </div>
  <canvas id="plot" width="560" height="280"></canvas>
</div>
<script>
  const canvas = document.getElementById('plot');
  const ctx = canvas.getContext('2d');
  const exprEl = document.getElementById('expr');
  const zoomEl = document.getElementById('zoom');

  function render() {
    const w = canvas.width, h = canvas.height;
    const scale = Number(zoomEl.value);
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let x = (w/2) % scale; x < w; x += scale) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = (h/2) % scale; y < h; y += scale) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(0, h/2); ctx.lineTo(w, h/2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w/2, 0); ctx.lineTo(w/2, h); ctx.stroke();

    let fn;
    try { fn = new Function('x', 'return ' + exprEl.value); } catch { return; }

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px < w; px++) {
      const x = (px - w/2) / scale;
      let y;
      try { y = fn(x); } catch { started = false; continue; }
      if (typeof y !== 'number' || !Number.isFinite(y) || Math.abs(y) > 50) { started = false; continue; }
      const py = h/2 - y * scale;
      if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
    }
    ctx.stroke();
  }

  exprEl.addEventListener('input', render);
  zoomEl.addEventListener('input', render);
  document.querySelectorAll('[data-fn]').forEach(b => b.addEventListener('click', () => { exprEl.value = b.dataset.fn; render(); }));
  render();
</script>`,
  },
  {
    id: 'starter-crible-premiers',
    title: 'Crible d’Ératosthène & Facteurs Premiers',
    description:
      'Calcule tous les nombres premiers jusqu’à N et affiche la décomposition en facteurs premiers du nombre saisi.',
    category: 'Algorithme',
    runtime: 'console',
    authorId: 'codexlibre-atelier',
    authorName: 'Antoine Mercier',
    isPublic: true,
    likesCount: 23,
    runsCount: 195,
    createdAtMs: Date.UTC(2026, 10, 25),
    updatedAtMs: Date.UTC(2026, 10, 25),
    isStarter: true,
    defaultInput: '120',
    code: `const n = parseInt(lireLigne(), 10) || 120;
if (n < 2 || n > 100000) {
  afficher("Veuillez saisir un entier compris entre 2 et 100 000.");
} else {
  const estPremier = new Uint8Array(n + 1).fill(1);
  estPremier[0] = 0;
  estPremier[1] = 0;
  for (let i = 2; i * i <= n; i++) {
    if (estPremier[i]) {
      for (let j = i * i; j <= n; j += i) estPremier[j] = 0;
    }
  }
  const premiers = [];
  for (let i = 2; i <= n; i++) if (estPremier[i]) premiers.push(i);

  afficher("=== Analyse de N = " + n + " ===");
  afficher("Quantité de nombres premiers <= " + n + " : " + premiers.length);
  afficher("Premiers (extrait) : " + premiers.slice(0, 25).join(", ") + (premiers.length > 25 ? " ..." : ""));

  let reste = n;
  const facteurs = [];
  for (let d = 2; d * d <= reste; d++) {
    while (reste % d === 0) {
      facteurs.push(d);
      reste = reste / d;
    }
  }
  if (reste > 1) facteurs.push(reste);
  afficher("Décomposition en facteurs premiers : " + n + " = " + facteurs.join(" × "));
}`,
  },
  {
    id: 'starter-generateur-mots-de-passe',
    title: 'Générateur de Mots de Passe Robustes',
    description:
      'Génère un lot de mots de passe aléatoires selon la longueur demandée et estime leur entropie en bits.',
    category: 'Utilitaire',
    runtime: 'console',
    authorId: 'codexlibre-atelier',
    authorName: 'Sarah Lefèvre',
    isPublic: true,
    likesCount: 31,
    runsCount: 340,
    createdAtMs: Date.UTC(2026, 10, 28),
    updatedAtMs: Date.UTC(2026, 10, 28),
    isStarter: true,
    defaultInput: '16',
    code: `const longueur = Math.min(64, Math.max(8, parseInt(lireLigne(), 10) || 16));
const alphabet = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?";

function generer(len) {
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += alphabet[buf[i] % alphabet.length];
  }
  return out;
}

const entropie = Math.round(longueur * Math.log2(alphabet.length));
afficher("Longueur demandée : " + longueur + " caractères");
afficher("Entropie estimée : " + entropie + " bits\n");
for (let k = 1; k <= 5; k++) {
  afficher("Option " + k + " : " + generer(longueur));
}`,
  },
  {
    id: 'starter-minuteur-pomodoro',
    title: 'Minuteur Pomodoro de Concentration',
    description:
      'Chronomètre de travail par cycles de 25 minutes avec pause courte, démarrage/pause et historique des sessions.',
    category: 'Éducation',
    runtime: 'web',
    authorId: 'codexlibre-atelier',
    authorName: 'Élodie Bernard',
    isPublic: true,
    likesCount: 19,
    runsCount: 168,
    createdAtMs: Date.UTC(2026, 11, 1),
    updatedAtMs: Date.UTC(2026, 11, 1),
    isStarter: true,
    defaultInput: '',
    code: `<style>
  .pomo { max-width: 400px; margin: 0 auto; text-align: center; font-family: system-ui, sans-serif; }
  .time { font-size: 56px; font-weight: 700; font-variant-numeric: tabular-nums; margin: 16px 0; color: #0f172a; }
  .btns { display: flex; gap: 8px; justify-content: center; margin-bottom: 16px; }
  button { padding: 10px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer; }
  button.primary { background: #2563eb; color: #fff; border-color: #2563eb; }
</style>
<div class="pomo">
  <div id="mode" style="font-size: 13px; font-weight: 600; color: #2563eb;">Cycle de concentration (25 min)</div>
  <div class="time" id="display">25:00</div>
  <div class="btns">
    <button class="primary" id="toggle">Démarrer</button>
    <button id="reset">Réinitialiser</button>
    <button id="switch">Mode Pause (5 min)</button>
  </div>
  <div id="sessions" style="font-size: 13px; color: #64748b;">Sessions terminées aujourd’hui : 0</div>
</div>
<script>
  let isWork = true, seconds = 25 * 60, timer = null, done = 0;
  const display = document.getElementById('display');
  const toggleBtn = document.getElementById('toggle');
  const modeEl = document.getElementById('mode');
  const switchBtn = document.getElementById('switch');

  function render() {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    display.textContent = m + ':' + s;
  }

  toggleBtn.addEventListener('click', () => {
    if (timer) {
      clearInterval(timer); timer = null; toggleBtn.textContent = 'Reprendre';
    } else {
      toggleBtn.textContent = 'Pause';
      timer = setInterval(() => {
        if (seconds > 0) { seconds--; render(); }
        else {
          clearInterval(timer); timer = null; toggleBtn.textContent = 'Démarrer';
          if (isWork) { done++; document.getElementById('sessions').textContent = 'Sessions terminées aujourd’hui : ' + done; }
        }
      }, 1000);
    }
  });

  document.getElementById('reset').addEventListener('click', () => {
    clearInterval(timer); timer = null; toggleBtn.textContent = 'Démarrer';
    seconds = (isWork ? 25 : 5) * 60; render();
  });

  switchBtn.addEventListener('click', () => {
    clearInterval(timer); timer = null; toggleBtn.textContent = 'Démarrer';
    isWork = !isWork;
    seconds = (isWork ? 25 : 5) * 60;
    modeEl.textContent = isWork ? 'Cycle de concentration (25 min)' : 'Pause courte (5 min)';
    switchBtn.textContent = isWork ? 'Mode Pause (5 min)' : 'Mode Travail (25 min)';
    render();
  });
  render();
</script>`,
  },
];

export const CODE_TEMPLATES: Array<{
  id: string;
  label: string;
  runtime: ProgramRuntime;
  category: ProgramItem['category'];
  defaultInput: string;
  code: string;
}> = [
  {
    id: 'tpl-web-tool',
    label: 'Calculateur Web interactif',
    runtime: 'web',
    category: 'Utilitaire',
    defaultInput: '',
    code: `<style>
  .card { max-width: 420px; margin: 0 auto; font-family: system-ui, sans-serif; }
  input { width: 100%; padding: 10px; margin: 8px 0 14px; border: 1px solid #cbd5e1; border-radius: 6px; }
  .out { padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-weight: 700; color: #2563eb; }
</style>
<div class="card">
  <h2 style="margin-top:0;">Calculateur de TVA</h2>
  <label for="ht">Montant HT (€)</label>
  <input id="ht" type="number" value="100" />
  <div class="out" id="ttc">Montant TTC : 120,00 €</div>
</div>
<script>
  const ht = document.getElementById('ht');
  const ttc = document.getElementById('ttc');
  ht.addEventListener('input', () => {
    const val = parseFloat(ht.value) || 0;
    ttc.textContent = 'Montant TTC : ' + (val * 1.2).toFixed(2).replace('.', ',') + ' €';
  });
</script>`,
  },
  {
    id: 'tpl-console-algo',
    label: 'Script Console (Algorithme JS)',
    runtime: 'console',
    category: 'Algorithme',
    defaultInput: '10',
    code: `// L'entrée utilisateur est disponible via lireLigne() ou "entree"
const limite = Math.min(40, parseInt(lireLigne(), 10) || 10);
let a = 0, b = 1;
const suite = [];
for (let i = 0; i < limite; i++) {
  suite.push(a);
  [a, b] = [b, a + b];
}
afficher("Suite de Fibonacci (" + limite + " termes) :");
afficher(suite.join(" · "));`,
  },
  {
    id: 'tpl-canvas-game',
    label: 'Animation / Mini-jeu Canvas',
    runtime: 'web',
    category: 'Visualisation',
    defaultInput: '',
    code: `<canvas id="c" width="460" height="240" style="border:1px solid #cbd5e1;border-radius:8px;display:block;margin:0 auto;"></canvas>
<script>
  const ctx = document.getElementById('c').getContext('2d');
  let t = 0;
  function frame() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 460, 240);
    for (let i = 0; i < 18; i++) {
      const x = 30 + i * 24;
      const y = 120 + Math.sin(t + i * 0.4) * 65;
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    t += 0.05;
    requestAnimationFrame(frame);
  }
  frame();
</script>`,
  },
];
