// Dasbor mitra dan admin.
import { panggil, h, ikon, rp, cm, tgl, gambar, kelasFoto, lencana, unggah, alamatPribadi, Galat, KATEGORI } from './inti.js';
import { kecil, isianToko, simpanToko, angkaDesimal } from './toko.js';
import { laporanAdmin, laporanMitra } from './laporan.js';

// Menu dikelompokkan per tugas. Di HP setiap kelompok menjadi satu tombol di menu bawah, dan isinya menjadi tab di atas halaman.
// Isi kelompok: [alamat, nama di laptop, nama tab di HP, jumlah tugas yang menunggu].
const kelompok = (jenis, info) => { const t = info.tugas || {}; return jenis === 'admin' ? [
  ['Ringkasan', 'ringkasan', [['admin', 'Ringkasan']]],
  ['Transaksi', 'transaksi', [['admin/pembayaran', 'Pembayaran', 'Pembayaran', t.pembayaran], ['admin/pesanan', 'Semua pesanan', 'Pesanan'], ['admin/retur', 'Retur', 'Retur', t.retur]]],
  ['Produk', 'produk', [['admin/kurasi', 'Kurasi produk', 'Kurasi', t.kurasi]]],
  ['Mitra', 'toko', [['admin/mitra', 'Persetujuan toko', 'Toko', t.mitra], ['admin/pencairan', 'Pencairan mitra', 'Pencairan', t.pencairan]]],
  ['Lainnya', 'lainnya', [['admin/laporan', 'Laporan', 'Laporan'], ['admin/pengguna', 'Pengguna', 'Pengguna'], ['admin/pengaturan', 'Pengaturan', 'Pengaturan']]],
] : [
  ['Ringkasan', 'ringkasan', [['mitra', 'Ringkasan']]],
  ['Produk', 'produk', [['mitra/produk', 'Produk dan stok']]],
  ['Pesanan', 'pesanan', [['mitra/pesanan', 'Pesanan masuk', 'Pesanan', info.perlu_kirim]]],
  ['Keuangan', 'keuangan', [['mitra/pendapatan', 'Pendapatan', 'Pendapatan'], ['mitra/laporan', 'Laporan', 'Laporan']]],
  ['Toko', 'toko', [['mitra/toko', 'Profil toko']]],
]; };
const INDUK = { 'mitra/unggah': 'mitra/produk', 'mitra/edit': 'mitra/produk' };
const angkaTugas = n => n > 0 && h` <b>${n}<span class="baca"> menunggu</span></b>`;
const tautanMenu = (jalur, [k, nama, , n], teks = nama) => h`<a href="#/${k}"${k === jalur && h` aria-current="page"`}>${teks}${angkaTugas(n)}</a>`;
export const jumlahTugas = (jenis, info) => kelompok(jenis, info).flatMap(g => g[2]).reduce((s, x) => s + (x[3] || 0), 0);

/** Menu bawah di HP untuk dasbor mitra dan admin. */
export function navigasi(hal, jalur, info) {
  const kini = INDUK[jalur] || jalur;
  return h`<nav class="navigasi navigasi-dasbor" aria-label="Menu dasbor">${kelompok(hal.dasbor, info || {}).map(([nama, gambarIkon, isi]) => h`<a href="#/${isi[0][0]}"${isi.some(x => x[0] === kini) && h` aria-current="${isi[0][0] === jalur ? 'page' : 'true'}"`}>${ikon(gambarIkon)}<span>${nama}</span>${angkaTugas(isi.reduce((s, x) => s + (x[3] || 0), 0))}</a>`)}</nav>`;
}
export function kerangka(hal, jalur, judul, info, isi) {
  const kini = INDUK[jalur] || jalur, menu = kelompok(hal.dasbor, info), sub = menu.find(g => g[2].some(x => x[0] === kini))?.[2] || [];
  return h`<div class="wadah dasbor"><nav class="samping" aria-label="Menu dasbor"><p>${hal.dasbor === 'admin' ? 'Dasbor admin' : info.toko?.nama}</p>${menu.map(([nama, , daftar], i) => h`${daftar.length > 1 ? h`<small>${nama}</small>` : menu[i - 1]?.[2].length > 1 && h`<hr>`}${daftar.map(x => tautanMenu(kini, x))}`)}</nav>
    <div class="dasbor-isi">${sub.length > 1 && h`<nav class="subtab" aria-label="Bagian">${sub.map(x => tautanMenu(kini, x, x[2]))}</nav>`}<h1>${judul}</h1>${isi}</div></div>`;
}
const admin = (judul, x) => ({ judul, akun: true, dasbor: 'admin', ...x });
const mitra = (judul, x) => ({ judul, akun: true, dasbor: 'mitra', ...x });
const tolak = (id, ringkas, tombol = 'Tolak', maks = 255) => h`<details><summary>${ringkas}</summary><form class="form" data-aksi="tolak"><input type="hidden" name="id" value="${id}"><label>Alasan <input name="catatan" required maxlength="${maks}"></label><button class="tombol kecil garis">${tombol}</button></form></details>`;
const tabelUkuran = u => h`<table class="ringkas"><thead><tr><th>Ukuran</th><th>Lebar</th><th>Panjang</th><th>Stok</th></tr></thead><tbody>${u.map(x => h`<tr><td>${x.ukuran}</td><td>${cm(x.lebar)} cm</td><td>${cm(x.panjang)} cm</td><td>${x.stok}</td></tr>`)}</tbody></table>`;
const lencanaToko = s => lencana(s === 'menunggu' ? 'diajukan' : s);

const formProduk = judul => mitra(judul, {
  muat: async q => { if (!q.id) return null; const [p] = await panggil('mitra_produk', { p_id: parseInt(q.id, 10) || 0 }); if (!p) throw new Galat('Produk ini bukan milik toko Anda.'); return p; },
  isi: (p, q, info) => h`${!info.toko.resmi && h`<p>Setiap produk baru atau yang diedit diperiksa admin sebelum tayang. Mengubah stok tidak perlu diperiksa.</p>`}<form class="form" data-aksi="simpan">
    <label>Foto produk <small>PNG atau WebP tanpa latar paling menonjol. JPG juga bisa${p && '. Kosongkan jika tidak diganti'}</small><input type="file" name="gambar" accept="image/jpeg,image/png,image/webp"${!p && h` required`} data-pratinjau></label>
    <label>Nama produk <input name="nama" required maxlength="120" value="${p?.nama}"></label><div class="jajar"><label>Kategori <select name="kategori">${KATEGORI.map(k => h`<option${k === p?.kategori && h` selected`}>${k}</option>`)}</select></label><label>Harga (Rp) <input type="number" name="harga" required min="1000" max="50000000" value="${p?.harga}"></label></div>
    <label>Bahan <input name="bahan" required maxlength="150" value="${p?.bahan}"></label><label>Deskripsi <textarea name="deskripsi" required maxlength="2000" rows="4">${p?.deskripsi}</textarea></label>
    <fieldset><legend>Size chart dan stok</legend><p>Dalam cm, diukur saat dibentangkan. Kosongkan nama ukuran yang tidak dijual.</p><table class="isian" data-ukuran><thead><tr><th>Ukuran</th><th>Lebar</th><th>Panjang</th><th>Stok</th></tr></thead><tbody>${(p?.ukuran || ['S', 'M', 'L', 'XL'].map(ukuran => ({ ukuran }))).map(u => h`<tr><td><input name="ukuran" aria-label="Ukuran" maxlength="10" value="${u.ukuran}"></td>
      <td><input name="lebar" aria-label="Lebar" inputmode="decimal" value="${u.lebar != null && cm(u.lebar)}"></td><td><input name="panjang" aria-label="Panjang" inputmode="decimal" value="${u.panjang != null && cm(u.panjang)}"></td><td><input name="stok" aria-label="Stok" inputmode="numeric" value="${u.stok}"></td></tr>`)}</tbody></table><button type="button" class="tautan" data-tambah-ukuran>Tambah ukuran</button></fieldset>
    <button class="tombol">${p ? 'Simpan produk' : 'Unggah produk'}</button></form>`,
  pasang: el => el.querySelector('[data-tambah-ukuran]').addEventListener('click', () => { const t = el.querySelector('[data-ukuran] tbody'), b = t.lastElementChild.cloneNode(true); b.querySelectorAll('input').forEach(i => { i.value = ''; }); t.append(b); b.querySelector('input').focus(); }),
  aksi: {
    simpan: async (d, { f, data }) => {
      const kolom = k => f.getAll(k), ukuran = kolom('ukuran').map((u, i) => ({ ukuran: u.trim(), lebar: angkaDesimal(kolom('lebar')[i]), panjang: angkaDesimal(kolom('panjang')[i]), stok: parseInt(kolom('stok')[i], 10) || 0 })).filter(u => u.ukuran);
      if (!ukuran.length) throw new Galat('Isi minimal satu ukuran.');
      if (ukuran.some(u => !(u.lebar > 0) || !(u.panjang > 0))) throw new Galat('Isi lebar dan panjang setiap ukuran dalam cm.');
      const file = d.gambar?.size ? await unggah(d.gambar, 'produk') : '';
      const status = await panggil('simpan_produk', { p_id: data?.id ?? null, p_nama: d.nama, p_kategori: d.kategori, p_deskripsi: d.deskripsi, p_bahan: d.bahan, p_harga: parseInt(d.harga, 10), p_gambar: file, p_ukuran: ukuran });
      return ['mitra/produk', status === 'tayang' ? 'Produk tersimpan dan sudah tayang.' : 'Produk tersimpan dan menunggu kurasi admin.'];
    },
  },
});

export const halaman = {
  mitra: mitra('Ringkasan', {
    muat: () => panggil('mitra_ringkasan'),
    isi: s => h`${s.status === 'menunggu' ? h`<p class="galat info">Toko Anda sedang diperiksa admin. Produk bisa diunggah sekarang dan akan tayang setelah toko serta produknya disetujui.</p>` : s.status === 'ditolak' && h`<p class="galat">Toko ditolak: ${s.catatan}. Perbaiki di <a href="#/mitra/toko">Profil toko</a>, lalu simpan untuk mengajukan ulang.</p>`}
      <dl class="angka"><div><dt>Perlu dikirim</dt><dd>${s.perlu}</dd></div><div><dt>Sedang dikirim</dt><dd>${s.jalan}</dd></div><div><dt>Pendapatan bersih</dt><dd>${rp(s.bersih)}</dd></div></dl><div class="aksi"><a class="tombol" href="#/mitra/unggah">Unggah produk</a><a class="tombol garis" href="#/mitra/pesanan">Lihat pesanan masuk</a></div>
      <h2>Stok menipis</h2>${!s.tipis.length ? h`<p>Semua produk yang tayang punya stok 4 atau lebih.</p>` : h`<ul class="daftar">${s.tipis.map(x => h`<li><a href="#/mitra/produk"><span>${x.nama}</span><span>Ukuran ${x.ukuran}</span><strong>${x.stok} tersisa</strong></a></li>`)}</ul>`}`,
  }),
  'mitra/produk': mitra('Produk dan stok', {
    muat: () => panggil('mitra_produk'),
    isi: d => h`<a class="tombol" href="#/mitra/unggah">Unggah produk</a>${!d.length && h`<p>Belum ada produk. Unggah yang pertama.</p>`}<ul class="barang besar">${d.map(p => h`<li>${kecil(p.gambar)}<div><a href="#/produk?id=${p.id}"><strong>${p.nama}</strong></a><span>${rp(p.harga)}, ${p.kategori}</span><span>${lencana(p.status)}</span>${p.status === 'ditolak' && h`<span class="merah">Catatan admin: ${p.catatan}</span>`}
      <form class="stok" data-aksi="stok"><input type="hidden" name="id" value="${p.id}">${p.ukuran.map(u => h`<label>${u.ukuran} <input type="number" min="0" max="99999" name="stok-${u.id}" value="${u.stok}"></label>`)}<button class="tombol kecil garis">Simpan stok</button></form></div>
      <div class="aksi-tegak"><a href="#/mitra/edit?id=${p.id}">Edit</a><form data-aksi="arsip"><input type="hidden" name="id" value="${p.id}"><button class="tautan">${p.status === 'arsip' ? 'Jual lagi' : 'Arsipkan'}</button></form></div></li>`)}</ul>`,
    aksi: {
      stok: async d => { await panggil('simpan_stok', { p_id: +d.id, p_stok: Object.entries(d).filter(([k, v]) => k.startsWith('stok-') && v !== '').map(([k, v]) => ({ id: +k.slice(5), stok: parseInt(v, 10) || 0 })) }); return [null, 'Stok tersimpan.']; },
      arsip: async d => [null, await panggil('arsip_produk', { p_id: +d.id }) === 'arsip' ? 'Produk diarsipkan dan tidak dijual lagi.' : 'Produk diajukan kembali.'],
    },
  }),
  'mitra/unggah': formProduk('Unggah produk'),
  'mitra/edit': formProduk('Edit produk'),
  'mitra/pesanan': mitra('Pesanan masuk', {
    muat: async () => { const d = await panggil('mitra_pesanan'); return { d, foto: await alamatPribadi(d.map(p => p.foto).filter(Boolean)) }; },
    isi: ({ d, foto }) => h`${!d.length && h`<p>Belum ada pesanan. Pesanan muncul di sini setelah pembayarannya disetujui admin.</p>`}${d.map(p => h`<section class="paket"><h2>${p.kode}</h2><p>${lencana(p.status)} Dibayar ${tgl(p.dibayar_pada)}</p><div class="dua-sama"><ul class="barang">${p.barang.map(i => h`<li>${kecil(i.gambar)}<div><strong>${i.nama}</strong><span>Ukuran ${i.ukuran}</span><span>Jumlah ${i.jumlah}</span></div></li>`)}</ul><p class="alamat baris"><strong>${p.penerima}</strong><br>${p.telepon}<br>${p.alamat}</p></div>
      ${p.status === 'diproses' ? h`<form class="jajar" data-aksi="kirim"><input type="hidden" name="id" value="${p.id}"><label>Kurir <input name="kurir" required maxlength="50"></label><label>Nomor resi <input name="resi" required maxlength="60"></label><button class="tombol">Tandai dikirim</button></form>` : p.resi && h`<p>${p.kurir}, resi <strong>${p.resi}</strong></p>`}
      ${p.retur && h`<div class="info-retur"><p><strong>Retur</strong> ${lencana(p.retur)}</p><p>${p.alasan}. ${p.rincian}</p><p><a href="${foto[p.foto]}" target="_blank" rel="noopener">Lihat foto</a>${p.resi_balik && `, resi balik ${p.resi_balik}`}</p></div>`}</section>`)}`,
    aksi: { kirim: async d => { await panggil('kirim_pesanan', { p_id: +d.id, p_kurir: d.kurir, p_resi: d.resi }); return [null, 'Pesanan ditandai dikirim. Pembeli bisa melihat resinya.']; } },
  }),
  'mitra/pendapatan': mitra('Pendapatan', {
    muat: () => panggil('mitra_pendapatan'),
    isi: d => { const bersih = p => p.subtotal + p.ongkir - p.komisi, jml = b => b.reduce((s, p) => s + bersih(p), 0);
      return h`${d.resmi ? h`<p>Toko resmi tidak dipotong komisi. Uangnya langsung masuk ke rekening Techno Fit.</p>` : h`<dl class="angka"><div><dt>Menunggu pencairan</dt><dd>${rp(jml(d.baris.filter(p => !p.dicairkan_pada)))}</dd></div><div><dt>Sudah dicairkan</dt><dd>${rp(jml(d.baris.filter(p => p.dicairkan_pada)))}</dd></div></dl><p>Dana dicairkan ke ${d.bank} setelah pesanan selesai.</p>`}
        ${!d.baris.length ? h`<p>Belum ada pesanan yang selesai.</p>` : h`<div class="geser"><table><thead><tr><th>Pesanan</th><th>Selesai</th><th>Barang</th><th>Ongkir</th><th>Komisi</th><th>Bersih</th>${!d.resmi && h`<th>Dicairkan</th>`}</tr></thead><tbody>${d.baris.map(p => h`<tr><td>${p.kode}</td><td>${tgl(p.selesai_pada, false)}</td><td>${rp(p.subtotal)}</td><td>${rp(p.ongkir)}</td><td>${rp(p.komisi)}</td><td><strong>${rp(bersih(p))}</strong></td>${!d.resmi && h`<td>${p.dicairkan_pada ? tgl(p.dicairkan_pada, false) : 'Belum'}</td>`}</tr>`)}</tbody></table></div>`}`; },
  }),
  'mitra/laporan': laporanMitra,
  'mitra/toko': mitra('Profil toko', {
    muat: () => panggil('mitra_toko'), isi: t => h`<p>${lencanaToko(t.status)}</p><form class="form" data-aksi="simpan">${isianToko(t)}<button class="tombol">Simpan profil</button></form>`,
    aksi: { simpan: async d => { await simpanToko(d); return [null, 'Profil toko tersimpan.']; } },
  }),

  admin: admin('Ringkasan', {
    muat: () => panggil('admin_ringkasan'),
    isi: (s, q, { tugas: t }) => { const daftar = [['pembayaran', 'pembayaran perlu diperiksa'], ['mitra', 'toko menunggu persetujuan'], ['kurasi', 'produk menunggu kurasi'], ['retur', 'retur perlu ditangani'], ['pencairan', 'mitra menunggu pencairan']].filter(([k]) => t[k] > 0);
      return h`${!s.rekening && h`<p class="galat info">Isi rekening penerima pembayaran di <a href="#/admin/pengaturan">Pengaturan</a>. Sebelum itu, pembeli belum bisa membuat pesanan.</p>`}${daftar.length ? h`<ul class="tugas">${daftar.map(([k, l]) => h`<li><a href="#/admin/${k}"><b>${t[k]}</b> ${l}</a></li>`)}</ul>` : h`<p>Tidak ada yang menunggu tindakan Anda.</p>`}
        <h2>Bulan ini</h2><dl class="angka"><div><dt>Pesanan selesai</dt><dd>${s.n}</dd></div><div><dt>Nilai barang terjual</dt><dd>${rp(s.barang)}</dd></div><div><dt>Penjualan toko resmi</dt><dd>${rp(s.sendiri)}</dd></div><div><dt>Komisi dari mitra</dt><dd>${rp(s.komisi)}</dd></div></dl>
        <h2>Produk terlaris</h2>${!s.laku.length ? h`<p>Belum ada pesanan yang selesai.</p>` : h`<div class="geser"><table><thead><tr><th>Produk</th><th>Toko</th><th>Terjual</th><th>Nilai</th></tr></thead><tbody>${s.laku.map(x => h`<tr><td>${x.nama}</td><td>${x.toko}</td><td>${x.n}</td><td>${rp(x.uang)}</td></tr>`)}</tbody></table></div>`}`; },
  }),
  'admin/pembayaran': admin('Pembayaran', {
    muat: async () => { const d = await panggil('admin_pembayaran'); return { ...d, foto: await alamatPribadi(d.daftar.map(t => t.bukti)) }; },
    isi: d => h`<p>Cocokkan bukti dengan mutasi rekening ${d.bank} sebelum menerima.</p>${!d.daftar.length && h`<p>Tidak ada pembayaran yang menunggu.</p>`}${d.daftar.map(t => h`<section class="paket periksa"><a href="${d.foto[t.bukti]}" target="_blank" rel="noopener"><img src="${d.foto[t.bukti]}" alt="Bukti transfer ${t.kode}"></a><div><h2>${rp(t.total)}</h2><p>${t.kode}, ${t.nama}<br>${tgl(t.dibuat)}</p>
      <form data-aksi="terima"><input type="hidden" name="id" value="${t.id}"><button class="tombol">Terima pembayaran</button></form>${tolak(t.id, 'Tolak bukti ini', 'Tolak', 200)}</div></section>`)}`,
    aksi: {
      terima: async d => { await panggil('periksa_pembayaran', { p_id: +d.id, p_terima: true }); return [null, 'Pembayaran diterima. Pesanan diteruskan ke toko.']; },
      tolak: async d => { await panggil('periksa_pembayaran', { p_id: +d.id, p_terima: false, p_catatan: d.catatan }); return [null, 'Bukti ditolak. Pembeli diminta mengunggah ulang.', 'info']; },
    },
  }),
  'admin/kurasi': admin('Kurasi produk', {
    muat: () => panggil('admin_kurasi'),
    isi: d => h`<p>Periksa foto, bahan, dan kelengkapan size chart sebelum meloloskan produk.</p>${!d.length && h`<p>Tidak ada produk yang menunggu kurasi.</p>`}${d.map(p => h`<section class="paket periksa"><img class="${kelasFoto(p.gambar)}" src="${gambar(p.gambar)}" alt="${p.nama}"><div><h2>${p.nama}</h2><p>${p.toko}, ${p.kategori}, ${rp(p.harga)}</p>${p.status_toko !== 'disetujui' && h`<p class="merah">Tokonya belum disetujui, jadi produk belum tampil sampai tokonya disetujui di menu Mitra.</p>`}
      <p class="baris">${p.deskripsi}</p><p><strong>Bahan:</strong> ${p.bahan}</p>${tabelUkuran(p.ukuran)}<form data-aksi="terima"><input type="hidden" name="id" value="${p.id}"><button class="tombol">Loloskan produk</button></form>${tolak(p.id, 'Tolak produk ini')}</div></section>`)}`,
    aksi: {
      terima: async d => { await panggil('kurasi_produk', { p_id: +d.id, p_terima: true }); return [null, 'Produk lolos kurasi.']; },
      tolak: async d => { await panggil('kurasi_produk', { p_id: +d.id, p_terima: false, p_catatan: d.catatan }); return [null, 'Produk ditolak. Mitra bisa memperbaikinya.']; },
    },
  }),
  'admin/mitra': admin('Mitra', {
    muat: () => panggil('admin_mitra'),
    isi: d => h`${!d.length && h`<p>Belum ada mitra yang mendaftar. Pendaftaran ada di Akun, lalu “Jadi mitra”.</p>`}${d.map(t => h`<section class="paket"><h2>${t.nama}</h2><p>${lencanaToko(t.status)} ${t.n} produk tayang</p><p class="baris">${t.deskripsi}</p><p>${t.orang}, ${t.telepon}, ${t.email}<br>${t.alamat}</p><div class="aksi">${t.status !== 'disetujui' && h`<form data-aksi="terima"><input type="hidden" name="id" value="${t.id}"><button class="tombol">Setujui toko</button></form>`}${t.status !== 'ditolak' && tolak(t.id, t.status === 'menunggu' ? 'Tolak' : 'Hentikan toko', 'Kirim')}</div></section>`)}`,
    aksi: {
      terima: async d => { await panggil('atur_mitra', { p_id: +d.id, p_terima: true }); return [null, 'Toko disetujui.']; },
      tolak: async d => { await panggil('atur_mitra', { p_id: +d.id, p_terima: false, p_catatan: d.catatan }); return [null, 'Toko ditolak. Produknya tidak tampil.', 'info']; },
    },
  }),
  'admin/pesanan': admin('Semua pesanan', {
    muat: () => panggil('admin_pesanan'),
    isi: d => !d.length ? h`<p>Belum ada pesanan.</p>` : h`<div class="geser"><table><thead><tr><th>Pesanan</th><th>Pembeli</th><th>Toko</th><th>Nilai</th><th>Komisi</th><th>Status</th><th></th></tr></thead><tbody>${d.map(p => h`<tr><td>${p.kode}<br><small>${tgl(p.dibuat)}</small></td><td>${p.penerima}<br><small>${p.telepon}</small></td><td>${p.toko}</td><td>${rp(p.subtotal + p.ongkir)}</td><td>${rp(p.komisi)}</td><td>${lencana(p.status)}</td>
      <td>${p.status === 'diproses' && h`<form data-aksi="kembali" data-yakin="Batalkan pesanan ini? Transfer dulu ${rp(p.subtotal + p.ongkir)} kembali ke pembeli."><input type="hidden" name="id" value="${p.id}"><button class="tautan">Batalkan dan kembalikan dana</button></form>`}</td></tr>`)}</tbody></table></div>`,
    aksi: { kembali: async d => { await panggil('kembalikan_dana', { p_id: +d.id }); return [null, 'Pesanan dibatalkan dan stoknya kembali.', 'info']; } },
  }),
  'admin/retur': admin('Retur', {
    muat: async () => { const d = await panggil('admin_retur'); return { d, foto: await alamatPribadi(d.map(r => r.foto)) }; },
    isi: ({ d, foto }) => h`${!d.length && h`<p>Belum ada pengajuan retur.</p>`}${d.map(r => h`<section class="paket periksa"><a href="${foto[r.foto]}" target="_blank" rel="noopener"><img src="${foto[r.foto]}" alt="Foto barang retur"></a><div><h2>${r.alasan}</h2><p>${lencana(r.status)} ${r.kode}, ${r.toko}</p><p class="baris">${r.rincian}</p><p>${r.penerima}, ${r.telepon}<br>Dana: <strong>${rp(r.subtotal)}</strong> ke ${r.rekening}</p>${r.resi_balik && h`<p>Resi balik: ${r.resi_balik}</p>`}
      ${r.status === 'diajukan' ? h`<form class="form" data-aksi="jawab"><input type="hidden" name="id" value="${r.id}"><label>Pesan untuk pembeli <small>Wajib diisi jika ditolak</small><input name="tanggapan" maxlength="255"></label><div class="aksi"><button class="tombol" name="aksi" value="setuju">Setujui retur</button><button class="tombol garis" name="aksi" value="tolak">Tolak</button></div></form>`
      : r.status === 'dikirim_balik' && h`<form data-aksi="jawab" data-yakin="Barang sudah diterima toko dan dana sudah ditransfer?"><input type="hidden" name="id" value="${r.id}"><button class="tombol" name="aksi" value="selesai">Dana sudah dikembalikan</button></form>`}</div></section>`)}`,
    aksi: { jawab: async d => { await panggil('tangani_retur', { p_id: +d.id, p_aksi: d.aksi, p_tanggapan: d.tanggapan || '' }); return { setuju: [null, 'Retur disetujui. Pembeli diminta mengirim barangnya.', 'info'], tolak: [null, 'Retur ditolak.', 'info'], selesai: [null, 'Retur selesai. Toko mengisi ulang stok jika barangnya layak jual.'] }[d.aksi]; } },
  }),
  'admin/pencairan': admin('Pencairan mitra', {
    muat: () => panggil('admin_pencairan'),
    isi: d => h`<p>Transfer dana dari pesanan yang sudah selesai, lalu tandai di sini.</p>${!d.length && h`<p>Tidak ada dana yang menunggu pencairan.</p>`}${d.map(k => h`<section class="paket"><h2>${rp(k.barang + k.ongkir - k.komisi)}</h2><p><strong>${k.nama}</strong>, ${k.n} pesanan<br>${k.bank_nama} ${k.bank_nomor} a.n. ${k.bank_pemilik}</p><p>Barang ${rp(k.barang)} + ongkir ${rp(k.ongkir)} − komisi ${rp(k.komisi)}</p>
      <form data-aksi="cair" data-yakin="Dana sudah ditransfer ke ${k.nama}?"><input type="hidden" name="toko" value="${k.id}"><input type="hidden" name="pesanan" value="${k.pesanan.join(',')}"><button class="tombol">Sudah ditransfer</button></form></section>`)}`,
    aksi: { cair: async d => [null, `${await panggil('cairkan', { p_toko: +d.toko, p_pesanan: d.pesanan.split(',').map(Number) })} pesanan ditandai sudah dicairkan.`] },
  }),
  'admin/laporan': laporanAdmin,
  'admin/pengguna': admin('Pengguna', {
    muat: () => panggil('admin_pengguna'),
    isi: d => h`<div class="geser"><table><thead><tr><th>Nama</th><th>Kontak</th><th>Peran</th><th>Bergabung</th><th></th></tr></thead><tbody>${d.map(u => h`<tr><td>${u.nama}${!u.aktif && h` <span class="merah">(nonaktif)</span>`}</td><td>${u.email}<br><small>${u.telepon}</small></td><td>${u.peran[0].toUpperCase() + u.peran.slice(1)}</td><td>${tgl(u.dibuat, false)}</td><td>${u.peran !== 'admin' && h`<form data-aksi="atur" data-yakin="Lanjutkan?"><input type="hidden" name="id" value="${u.id}"><input type="hidden" name="email" value="${u.email}">
      <button class="tautan" name="apa" value="sandi" data-yakin="Buat sandi baru untuk ${u.nama}? Akun itu dikeluarkan dari semua perangkat.">Buat sandi baru</button> <button class="tautan" name="apa" value="${u.aktif ? 'mati' : 'nyala'}" data-yakin="${u.aktif ? 'Nonaktifkan' : 'Aktifkan'} akun ${u.nama}?">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button></form>`}</td></tr>`)}</tbody></table></div>`,
    aksi: {
      atur: async d => {
        if (d.apa === 'sandi') return [null, `Sandi baru ${d.email}: ${await panggil('sandi_baru', { p_id: d.id })}. Kirim ke pemilik akun dan minta menggantinya.`, 'info'];
        await panggil('atur_pengguna', { p_id: d.id, p_aktif: d.apa === 'nyala' });
        return [null, d.apa === 'nyala' ? 'Akun aktif kembali.' : 'Akun dinonaktifkan.', 'info'];
      },
    },
  }),
  'admin/pengaturan': admin('Pengaturan', {
    muat: () => panggil('admin_pengaturan'),
    isi: s => h`<form class="form" data-aksi="simpan">${Object.entries({ bank_nama: 'Bank atau e-wallet', bank_nomor: 'Nomor rekening', bank_pemilik: 'Atas nama', kontak: 'WhatsApp bantuan' }).map(([k, l]) => h`<label>${l} <input name="${k}" required maxlength="100" value="${s[k]}"></label>`)}
      ${Object.entries({ komisi: 'Komisi mitra (%)', ongkir_semarang: 'Ongkir Kota Semarang (Rp)', ongkir_jawa: 'Ongkir Pulau Jawa (Rp)', ongkir_luar: 'Ongkir luar Jawa (Rp)' }).map(([k, l]) => h`<label>${l} <input type="number" name="${k}" required min="0" max="${k === 'komisi' ? 100 : 1000000}" value="${s[k]}"></label>`)}<button class="tombol">Simpan pengaturan</button></form>`,
    aksi: { simpan: async d => { await panggil('simpan_pengaturan', { p: d }); return [null, 'Pengaturan tersimpan. Komisi dan ongkir baru berlaku untuk pesanan berikutnya.']; } },
  }),
};
