// Pesan singkat, konfirmasi, dan animasi.
import { ikon, h } from './inti.js';
export const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;

const tempat = document.querySelector('.tempat-kabar');
export function kabar(teks, jenis = 'baik') {
  const el = document.createElement('div');
  el.className = `kabar ${jenis}`;
  el.innerHTML = h`<p>${teks}</p><button type="button" aria-label="Tutup pesan">${ikon('tutup')}</button>`;
  const tutup = () => { el.classList.add('pergi'); setTimeout(() => el.remove(), tenang ? 0 : 220); };
  el.querySelector('button').addEventListener('click', tutup);
  tempat.replaceChildren(el);
  // Pesan galat dan informasi (misalnya sandi baru) menunggu ditutup sendiri.
  if (jenis === 'baik') setTimeout(tutup, 5000);
}
export const hapusKabar = () => tempat.replaceChildren();

export const yakin = teks => new Promise(jawab => {
  const kotak = document.createElement('dialog');
  kotak.innerHTML = h`<p>${teks}</p><div class="aksi"><button class="tombol" value="ya">Ya, lanjutkan</button><button class="tombol garis" value="">Kembali</button></div>`;
  document.body.append(kotak);
  kotak.addEventListener('click', ev => { if (ev.target.matches('button')) kotak.close(ev.target.value); });
  kotak.addEventListener('close', () => { jawab(kotak.returnValue === 'ya'); kotak.remove(); });
  kotak.showModal();
});

// Riak menyebar dari titik sentuh pada semua yang bisa ditekan.
document.addEventListener('pointerdown', ev => {
  const el = ev.target.closest('.tombol, .kartu, .kategori a, .navigasi a, .pilihan label, .samping a, .brand a, .kendali button');
  if (!el || tenang || el.querySelector(':scope > input:disabled')) return;
  const wadah = el.matches('.kartu') ? el.querySelector('.kartu-foto') : el.matches('.kategori a, .pilihan label') ? el.querySelector('span') : el;
  const k = wadah.getBoundingClientRect(), d = Math.max(k.width, k.height) * 2.2, riak = document.createElement('u');
  riak.className = 'riak';
  riak.style.cssText = `width:${d}px;height:${d}px;left:${ev.clientX - k.left - d / 2}px;top:${ev.clientY - k.top - d / 2}px`;
  wadah.append(riak);
  riak.addEventListener('animationend', () => riak.remove());
});

/** Menu yang tetap ada saat halaman berganti, dengan penanda yang bergeser ke tombol yang dipilih. */
export function pasangMenu(nav) {
  const penanda = document.createElement('i'), lencana = a => a.querySelector('b');
  penanda.className = 'penanda'; penanda.setAttribute('aria-hidden', 'true');
  let susunan = '', dituju = null;
  const geser = (a, langsung) => {
    const ukur = a?.offsetWidth;
    if (!ukur) { penanda.style.opacity = 0; dituju = a || null; return; }
    if (langsung || !dituju || penanda.style.opacity === '0') { penanda.style.transition = 'none'; }
    penanda.style.width = ukur + 'px'; penanda.style.transform = `translateX(${a.offsetLeft}px)`; penanda.style.opacity = 1;
    penanda.offsetWidth; penanda.style.transition = '';
    nav.querySelectorAll('.dipilih').forEach(x => x.classList.toggle('dipilih', x === a)); a.classList.add('dipilih');
    dituju = a;
  };
  // Penanda langsung bergeser saat ditekan, tanpa menunggu data halamannya.
  nav.addEventListener('click', ev => { const a = ev.target.closest('a'); if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) geser(a); });
  new ResizeObserver(() => geser(dituju, true)).observe(nav);
  return tautan => {
    const baru = document.createElement('div'); baru.innerHTML = tautan;
    const lama = [...nav.querySelectorAll('a')], isi = [...baru.children], tanda = isi.map(a => a.getAttribute('href')).join(' ');
    if (tanda !== susunan) { nav.replaceChildren(penanda, ...isi); susunan = tanda; dituju = null; }
    else isi.forEach((a, i) => {
      const kini = a.getAttribute('aria-current'); if (kini) lama[i].setAttribute('aria-current', kini); else lama[i].removeAttribute('aria-current');
      lencana(lama[i])?.remove(); if (lencana(a)) lama[i].append(lencana(a));
    });
    const aktif = nav.querySelector('[aria-current]');
    if (!aktif) nav.querySelectorAll('.dipilih').forEach(x => x.classList.remove('dipilih'));
    if (aktif !== dituju || !aktif || !aktif.classList.contains('dipilih')) geser(aktif);
  };
}

/** Mengganti halaman dengan peralihan halus. Foto kartu yang ditekan berubah menjadi foto besar. */
let fotoDipilih = null;
document.addEventListener('click', ev => {
  if (!ev.target.closest('a')) return;
  fotoDipilih = ev.target.closest('.kartu')?.querySelector('img') || ev.target.closest('.slaid')?.querySelector(':scope > img') || null;
});
export async function beralih(ubah) {
  if (tenang || !document.startViewTransition || document.hidden) { fotoDipilih = null; return ubah(); }
  document.querySelectorAll('.produk-foto').forEach(i => { if (fotoDipilih) i.style.viewTransitionName = 'none'; });
  if (fotoDipilih?.isConnected) fotoDipilih.style.viewTransitionName = 'foto-produk';
  fotoDipilih = null;
  const t = document.startViewTransition(ubah);
  t.ready.catch(() => {}); t.finished.catch(() => {});
  return t.updateCallbackDone;
}

export function pasangPanggung(panggung) {
  const slaid = [...panggung.querySelectorAll('.slaid')], titik = [...panggung.querySelectorAll('.kendali i')];
  let kini = 0, awal = null;
  const geser = arah => {
    panggung.style.setProperty('--arah', arah);
    slaid.forEach(s => s.classList.remove('keluar'));
    slaid[kini].classList.replace('aktif', 'keluar'); slaid[kini].inert = true; titik[kini].classList.remove('aktif');
    kini = (kini + arah + slaid.length) % slaid.length;
    slaid[kini].classList.add('aktif'); slaid[kini].inert = false; titik[kini].classList.add('aktif');
  };
  panggung.querySelectorAll('[data-geser]').forEach(b => b.addEventListener('click', () => geser(+b.dataset.geser)));
  panggung.addEventListener('touchstart', e => { awal = e.touches[0].clientX; }, { passive: true });
  panggung.addEventListener('touchend', e => { const jarak = e.changedTouches[0].clientX - awal; if (slaid.length > 1 && Math.abs(jarak) > 45) geser(jarak < 0 ? 1 : -1); });
}

export function pasangPutar(putar) {
  const alat = putar.querySelector('.pemutar');
  let mulai = null;
  const atur = v => { alat.value = v; putar.style.setProperty('--putar', v / 100); putar.style.setProperty('--naik', 1 - Math.sqrt(1 - (v / 112) ** 2)); };
  alat.addEventListener('input', () => { putar.classList.add('dipegang'); atur(+alat.value); });
  alat.addEventListener('change', () => putar.classList.remove('dipegang'));
  putar.addEventListener('pointerdown', e => { if (e.target === alat) return; mulai = { x: e.clientX, v: +alat.value }; putar.classList.add('dipegang'); putar.setPointerCapture(e.pointerId); });
  putar.addEventListener('pointermove', e => { if (mulai) atur(Math.max(-100, Math.min(100, mulai.v + (e.clientX - mulai.x) / putar.clientWidth * 220))); });
  ['pointerup', 'pointercancel'].forEach(n => putar.addEventListener(n, () => { if (mulai) { mulai = null; putar.classList.remove('dipegang'); atur(0); } }));
}

/** Foto produk melayang ke ikon keranjang yang sedang terlihat. */
export async function terbang() {
  const foto = document.querySelector('.produk-foto');
  const tujuan = [...document.querySelectorAll('.keranjang-atas, .nav-keranjang')].find(e => e.getClientRects().length);
  if (tenang || !foto || !tujuan) return;
  const a = foto.getBoundingClientRect(), b = tujuan.getBoundingClientRect(), salin = foto.cloneNode();
  salin.className = 'terbang';
  salin.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.append(salin);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  await salin.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .45}px, ${dy * .45 - 90}px) scale(.5) rotate(-10deg)`, opacity: 1, offset: .5 },
    { transform: `translate(${dx}px, ${dy}px) scale(.05) rotate(14deg)`, opacity: .5 }], { duration: 650, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished;
  salin.remove();
  tujuan.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
}
