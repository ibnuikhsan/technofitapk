// Pengatur halaman. Alamat memakai tanda #, misalnya #/produk?id=2, agar cocok dengan GitHub Pages.
import { sb, tersambung, panggil, sesi, h, ikon, Galat } from './inti.js';
import { kabar, hapusKabar, yakin, beralih, pasangMenu } from './gerak.js';
import { saklar } from './tema.js';
import * as toko from './toko.js';
import * as dasbor from './dasbor.js';

const HALAMAN = { ...toko.halaman, ...dasbor.halaman };
const isi = document.querySelector('#isi'), atas = document.querySelector('.atas'), bawah = document.querySelector('.bawah'), muat = document.querySelector('.muat');
let info = null, kini = null, urutan = 0, kotor = false, terakhir = 0, cobaLagi = 0;

export const baca = () => { const [jalur, cari] = location.hash.replace(/^#\/?/, '').split('?'); return { jalur, q: Object.fromEntries(new URLSearchParams(cari || '')) }; };
export function pergi(ke) { if (location.hash === '#/' + ke || (!ke && !location.hash)) return tampil(); location.hash = '#/' + ke; }
const simpanTujuan = ke => { try { sessionStorage.setItem('tujuan', ke); } catch { /* mode pribadi */ } };
export const ambilTujuan = () => { try { const t = sessionStorage.getItem('tujuan'); sessionStorage.removeItem('tujuan'); return t; } catch { return null; } };

// Menu dan tombol mode gelap tidak digambar ulang saat pindah halaman, supaya gerakannya tidak terputus.
const buatMenu = (kelas, label) => { const nav = document.createElement('nav'); nav.className = 'navigasi ' + kelas; nav.setAttribute('aria-label', label); return nav; };
const atasIsi = document.createElement('div'), menuToko = buatMenu('navigasi-toko', 'Menu utama'), menuDasbor = buatMenu('navigasi-dasbor', 'Menu dasbor');
atasIsi.className = 'atas-isi'; atas.replaceChildren(atasIsi, menuToko, menuDasbor, saklar());
const isiMenuToko = pasangMenu(menuToko), isiMenuDasbor = pasangMenu(menuDasbor);

function gambarKerangka(jalur, hal) {
  const saya = info?.saya, n = info?.keranjang || 0, bagian = jalur.split('/')[0], diDasbor = !!hal?.dasbor;
  const nav = { beranda: ['', 'Beranda'], katalog: ['katalog', 'Katalog'], keranjang: ['keranjang', 'Keranjang'], pesanan: ['pesanan', 'Pesanan'], akun: saya ? ['akun', 'Akun'] : ['masuk', 'Masuk'] };
  const kiniNav = diDasbor ? '' : { '': 'beranda', katalog: 'katalog', produk: 'katalog', toko: 'katalog', keranjang: 'keranjang', checkout: 'keranjang', pesanan: 'pesanan', transaksi: 'pesanan', retur: 'pesanan', akun: 'akun', masuk: 'akun', daftar: 'akun' }[jalur];
  const lencanaIsi = h`<b data-isi-keranjang${n ? '' : h` hidden`}>${n}</b>`;
  const mitraKe = info?.toko ? 'mitra' : 'jadi-mitra';
  document.body.className = diDasbor ? 'di-dasbor' : 'hal-' + (jalur || 'beranda');
  atasIsi.innerHTML = h`<a class="logo" href="#/"><img src="img/ikon.svg" alt="" width="38" height="38">Techno Fit</a>
    <form class="cari" role="search" data-cari>${ikon('cari')}<input type="search" name="cari" aria-label="Cari produk" placeholder="Cari hoodie, kaos, atau brand" value="${jalur === 'katalog' ? baca().q.cari : ''}"></form>
    <nav class="menu" aria-label="Dasbor">${saya?.peran === 'admin' && h`<a href="#/admin"${bagian === 'admin' && h` aria-current="true"`}>Admin</a>`}${info?.toko && h`<a href="#/mitra"${bagian === 'mitra' && h` aria-current="true"`}>Toko saya</a>`}</nav>
    ${jalur === 'produk' && h`<a class="keranjang-atas" href="#/keranjang" aria-label="Keranjang">${ikon('keranjang')}${lencanaIsi}</a>`}
    ${diDasbor && h`<nav class="pindah" aria-label="Keluar dari dasbor"><a href="#/">Lihat toko</a><a href="#/akun" aria-label="Akun">${ikon('akun')}</a></nav>`}`;
  isiMenuToko(h`${Object.entries(nav).map(([k, [ke, label]]) => h`<a href="#/${ke}" class="nav-${k}"${k === kiniNav && h` aria-current="page"`}>${ikon(k)}<span>${label}</span>${k === 'keranjang' && lencanaIsi}</a>`)}`);
  if (diDasbor) isiMenuDasbor(dasbor.navigasi(hal, jalur, info));
  bawah.innerHTML = h`<div class="wadah"><p><strong>Techno Fit</strong><br>Streetwear dan brand lokal, Semarang.</p>
    <nav aria-label="Bantuan"><a href="#/panduan">Panduan ukuran dan retur</a><a href="#/${mitraKe}">Jual di Techno Fit</a>${!terpasang() && h`<a href="#/instal">Instal aplikasi</a>`}</nav>
    ${info?.kontak && h`<p>Bantuan<br><strong>${info.kontak}</strong></p>`}</div>`;
}
export const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const halamanGalat = x => {
  if (x.jenis === 'skema') return toko.belumSkema();
  const [judul, tombol] = { luring: ['Belum tersambung', h`<button type="button" class="tombol" data-ulang>Coba lagi</button>`], tolak: ['Khusus admin', null] }[x.jenis] || ['Halaman tidak bisa dibuka', null];
  return h`<div class="wadah sempit kosong bagian"><h1>${judul}</h1><p>${x.message}</p>${tombol || h`<a class="tombol" href="#/">Ke beranda</a>`}</div>`;
};

export async function tampil({ diam = false } = {}) {
  const giliran = ++urutan, { jalur, q } = baca(), hal = HALAMAN[jalur], ganti = kini?.alamat !== location.hash;
  if (!tersambung) { gambarKerangka(jalur); isi.innerHTML = jalur === 'instal' ? HALAMAN.instal.isi({}, q, {}) : toko.belumSambung(); if (jalur === 'instal') HALAMAN.instal.pasang(isi); return; }
  if (!diam) muat.hidden = false;
  let html, judul = 'Techno Fit', data, gagal = false;
  try {
    const session = await sesi();
    if (!hal) throw new Galat('Tautannya salah atau halamannya sudah tidak ada.');
    if (hal.akun && !session) { simpanTujuan(location.hash.replace(/^#\/?/, '')); kabar('Masuk dulu untuk melanjutkan.', 'info'); location.replace('#/masuk'); return; }
    [info, data] = await Promise.all([panggil('info_umum'), hal.muat?.(q)]);
    if (giliran !== urutan) return;
    if (session && !info.saya) {
      // Bisa jadi permintaan tadi terkirim tanpa sesi. Pastikan ke server sebelum mengeluarkan akun.
      const { error } = await sb.auth.getUser();
      if (error && ![401, 403].includes(error.status)) throw new Galat('Tidak tersambung ke Techno Fit. Periksa internet Anda, lalu coba lagi.', 'luring');
      info = await panggil('info_umum');
      if (giliran !== urutan) return;
    }
    if (session && (!info.saya || !info.saya.aktif)) { await sb.auth.signOut({ scope: 'local' }); kabar(info.saya ? 'Akun ini dinonaktifkan. Hubungi admin.' : 'Akun ini sudah tidak ada.', 'buruk'); return pergi('masuk'); }
    const alih = hal.alih?.(info, data, q);
    if (alih != null) { location.replace('#/' + alih); return; }
    judul = typeof hal.judul === 'function' ? hal.judul(data, q) : hal.judul;
    html = hal.dasbor ? dasbor.kerangka(hal, jalur, judul, info, hal.isi(data, q, info)) : hal.isi(data, q, info);
  } catch (x) {
    if (giliran !== urutan) return;
    if (!(x instanceof Galat)) { console.error(x); x = new Galat('Muat ulang halaman, lalu coba lagi.'); }
    if (x.jenis === 'masuk' || x.jenis === 'nonaktif') { if (x.jenis === 'masuk' && jalur !== 'masuk') simpanTujuan(location.hash.replace(/^#\/?/, '')); await sb.auth.signOut({ scope: 'local' }); kabar(x.message, 'info'); return pergi('masuk'); }
    if (x.jenis === 'toko') { location.replace('#/jadi-mitra'); return; }
    if (diam && x.jenis === 'luring') { if (document.querySelector('[data-ulang]')) cobaLagi = setTimeout(() => tampil({ diam: true }), 5000); return; }
    html = halamanGalat(x); judul = 'Techno Fit'; gagal = x.jenis || true;
  } finally { if (giliran === urutan) muat.hidden = true; }
  const pasang = () => {
    gambarKerangka(jalur, hal);
    isi.innerHTML = html;
    document.title = judul === 'Techno Fit' ? judul : `${judul} | Techno Fit`;
    if (ganti) { scrollTo({ top: 0, behavior: 'instant' }); isi.focus({ preventScroll: true }); }
    kotor = false; terakhir = Date.now();
    // Sinyal sering kembali tanpa pemberitahuan dari browser, jadi dicoba lagi sendiri.
    clearTimeout(cobaLagi); if (gagal === 'luring') cobaLagi = setTimeout(() => tampil({ diam: true }), 5000);
    kini = { alamat: location.hash, hal, data, q };
    try { if (!gagal) hal.pasang?.(isi, data, info, q); } catch (x) { console.error(x); }
  };
  if (kini && ganti && !diam) await beralih(pasang); else pasang();
}

// ---------- Form dan tombol ----------
let sibuk = false;
document.addEventListener('submit', async ev => {
  const form = ev.target;
  ev.preventDefault();
  if (form.matches('[data-cari]')) { pergi('katalog?' + new URLSearchParams({ cari: new FormData(form).get('cari').trim() })); return; }
  if (!form.dataset.aksi || sibuk) return;
  const tombol = ev.submitter;
  if (form.dataset.yakin && !await yakin(tombol?.dataset.yakin || form.dataset.yakin)) return;
  sibuk = true;
  const f = new FormData(form);
  if (tombol?.name) f.set(tombol.name, tombol.value);
  const d = Object.fromEntries(f), semuaTombol = [...form.querySelectorAll('button')];
  semuaTombol.forEach(b => { b.disabled = true; });
  tombol?.setAttribute('aria-busy', 'true');
  form.querySelector('.galat')?.remove();
  try {
    // Hasil aksi: [alamat berikutnya atau null untuk memuat ulang, pesan, jenis pesan]. false = tidak pindah.
    const hasil = await kini.hal.aksi[form.dataset.aksi](d, { form, f, data: kini.data, q: kini.q, info });
    if (hasil !== false) { const [ke, teks, jenis] = hasil || [null]; hapusKabar(); if (ke == null) await tampil(); else pergi(ke); if (teks) kabar(teks, jenis); }
  } catch (x) {
    if (!(x instanceof Galat)) { console.error(x); x = new Galat('Belum berhasil. Periksa internet Anda, lalu coba lagi.'); }
    if (x.jenis === 'masuk') { simpanTujuan(location.hash.replace(/^#\/?/, '')); await sb.auth.signOut({ scope: 'local' }); pergi('masuk'); }
    kabar(x.message, 'buruk');
  } finally {
    sibuk = false;
    semuaTombol.forEach(b => { b.disabled = false; });
    tombol?.removeAttribute('aria-busy');
  }
});
document.addEventListener('click', async ev => {
  if (ev.target.closest('[data-ulang]')) tampil();
  if (ev.target.closest('[data-lompat]')) { ev.preventDefault(); isi.focus(); }
  const salin = ev.target.closest('[data-salin]');
  if (salin) try { await navigator.clipboard.writeText(salin.dataset.salin); salin.textContent = 'Tersalin'; } catch { salin.textContent = 'Salin manual'; }
});
document.addEventListener('input', ev => { if (ev.target.closest('form[data-aksi]')) kotor = true; });
document.addEventListener('change', ev => {
  if (ev.target.matches('[data-kirim]')) ev.target.form.requestSubmit();
  if (ev.target.matches('[data-pratinjau]')) {
    ev.target.parentElement.querySelector('.pratinjau')?.remove();
    const file = ev.target.files[0];
    if (file) ev.target.after(Object.assign(new Image(), { src: URL.createObjectURL(file), alt: 'Pratinjau gambar', className: 'pratinjau' }));
  }
});

addEventListener('hashchange', () => tampil());
addEventListener('online', () => tampil());
// Aplikasi yang dibuka lagi setelah lama ditinggal menampilkan data terbaru, kecuali ada isian yang belum dikirim.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !kotor && !sibuk && Date.now() - terakhir > 60000) tampil({ diam: true }); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(x => console.error(x));
tampil();
