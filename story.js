// Connects scrolling to the 3D scene. The page scrolls normally; this only reads the position.
// If anything here fails or is not wanted, the page falls back to still images (see html:not(.gl) in the CSS).
import { lang, L, onLang } from './i18n.js';
const root = document.documentElement;
const canvas = document.getElementById('stage');
const toggle = document.getElementById('motion');
const demoPhone = document.getElementById('demo-phone');
const steps = [...document.querySelectorAll('[data-step]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const net = navigator.connection || {};
const automated = navigator.webdriver; // tests run on slow software rendering, so they skip the speed check

let scene = null, paused = false, running = false, raf = 0, last = 0, clock = 0, p = 0;
let px = 0, py = 0, tx = 0, ty = 0, slow = 0, frames = 0, losses = 0, dirty = true;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function label() {
  toggle.hidden = false;
  const t = !scene ? L('Show in 3D', 'In 3D zeigen') : paused ? L('Resume motion', 'Animation fortsetzen') : L('Pause motion', 'Animation anhalten');
  toggle.innerHTML = `<i class="${!scene || paused ? 'go' : ''}" aria-hidden="true"></i><span>${t}</span>`; toggle.setAttribute('aria-label', t); toggle.classList.toggle('ask', !scene);
}
function targetP() {
  const h = innerHeight;
  let v = 0;
  for (let i = 1; i < steps.length; i++) v += clamp((h * .92 - steps[i].getBoundingClientRect().top) / (h * .72));
  return v + clamp((h * .95 - demoPhone.getBoundingClientRect().top) / (h * .62));
}
function paint() {
  const docked = p > 4.985;
  scene.pose(p, { time: clock, px, py, dock: p > 4 ? demoPhone.getBoundingClientRect() : null });
  if (!docked) scene.render();
  document.body.style.backgroundColor = scene.ground(p);
  // on phones the 3D phone fades out and back in, so it never crosses the heading
  const out = clamp(p - 4);
  canvas.style.opacity = docked ? 0 : innerWidth < 820 ? clamp(Math.abs(out - .5) * 6 - 1.2) : 1;
  root.classList.toggle('docked', docked);
  steps.forEach((s, i) => { s.firstElementChild.style.opacity = i ? clamp(2.1 - Math.abs(p - i) * 3.4) : clamp(2.4 - p * 3.4); });
  return docked;
}
function frame(now) {
  raf = 0;
  if (!running) return;
  const ms = Math.min(100, now - last), dt = ms / 1000; last = now;
  const goal = targetP(), k = 1 - Math.exp(-dt * 7);
  const before = p; p = Math.abs(goal - p) < .0008 ? goal : p + (goal - p) * k;
  if (!paused) { clock += dt; px += (tx - px) * k; py += (ty - py) * k; }
  const docked = p > 4.985 && goal > 4.985;
  if (dirty || p !== before || (!paused && !docked)) { paint(); dirty = false; }

  // speed check: lower the resolution first, then give up on 3D
  if (!automated && !docked && !document.hidden) {
    frames++; slow += ms;
    if (slow > 2000) {
      const avg = slow / frames; slow = frames = 0;
      if (avg > 40) { if (scene.ratio > 1) scene.resize(innerWidth, innerHeight, Math.max(1, scene.ratio - .5)); else return stop(); }
    }
  }
  // after the hand-over nothing moves: wait for the next scroll
  if (docked && p === goal) { slow = frames = 0; running = false; return; }
  if (paused && p === goal && !dirty) { running = false; return; }
  raf = requestAnimationFrame(frame);
}
function wake() {
  dirty = true;
  if (!scene || document.hidden || raf) return;
  running = true; last = performance.now(); raf = requestAnimationFrame(frame);
}
function stop() { // back to still images
  running = false; scene = null; root.classList.remove('gl', 'docked');
  document.body.style.backgroundColor = ''; steps.forEach(s => { s.firstElementChild.style.opacity = ''; });
  toggle.hidden = true;
}
async function start() {
  try {
    const timeout = new Promise((_, no) => setTimeout(() => no(new Error('3D took too long')), automated ? 60000 : 12000));
    const [mod] = await Promise.race([Promise.all([import('./scene.js'), document.fonts.ready]), timeout]);
    const phone = innerWidth < 820;
    const s = mod.createScene(canvas, { lang });
    s.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, phone ? 1.75 : 2));
    scene = s; p = targetP();
    root.classList.add('gl'); paint(); label(); wake();
  } catch (e) { console.info('3D not available, showing still images.', e && e.message); stop(); }
}

toggle.addEventListener('click', () => {
  if (!scene) { paused = reduced.matches; start(); return; }
  paused = !paused; label(); wake();
});
onLang(() => { if (scene) scene.setLang(lang); if (!toggle.hidden) label(); wake(); });
addEventListener('scroll', wake, { passive: true });
let sizeW = innerWidth, sizeH = innerHeight;
addEventListener('resize', () => {
  if (!scene) return;
  // phones fire resize when the address bar hides; ignore small height-only changes
  if (innerWidth === sizeW && Math.abs(innerHeight - sizeH) < 120 && innerWidth < 820) return;
  sizeW = innerWidth; sizeH = innerHeight; scene.resize(sizeW, sizeH); wake();
});
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { running = false; cancelAnimationFrame(raf); raf = 0; } else wake(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); losses++; running = false; root.classList.remove('gl', 'docked'); document.body.style.backgroundColor = ''; });
canvas.addEventListener('webglcontextrestored', () => { if (losses > 1) return stop(); root.classList.add('gl'); wake(); });

if (reduced.matches || net.saveData || /2g/.test(net.effectiveType || '')) label();
else {
  const go = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
}
window.__story = { get p() { return p; }, get on() { return !!scene; }, target: targetP };
