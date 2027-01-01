// Mode gelap dan tombolnya: bulan pecah menjadi titik, lalu titiknya menyusun matahari, sambil cahaya di tepi tombol berputar.
import { tenang } from './gerak.js';

const akar = document.documentElement, sistem = matchMedia('(prefers-color-scheme: dark)'), tombol = new Set();
const pilihan = () => { try { return localStorage.getItem('tema'); } catch { return null; } };
const gelap = () => akar.dataset.tema === 'gelap';
let posisi = gelap() ? 0 : 1, gerak = 0, redupkan = 0; // 0 = bulan di kiri, 1 = matahari di kanan

function pasangTema(keGelap) {
  if (keGelap === gelap()) return;
  clearTimeout(redupkan);
  if (!tenang) { akar.classList.add('ganti-tema'); redupkan = setTimeout(() => akar.classList.remove('ganti-tema'), 650); }
  akar.dataset.tema = keGelap ? 'gelap' : 'terang';
  document.querySelector('meta[name=theme-color]').content = keGelap ? '#0e0e12' : '#dfdfe4';
  tombol.forEach(t => t.el.setAttribute('aria-checked', keGelap));
}
const simpan = () => { try { localStorage.setItem('tema', gelap() ? 'gelap' : 'terang'); } catch { /* mode pribadi */ } };

// ---------- Gambar titik ----------
const acak = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
function titik(daftar, lebar) {
  return daftar.map(([x, y, a = 1], i) => { const sudut = acak(i) * Math.PI * 2, jauh = Math.sqrt(acak(i + 500)) * 10.5; return { x, y, a, tx: Math.cos(sudut) * jauh, ty: Math.sin(sudut) * jauh, tunda: (lebar - x) / (2 * lebar) * .35 + acak(i + 900) * .15 }; });
}
const BULAN = [], MATAHARI = [];
for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
  const r = Math.hypot(x, y);
  if (r <= 7.3) { const terang = Math.hypot(x - 4, y + 3.500) > 6.300; if (terang || (x + y) % 2 === 0) BULAN.push([x, y, terang ? 1 : .3]); }
  if (r <= 4.300) MATAHARI.push([x, y]);
}
[[8, -8], [7, -8], [9, -8], [8, -9], [8, -7], [4, -9], [10, -4]].forEach(([x, y]) => BULAN.push([x, y, .8]));
for (let s = 0; s < 8; s++) for (const r of s % 2 ? [6.800, 8.200] : [7, 8.200, 9.400]) MATAHARI.push([Math.cos(s * Math.PI / 4) * r, Math.sin(s * Math.PI / 4) * r]);
const titikBulan = titik(BULAN, 8), titikMatahari = titik(MATAHARI, 10);

const jepit = v => Math.max(0, Math.min(1, v)), halus = v => { v = jepit(v); return v * v * (3 - 2 * v); };
const campur = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')})`;

function gambar(t) {
  const { el, knop, kanvas } = t, p = posisi, k = halus((p - .35) / .3), sudut = (135 - 145 * p) * Math.PI / 180;
  const regang = 1 + .1 * Math.sin(Math.PI * jepit(p)) * (gerak ? 1 : 0);
  el.style.setProperty('--p', p); el.style.setProperty('--regang', regang);
  el.style.setProperty('--gx', `${50 + Math.cos(sudut) * 62}%`); el.style.setProperty('--gy', `${50 + Math.sin(sudut) * 62}%`);
  el.style.setProperty('--sinar', campur([132, 142, 255], [255, 176, 46], k)); el.style.setProperty('--inti', campur([226, 229, 255], [255, 226, 138], k));
  el.style.setProperty('--rel', campur([0, 0, 0], [240, 240, 241], k)); el.style.setProperty('--knop', campur([48, 48, 56], [252, 252, 250], k));
  const s = knop.clientWidth, dpr = Math.max(2, devicePixelRatio || 1); if (!s) return;
  if (kanvas.width !== Math.round(s * dpr)) kanvas.width = kanvas.height = Math.round(s * dpr);
  const c = kanvas.getContext('2d'), satuan = kanvas.width / 30, besar = satuan * .82, tengah = kanvas.width / 2;
  c.clearRect(0, 0, kanvas.width, kanvas.height);
  const bulan = p < .5, sebar = bulan ? p * 2 : (1 - p) * 2;
  c.fillStyle = bulan ? '#eeeef8' : '#3a3a3d';
  for (const d of bulan ? titikBulan : titikMatahari) {
    const j = halus((sebar - d.tunda) / .5);
    c.globalAlpha = d.a * (1 - .75 * halus((sebar - .8) / .2));
    c.fillRect(tengah + (d.x + (d.tx - d.x) * j) * satuan - besar / 2, tengah + (d.y + (d.ty - d.y) * j) * satuan - besar / 2, besar, besar);
  }
  c.globalAlpha = 1;
}
const gambarSemua = () => tombol.forEach(t => { if (t.tetap || t.el.isConnected) gambar(t); else tombol.delete(t); });
function atur(p) { posisi = jepit(p); pasangTema(posisi < .5); gambarSemua(); }
function menuju(akhir) {
  cancelAnimationFrame(gerak); gerak = 0;
  if (tenang) { atur(akhir); return simpan(); }
  const awal = posisi, lama = 250 + 750 * Math.abs(akhir - awal), mulai = performance.now();
  const langkah = kini => {
    const w = jepit((kini - mulai) / lama), e = w < .5 ? 4 * w ** 3 : 1 - (-2 * w + 2) ** 3 / 2;
    if (w === 1) gerak = 0; else gerak = requestAnimationFrame(langkah);
    atur(awal + (akhir - awal) * e);
    if (w === 1) simpan();
  };
  gerak = requestAnimationFrame(langkah);
}

/** Tombol mode gelap. Bisa ditekan, digeser, atau dijalankan dengan keyboard. */
export function saklar(besar = false) {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'saklar' + (besar ? ' besar' : '');
  el.setAttribute('role', 'switch'); el.setAttribute('aria-label', 'Mode gelap'); el.setAttribute('aria-checked', gelap());
  el.innerHTML = '<span class="saklar-rel"><span class="saklar-knop"><i class="saklar-sinar"></i><i class="saklar-badan"></i><i class="saklar-tepi"></i><canvas aria-hidden="true"></canvas></span></span>';
  const t = { el, knop: el.querySelector('.saklar-knop'), kanvas: el.querySelector('canvas'), tetap: !besar }, rel = el.firstChild;
  let pegang = null, digeser = false, tujuan = null;
  el.addEventListener('pointerdown', ev => { if (ev.button) return; pegang = { x: ev.clientX, p: posisi }; digeser = false; el.setPointerCapture(ev.pointerId); });
  el.addEventListener('pointermove', ev => {
    if (!pegang) return;
    const jarak = ev.clientX - pegang.x;
    if (!digeser && Math.abs(jarak) < 5) return;
    if (!digeser) { cancelAnimationFrame(gerak); gerak = 0; pegang.p = posisi; pegang.x = ev.clientX; digeser = true; }
    atur(pegang.p + (ev.clientX - pegang.x) / (rel.clientWidth - t.knop.offsetWidth));
  });
  const lepas = () => { if (pegang && digeser) { menuju(posisi < .5 ? 0 : 1); setTimeout(() => { digeser = false; }); } pegang = null; };
  el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas);
  el.addEventListener('click', () => { if (digeser) return; tujuan = gerak && tujuan != null ? 1 - tujuan : gelap() ? 1 : 0; menuju(tujuan); });
  tombol.add(t);
  new ResizeObserver(() => gambar(t)).observe(t.knop);
  return el;
}

const ikuti = keGelap => { if (keGelap !== gelap()) { cancelAnimationFrame(gerak); gerak = 0; atur(keGelap ? 0 : 1); } };
sistem.addEventListener('change', () => { if (!pilihan()) ikuti(sistem.matches); });
addEventListener('storage', ev => { if (ev.key === 'tema' && ev.newValue) ikuti(ev.newValue === 'gelap'); });
