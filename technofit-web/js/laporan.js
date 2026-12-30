// Laporan penjualan untuk admin dan mitra. Dasarnya pesanan berstatus "selesai", pada tanggal selesainya (WIB).
import { panggil, h, rp, tgl, tglSaja, hari } from './inti.js';

const iso = d => d.toISOString().slice(0, 10);
function periode(q) {
  const kini = hari(Date.now()).tanggal, [y, m] = kini.split('-').map(Number);
  const cepat = [['Bulan ini', kini.slice(0, 8) + '01', kini], ['Bulan lalu', iso(new Date(Date.UTC(y, m - 2, 1))), iso(new Date(Date.UTC(y, m - 1, 0)))], ['Tahun ini', `${y}-01-01`, kini]];
  const sah = t => /^\d{4}-\d\d-\d\d$/.test(t || '') && t >= '2020-01-01' && t <= '2100-12-31' && !isNaN(new Date(t)) && iso(new Date(t)) === t;
  let [dari, sampai] = sah(q.dari) && sah(q.sampai) ? [q.dari, q.sampai] : cepat[0].slice(1);
  if (dari > sampai) [dari, sampai] = [sampai, dari];
  return { dari, sampai, cepat };
}
const hak = p => p.subtotal + p.ongkir - p.komisi;
const jumlah = (d, f) => d.reduce((s, x) => s + f(x), 0);
const ringkas = n => n >= 1e6 ? String(+(n / 1e6).toFixed(2)).replace('.', ',') + ' jt' : n >= 1000 ? String(+(n / 1000).toFixed(1)).replace('.', ',') + ' rb' : String(n);

const alatPeriode = (alamat, { dari, sampai, cepat }) => h`<nav class="cepat" aria-label="Pilihan periode">${cepat.map(([l, a, b]) => h`<a href="#/${alamat}?dari=${a}&sampai=${b}"${a === dari && b === sampai && h` aria-current="true"`}>${l}</a>`)}</nav>
  <form class="periode" data-aksi="periode"><label>Dari <input type="date" name="dari" required value="${dari}"></label><label>Sampai <input type="date" name="sampai" required value="${sampai}"></label><button class="tombol garis">Tampilkan</button></form>
  <div class="aksi tanpa-cetak"><button type="button" class="tombol" data-unduh>Unduh untuk Excel</button><button type="button" class="tombol garis" data-cetak>Cetak atau simpan PDF</button></div>
  <p class="hanya-cetak">Techno Fit. Periode ${tglSaja(dari)} sampai ${tglSaja(sampai)}. Dicetak ${tgl(Date.now())}.</p>`;
const catatanKembali = k => k.n > 0 && h`<p>${k.n} pesanan yang dibuat pada periode ini dananya dikembalikan, senilai ${rp(k.nilai)}. Pesanan itu tidak dihitung dalam laporan.</p>`;
const kosong = h`<div class="kosong"><p>Belum ada pesanan yang selesai pada periode ini.</p><p>Pesanan masuk laporan setelah pembeli menekan “Barang diterima dan sesuai”, atau otomatis 7 hari setelah dikirim.</p></div>`;

/** Mengunduh CSV yang langsung terbuka rapi di Excel berbahasa Indonesia (pemisah titik koma). */
function unduhCsv(nama, baris) {
  // Teks yang diawali tanda rumus diberi kutip agar Excel tidak menjalankannya.
  const sel = v => { let t = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v); return /[";\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff' + baris.map(b => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })), download: nama + '.csv' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Jumlah per hari (periode sampai 31 hari) atau per bulan, termasuk yang nol. */
function perWaktu(pesanan, dari, sampai) {
  const harian = (new Date(sampai) - new Date(dari)) / 864e5 <= 31, hasil = new Map();
  for (let t = new Date(harian ? dari : dari.slice(0, 7) + '-01'); iso(t) <= sampai; harian ? t.setUTCDate(t.getUTCDate() + 1) : t.setUTCMonth(t.getUTCMonth() + 1)) {
    const label = tglSaja(iso(t));
    hasil.set(iso(t).slice(0, harian ? 10 : 7), { nama: harian ? label : label.slice(2), pendek: label.split(' ')[harian ? 0 : 1], sendiri: 0, mitra: 0 });
  }
  pesanan.forEach(p => { const b = hasil.get(hari(p.selesai_pada).tanggal.slice(0, harian ? 10 : 7)); if (b) b[p.resmi ? 'sendiri' : 'mitra'] += p.resmi ? p.subtotal : p.komisi; });
  return [...hasil.values()];
}
function grafik(data) {
  const kasar = Math.max(1, ...data.map(d => d.sendiri + d.mitra)) / 4, pangkat = 10 ** Math.floor(Math.log10(kasar));
  // Jarak garis dibulatkan ke 1, 2, atau 5 agar angkanya mudah dibaca.
  const langkah = ([1, 2, 5].find(k => k * pangkat >= kasar) || 10) * pangkat, puncak = Math.ceil(kasar * 4 / langkah) * langkah, jarang = Math.ceil(data.length / 12);
  const garis = Array.from({ length: Math.round(puncak / langkah) + 1 }, (_, i) => i * langkah), persen = n => +(n / puncak * 100).toFixed(3);
  return h`<p class="legenda"><span><i class="sendiri"></i>Produk sendiri</span><span><i class="mitra"></i>Komisi mitra</span></p><div class="grafik"><div class="grafik-sumbu" aria-hidden="true">${garis.map(y => h`<span style="bottom:${persen(y)}%">${ringkas(y)}</span>`)}</div>
    <div class="grafik-bidang">${garis.map(y => h`<hr style="bottom:${persen(y)}%">`)}${data.map(d => h`<div class="grafik-batang" tabindex="0" role="img" aria-label="${d.nama}: produk sendiri ${rp(d.sendiri)}, komisi mitra ${rp(d.mitra)}" data-waktu="${d.nama}" data-sendiri="${rp(d.sendiri)}" data-mitra="${rp(d.mitra)}">${['mitra', 'sendiri'].map(j => d[j] > 0 && h`<i class="${j}" style="height:max(2px, calc(${persen(d[j])}% - 1px))"></i>`)}</div>`)}<div class="grafik-info" hidden></div></div>
    <div class="grafik-waktu" aria-hidden="true">${data.map((d, n) => h`<span>${n % jarang ? '' : d.pendek}</span>`)}</div></div>`;
}
function pasang(el, unduh) {
  el.querySelector('[data-cetak]').addEventListener('click', () => print());
  el.querySelector('[data-unduh]').addEventListener('click', unduh);
  const kotak = el.querySelector('.grafik-info');
  el.querySelectorAll('.grafik-batang').forEach(b => {
    const buka = () => {
      kotak.innerHTML = h`<p>${b.dataset.waktu}</p><p><i class="sendiri"></i><strong>${b.dataset.sendiri}</strong> produk sendiri</p><p><i class="mitra"></i><strong>${b.dataset.mitra}</strong> komisi mitra</p>`;
      kotak.hidden = false;
      const w = b.parentElement.getBoundingClientRect(), k = b.getBoundingClientRect();
      kotak.style.left = `${Math.max(0, Math.min(w.width - kotak.offsetWidth, k.left - w.left + k.width / 2 - kotak.offsetWidth / 2))}px`;
    };
    ['pointerenter', 'focus'].forEach(n => b.addEventListener(n, buka));
    ['pointerleave', 'blur'].forEach(n => b.addEventListener(n, () => { kotak.hidden = true; }));
  });
}
const muat = admin => async q => { const p = periode(q); return { ...p, ...await panggil('laporan', { p_dari: p.dari, p_sampai: p.sampai, p_admin: admin }) }; };
const waktuCsv = w => w ? `${hari(w).tanggal} ${hari(w).jam.replace('.', ':')}` : 'Belum';

export const laporanAdmin = {
  judul: 'Laporan penjualan', akun: true, dasbor: 'admin', muat: muat(true),
  isi: d => {
    const { pesanan, produk, kembali } = d, S = pesanan.filter(p => p.resmi), M = pesanan.filter(p => !p.resmi), dua = f => [jumlah(S, f), jumlah(M, f), jumlah(pesanan, f)];
    const masuk = p => p.resmi ? p.subtotal : p.komisi, [sendiri, mitra, total] = dua(masuk), perMitra = new Map();
    M.forEach(p => { const m = perMitra.get(p.id_toko) || { toko: p.toko, n: 0, unit: 0, barang: 0, komisi: 0, hak: 0, belum: 0 }; m.n++; m.unit += p.unit; m.barang += p.subtotal; m.komisi += p.komisi; m.hak += hak(p); if (!p.dicairkan_pada) m.belum += hak(p); perMitra.set(p.id_toko, m); });
    const baris = (l, a, f = x => x) => h`<tr><th scope="row">${l}</th>${a.map(x => h`<td class="n">${f(x)}</td>`)}</tr>`;
    return h`${alatPeriode('admin/laporan', d)}${!pesanan.length ? kosong : h`<dl class="angka"><div><dt>Pendapatan Techno Fit</dt><dd>${rp(total)}</dd></div><div><dt>Dari produk sendiri</dt><dd>${rp(sendiri)}</dd></div><div><dt>Dari komisi mitra</dt><dd>${rp(mitra)}</dd></div></dl>
      <section class="lembar"><h2>Pendapatan dari waktu ke waktu</h2>${grafik(perWaktu(pesanan, d.dari, d.sampai))}</section>
      <section class="lembar"><h2>Produk sendiri dan mitra</h2><div class="geser"><table data-banding><thead><tr><th></th><th class="n">Produk sendiri</th><th class="n">Mitra</th><th class="n">Total</th></tr></thead><tbody>${baris('Pesanan selesai', dua(() => 1))}${baris('Produk terjual', dua(p => p.unit))}${baris('Nilai barang', dua(p => p.subtotal), rp)}${baris('Ongkir', dua(p => p.ongkir), rp)}${baris('Hak mitra (barang + ongkir − komisi)', dua(p => p.resmi ? 0 : hak(p)), rp)}
        <tr class="jumlah-akhir"><th scope="row">Pendapatan Techno Fit</th><td class="n">${rp(sendiri)}</td><td class="n">${rp(mitra)}</td><td class="n">${rp(total)}</td></tr></tbody></table></div><p>Pendapatan belum dikurangi biaya produksi, promosi, dan biaya lain, jadi angka ini bukan laba. Ongkir tidak dihitung sebagai pendapatan.</p></section>
      <section class="lembar panjang"><h2>Per mitra</h2>${!perMitra.size ? h`<p>Belum ada penjualan mitra pada periode ini.</p>` : h`<div class="geser"><table><thead><tr><th>Mitra</th><th class="n">Pesanan</th><th class="n">Terjual</th><th class="n">Nilai barang</th><th class="n">Komisi</th><th class="n">Hak mitra</th><th class="n">Belum dicairkan</th></tr></thead><tbody>${[...perMitra.values()].sort((a, b) => b.barang - a.barang).map(m => h`<tr><td>${m.toko}</td><td class="n">${m.n}</td><td class="n">${m.unit}</td>${[m.barang, m.komisi, m.hak, m.belum].map(x => h`<td class="n">${rp(x)}</td>`)}</tr>`)}</tbody></table></div>`}</section>
      <section class="lembar panjang"><h2>Per produk</h2><div class="geser"><table><thead><tr><th>Produk</th><th>Sumber</th><th class="n">Terjual</th><th class="n">Nilai barang</th></tr></thead><tbody>${produk.map(x => h`<tr><td>${x.nama}</td><td>${x.resmi ? 'Produk sendiri' : x.toko}</td><td class="n">${x.unit}</td><td class="n">${rp(x.nilai)}</td></tr>`)}</tbody></table></div></section>`}${catatanKembali(kembali)}`;
  },
  pasang: (el, d) => pasang(el, () => unduhCsv(`laporan-techno-fit-${d.dari}-sampai-${d.sampai}`, [['Tanggal selesai', 'Kode', 'Sumber', 'Toko', 'Barang', 'Jumlah', 'Nilai barang', 'Ongkir', 'Dibayar pembeli', 'Hak mitra', 'Pendapatan Techno Fit', 'Dicairkan ke mitra'],
    ...d.pesanan.map(p => [waktuCsv(p.selesai_pada), p.kode, p.resmi ? 'Produk sendiri' : 'Mitra', p.toko, p.isi, p.unit, p.subtotal, p.ongkir, p.subtotal + p.ongkir, p.resmi ? 0 : hak(p), p.resmi ? p.subtotal : p.komisi, p.resmi ? '' : waktuCsv(p.dicairkan_pada)])])),
  aksi: { periode: async d => [`admin/laporan?dari=${d.dari}&sampai=${d.sampai}`] },
};
export const laporanMitra = {
  judul: 'Laporan penjualan', akun: true, dasbor: 'mitra', muat: muat(false),
  isi: (d, q, info) => {
    const { pesanan: P, produk } = d, bersih = rp(jumlah(P, hak));
    return h`${alatPeriode('mitra/laporan', d)}<p class="hanya-cetak">Toko: ${info.toko.nama}</p>${!P.length ? kosong : h`<dl class="angka"><div><dt>Pesanan selesai</dt><dd>${P.length}</dd></div><div><dt>Produk terjual</dt><dd>${jumlah(P, p => p.unit)}</dd></div><div><dt>Pendapatan bersih</dt><dd>${bersih}</dd></div></dl>
      <section class="lembar"><h2>Rincian pendapatan</h2><table><tbody><tr><th scope="row">Nilai barang</th><td class="n">${rp(jumlah(P, p => p.subtotal))}</td></tr><tr><th scope="row">Ongkir dari pembeli</th><td class="n">${rp(jumlah(P, p => p.ongkir))}</td></tr><tr><th scope="row">Komisi Techno Fit</th><td class="n">− ${rp(jumlah(P, p => p.komisi))}</td></tr><tr class="jumlah-akhir"><th scope="row">Pendapatan bersih</th><td class="n">${bersih}</td></tr></tbody></table><p>Belum dikurangi biaya produksi dan ongkir yang Anda bayar ke kurir.</p></section>
      <section class="lembar panjang"><h2>Per produk</h2><div class="geser"><table><thead><tr><th>Produk</th><th class="n">Terjual</th><th class="n">Nilai barang</th></tr></thead><tbody>${produk.map(x => h`<tr><td>${x.nama}</td><td class="n">${x.unit}</td><td class="n">${rp(x.nilai)}</td></tr>`)}</tbody></table></div></section>`}${catatanKembali(d.kembali)}`;
  },
  pasang: (el, d, info) => pasang(el, () => unduhCsv(`laporan-toko-${d.dari}-sampai-${d.sampai}`, [['Tanggal selesai', 'Kode', 'Barang', 'Jumlah', 'Nilai barang', 'Ongkir', 'Komisi', 'Pendapatan bersih', 'Dicairkan'],
    ...d.pesanan.map(p => [waktuCsv(p.selesai_pada), p.kode, p.isi, p.unit, p.subtotal, p.ongkir, p.komisi, hak(p), info.toko.resmi ? '' : waktuCsv(p.dicairkan_pada)])])),
  aksi: { periode: async d => [`mitra/laporan?dari=${d.dari}&sampai=${d.sampai}`] },
};
