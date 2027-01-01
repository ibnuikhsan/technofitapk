// Halaman pembeli: beranda, katalog, produk, keranjang, pesanan, akun, dan cara instal.
import { sb, panggil, h, ikon, rp, cm, tgl, bintang, gambar, tanpaLatar, kelasFoto, lencana, unggah, galatAkun, Galat, KATEGORI, WILAYAH, ALASAN_RETUR } from './inti.js';
import { kabar, terbang, pasangPanggung, pasangPutar } from './gerak.js';
import { pergi, ambilTujuan, terpasang } from './app.js';
import { jumlahTugas } from './dasbor.js';
import { saklar } from './tema.js';

const kartu = p => h`<a class="kartu" href="#/produk?id=${p.id}"><span class="kartu-foto ${kelasFoto(p.gambar)}"><img src="${gambar(p.gambar)}" alt="" loading="lazy">${p.stok < 1 && h`<em>Habis</em>`}</span>
  <strong>${p.nama}</strong><span class="kartu-toko">${p.toko}</span><span class="kartu-bawah"><span class="harga">${rp(p.harga)}</span><i>${ikon('kanan')}</i></span></a>`;
export const kecil = g => h`<img class="kecil ${kelasFoto(g)}" src="${gambar(g)}" alt="">`;
const menuKategori = (kini, semua) => h`<nav class="kategori" aria-label="Kategori">${semua && h`<a href="#/katalog"${!kini && h` aria-current="true"`}><span>${ikon('katalog')}</span>Semua</a>`}${KATEGORI.map(k => h`<a href="#/katalog?kategori=${k}"${k === kini && h` aria-current="true"`}><span>${ikon(k)}</span>${k}</a>`)}</nav>`;
const pasangTombolTema = el => el.querySelector('.baris-tema').append(saklar(true));
const URUTAN = { baru: 'Terbaru', murah: 'Harga terendah', mahal: 'Harga tertinggi' };
const pilihSaring = (nama, kini, daftar) => h`<div class="pilihan">${daftar.map(([v, l]) => h`<label><input type="radio" name="${nama}" value="${v}"${v === kini && h` checked`}><span>${l}</span></label>`)}</div>`;
const angkaDesimal = v => parseFloat(String(v).replace(',', '.'));

export const belumSambung = () => h`<div class="wadah sempit bagian"><h1>Sambungkan database dulu</h1><p>Tampilan Techno Fit sudah terpasang. Sekarang isi <strong>konfig.js</strong> dengan Project URL dan Publishable key dari Supabase. Langkahnya ada di README.md.</p></div>`;
export const belumSkema = () => h`<div class="wadah sempit bagian"><h1>Satu langkah lagi</h1><p>Database sudah tersambung, tetapi tabelnya belum dibuat. Buka <strong>Supabase > SQL Editor</strong>, tempel isi file <strong>database/skema.sql</strong>, lalu tekan <strong>Run</strong>.</p><button type="button" class="tombol" data-ulang>Sudah, muat ulang</button></div>`;
const belumAdmin = saya => { const perintah = `select jadikan_admin('${(saya?.email || 'email-anda@contoh.com').replaceAll("'", "''")}');`;
  return h`<section class="wadah bagian"><div class="kotak"><h2>Belum ada admin</h2>${saya ? h`<p>Jalankan perintah ini sekali di <strong>Supabase > SQL Editor</strong>. Akun Anda menjadi admin, dan 6 produk awal langsung terisi.</p><p><code>${perintah}</code></p><div class="aksi"><button type="button" class="tombol" data-salin="${perintah}">Salin perintah</button><button type="button" class="tombol garis" data-ulang>Sudah dijalankan</button></div>`
    : h`<p>Buat akun pertama untuk Anda sendiri. Setelah itu, halaman ini menunjukkan cara menjadikannya admin.</p><a class="tombol" href="#/daftar">Buat akun pertama</a>`}</div></section>`; };

// ---------- Instal ----------
let ajakan = null;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); ajakan = ev; document.querySelectorAll('[data-pasang-app]').forEach(b => { b.hidden = false; }); });
addEventListener('appinstalled', () => { ajakan = null; const p = document.querySelector('[data-instal-teks]'); if (p) { p.textContent = 'Techno Fit sudah terpasang di perangkat ini.'; document.querySelector('[data-pasang-app]').hidden = true; } });
const CARA = {
  android: ['Android', [h`Buka alamat ini di <strong>Chrome</strong>.`, h`Tekan <strong>Instal sekarang</strong> di atas. Jika tombolnya tidak muncul, buka menu titik tiga di Chrome.`, h`Pilih <strong>Tambahkan ke layar utama</strong>, lalu <strong>Instal</strong>.`]],
  iphone: ['iPhone dan iPad', [h`Buka alamat ini di <strong>Safari</strong>.`, h`Tekan tombol <strong>Bagikan</strong> (kotak dengan panah ke atas). Jika tidak terlihat, buka menu titik tiga dulu.`, h`Geser ke bawah, lalu pilih <strong>Tambah ke Layar Utama</strong>. Jika ada pilihan <strong>Buka sebagai App Web</strong>, biarkan menyala.`, h`Tekan <strong>Tambah</strong>.`]],
  mac: ['MacBook', [h`Di <strong>Safari</strong> (macOS Sonoma atau lebih baru): buka menu <strong>File</strong>, lalu pilih <strong>Tambahkan ke Dock</strong>.`, h`Di <strong>Chrome</strong>: tekan <strong>Instal sekarang</strong> di atas, atau ikon instal di ujung kanan kolom alamat.`]],
  windows: ['Laptop Windows', [h`Buka alamat ini di <strong>Chrome</strong> atau <strong>Edge</strong>.`, h`Tekan <strong>Instal sekarang</strong> di atas, atau ikon instal di ujung kanan kolom alamat.`, h`Techno Fit muncul di menu Start dan bisa disematkan ke taskbar.`]],
};
const perangkat = () => { const ua = navigator.userAgent; return /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : /mac/i.test(ua) ? 'mac' : 'windows'; };

export const halaman = {
  '': {
    judul: 'Techno Fit', muat: () => panggil('beranda'),
    isi: ({ baru, brand }, q, info) => {
      // Panggung utama memakai produk bergambar tanpa latar agar bisa menonjol keluar dari kartu.
      const pilihan = baru.filter(p => tanpaLatar(p.gambar) && p.stok > 0).sort((a, b) => (b.kategori === 'Hoodie') - (a.kategori === 'Hoodie')).slice(0, 6);
      return h`${!info.siap && belumAdmin(info.saya)}<section class="wadah pembuka"><div class="panggung" data-panggung aria-roledescription="korsel" aria-label="Produk pilihan"><h1>Wear your better self</h1>
        ${!pilihan.length && h`<div class="slaid aktif"><div class="slaid-teks"><p><span>Streetwear orisinal dan brand lokal rintisan.</span></p><a class="tombol terang" href="#/katalog">Lihat katalog</a></div></div>`}
        ${pilihan.map((p, n) => h`<div class="slaid${!n && ' aktif'}"${n > 0 && h` inert`}><img src="${gambar(p.gambar)}" alt=""><div class="slaid-teks"><p><strong>${p.nama}</strong><span>${rp(p.harga)}</span></p><a class="tombol terang" href="#/produk?id=${p.id}">Lihat produk</a></div></div>`)}
        ${pilihan.length > 1 && h`<div class="kendali"><button type="button" aria-label="Produk sebelumnya" data-geser="-1">${ikon('kiri')}</button><span>${pilihan.map((p, n) => h`<i${!n && h` class="aktif"`}></i>`)}</span><button type="button" aria-label="Produk berikutnya" data-geser="1">${ikon('kanan')}</button></div>`}</div>${menuKategori()}</section>
      <section class="wadah bagian"><div class="judul-baris"><h2>Baru masuk</h2><a class="tombol garis kecil" href="#/katalog">Lihat semua</a></div>${!baru.length && h`<p>Belum ada produk yang tayang.</p>`}<div class="kisi">${baru.slice(0, 8).map(kartu)}</div></section>
      ${!terpasang() && h`<section class="wadah bagian"><div class="kotak ajakan"><img src="img/ikon.svg" alt="" width="64" height="64"><div><h2>Pasang Techno Fit di perangkat Anda</h2><p>Bisa di Android, iPhone, MacBook, dan laptop Windows.</p></div><a class="tombol" href="#/instal">Instal aplikasi</a></div></section>`}
      <section class="wadah bagian dua-sisi"><div class="kotak"><h2>Brand di Techno Fit</h2><ul class="brand">${brand.map(b => h`<li><a href="#/toko?id=${b.id}"><b aria-hidden="true">${[...b.nama][0].toUpperCase()}</b><span><strong>${b.nama}</strong><small>${b.n} produk</small></span>${ikon('kanan')}</a></li>`)}</ul></div>
        <div class="kotak gelap"><h2>Punya brand sendiri?</h2><p>Unggah produk Anda dan jual di sini. Komisi ${info.komisi}% hanya dipotong saat produk terjual.</p><a class="tombol terang" href="#/${info.toko ? 'mitra' : 'jadi-mitra'}">${info.toko ? 'Buka toko saya' : 'Daftar jadi mitra'}</a></div></section>`;
    },
    pasang: el => pasangPanggung(el.querySelector('[data-panggung]')),
  },
  katalog: {
    judul: (d, q) => q.kategori || 'Katalog',
    muat: q => panggil('katalog', { p_cari: q.cari || '', p_kategori: q.kategori || '', p_ukuran: q.ukuran || '', p_urut: q.urut || 'baru', p_hal: parseInt(q.hal, 10) || 1 }),
    isi: ({ produk, lanjut, ukuran }, q) => {
      const hal = Math.max(1, parseInt(q.hal, 10) || 1), ke = n => '#/katalog?' + new URLSearchParams({ ...q, hal: n });
      const urut = URUTAN[q.urut] ? q.urut : 'baru', aktif = [q.ukuran && `Ukuran ${q.ukuran}`, urut !== 'baru' && URUTAN[urut]].filter(Boolean);
      return h`<div class="wadah bagian"><div class="judul-baris"><h1>${q.cari ? `Hasil untuk “${q.cari}”` : q.kategori || 'Katalog'}</h1><button type="button" class="tombol garis kecil tombol-saring" data-buka-saring aria-haspopup="dialog">${ikon('saring')}Filter${aktif.length > 0 && h` <b>${aktif.length}<span class="baca"> aktif</span></b>`}</button></div>${menuKategori(q.kategori, true)}
        ${aktif.length > 0 && h`<p class="saring-aktif">${aktif.join(', ')} <button type="button" class="tautan" data-hapus-saring>Hapus filter</button></p>`}
        <dialog class="saring" aria-label="Filter"><form><fieldset><legend>Ukuran tersedia</legend>${pilihSaring('ukuran', q.ukuran || '', [['', 'Semua'], ...ukuran.map(u => [u, u])])}</fieldset><fieldset><legend>Urutkan</legend>${pilihSaring('urut', urut, Object.entries(URUTAN))}</fieldset>
          <div class="aksi"><button class="tombol">Tampilkan produk</button><button type="button" class="tombol garis" data-tutup-saring>Batal</button></div></form></dialog>
        ${produk.length ? h`<div class="kisi">${produk.map(kartu)}</div>` : h`<div class="kosong"><p>Tidak ada produk yang cocok.</p><a class="tombol" href="#/katalog">Tampilkan semua produk</a></div>`}
        ${(hal > 1 || lanjut) && h`<nav class="halaman" aria-label="Halaman">${hal > 1 && h`<a href="${ke(hal - 1)}">Sebelumnya</a>`}${lanjut && h`<a href="${ke(hal + 1)}">Berikutnya</a>`}</nav>`}</div>`;
    },
    pasang: (el, d, info, q) => {
      const kotak = el.querySelector('dialog.saring'), ke = ({ ukuran, urut }) => pergi('katalog?' + new URLSearchParams(Object.entries({ cari: q.cari, kategori: q.kategori, ukuran, urut: urut === 'baru' ? '' : urut }).filter(([, v]) => v)));
      el.querySelector('[data-buka-saring]').addEventListener('click', () => { kotak.querySelector('form').reset(); kotak.showModal(); });
      el.querySelector('[data-hapus-saring]')?.addEventListener('click', () => ke({}));
      kotak.addEventListener('click', ev => { if (ev.target === kotak || ev.target.closest('[data-tutup-saring]')) kotak.close(); });
      kotak.addEventListener('submit', ev => { const d = Object.fromEntries(new FormData(ev.target)); kotak.close(); ke(d); });
    },
  },
  toko: {
    judul: d => d.toko.nama,
    muat: async q => { const id = parseInt(q.id, 10) || 0, [toko, k] = await Promise.all([panggil('toko_detail', { p_id: id }), panggil('katalog', { p_toko: id, p_hal: parseInt(q.hal, 10) || 1 })]); if (!toko) throw new Galat('Toko ini belum disetujui atau sudah tutup.'); return { toko, ...k }; },
    isi: ({ toko, produk, lanjut }, q) => { const hal = Math.max(1, parseInt(q.hal, 10) || 1); return h`<div class="wadah bagian"><h1>${toko.nama}</h1><p class="lebar-baca baris">${toko.deskripsi}</p>${produk.length ? h`<div class="kisi">${produk.map(kartu)}</div>` : h`<p>Belum ada produk yang tayang.</p>`}
      ${(hal > 1 || lanjut) && h`<nav class="halaman" aria-label="Halaman">${hal > 1 && h`<a href="#/toko?id=${q.id}&hal=${hal - 1}">Sebelumnya</a>`}${lanjut && h`<a href="#/toko?id=${q.id}&hal=${hal + 1}">Berikutnya</a>`}</nav>`}</div>`; },
  },
  produk: {
    judul: p => p.nama,
    muat: async q => { const p = await panggil('produk_detail', { p_id: parseInt(q.id, 10) || 0 }); if (!p) throw new Galat('Produk ini sudah tidak dijual atau tautannya salah.'); return p; },
    isi: p => {
      const celana = p.kategori === 'Celana', topi = p.kategori === 'Topi', lebar = celana ? 'Lebar pinggang' : topi ? 'Diameter' : 'Lebar dada', potong = tanpaLatar(p.gambar), u = p.ulasan;
      const rata = u.length ? cm(Math.round(u.reduce((s, l) => s + l.bintang, 0) / u.length * 10) / 10) : '';
      return h`<div class="wadah produk"><div class="peraga ${kelasFoto(p.gambar)}"${potong && h` data-putar`}>${potong && h`<svg class="cincin" viewBox="0 0 400 100" aria-hidden="true"><ellipse cx="200" cy="50" rx="190" ry="42"/></svg>`}
          <img class="produk-foto" src="${gambar(p.gambar)}" alt="${p.nama}" draggable="false">${potong && h`<input class="pemutar" type="range" min="-100" max="100" value="0" aria-label="Putar tampilan produk"><p class="petunjuk">Geser untuk memutar</p>`}</div>
        <div class="rincian">${!p.tayang && h`<p>${lencana(p.status)} Pembeli belum bisa melihat halaman ini.</p>`}<a class="kartu-toko" href="#/toko?id=${p.id_toko}">${p.toko}</a><h1>${p.nama}</h1>
          <p class="harga besar">${rp(p.harga)}${rata && h` <small><span class="bintang" aria-hidden="true">★</span> ${rata} dari 5 (${u.length})</small>`}</p>
          <form class="beli" data-aksi="beli"><fieldset><legend>Pilih ukuran</legend><div class="pilihan">${p.ukuran.map(x => h`<label><input type="radio" name="ukuran" value="${x.id}" required data-lebar="${x.lebar}" data-nama="${x.ukuran}"${x.stok < 1 && h` disabled`}><span>${x.ukuran}<small>${x.stok < 1 ? 'habis' : 'stok ' + x.stok}</small></span></label>`)}</div></fieldset>
            <label class="jumlah">Jumlah <input type="number" name="jumlah" value="1" min="1" max="20"></label><div class="bilah-beli"><button class="tombol garis">Tambah ke keranjang</button><button class="tombol" name="langsung" value="1">Beli sekarang</button></div></form>
          <div class="tab" data-tab><div class="tab-nama"><button type="button">Size chart</button><button type="button">Tentang</button><button type="button">Ulasan (${u.length})</button></div>
            <section><h2>Size chart</h2><table class="ringkas"><thead><tr><th>Ukuran</th><th>${lebar}</th><th>${topi ? 'Tinggi' : 'Panjang'}</th></tr></thead><tbody>${p.ukuran.map(x => h`<tr data-baris="${x.id}"><td>${x.ukuran}</td><td>${cm(x.lebar)} cm</td><td>${cm(x.panjang)} cm</td></tr>`)}</tbody></table>
              ${!topi && h`<div class="cari-ukuran" data-cari-ukuran><label for="lebar-saya">Cari ukuran Anda</label><p>Bentangkan ${celana ? 'celana' : 'baju'} yang paling pas, ukur ${lebar.toLowerCase()}nya, lalu ketik di sini.</p><div class="ukur"><input id="lebar-saya" type="number" min="20" max="100" step="0.5" inputmode="decimal"> cm</div><p role="status" data-hasil></p></div>`}</section>
            <section><h2>Tentang</h2><p class="baris">${p.deskripsi}</p><p><strong>Bahan:</strong> ${p.bahan}</p><p><a href="#/panduan">Baca kebijakan retur</a></p></section>
            <section><h2>Ulasan</h2>${!u.length && h`<p>Belum ada ulasan. Hanya pembeli yang pesanannya selesai yang bisa menulis.</p>`}${u.map(l => h`<article class="ulasan"><strong>${l.nama}</strong> <span class="bintang" role="img" aria-label="${l.bintang} dari 5">${bintang(l.bintang)}</span><small>Ukuran ${l.ukuran}, ${tgl(l.dibuat, false)}</small><p class="baris">${l.isi}</p></article>`)}</section></div></div></div>
      ${p.lain.length > 0 && h`<section class="wadah bagian"><h2>Mungkin Anda suka</h2><div class="kisi geser-hp">${p.lain.map(kartu)}</div></section>`}`;
    },
    pasang: el => {
      const putar = el.querySelector('[data-putar]'); if (putar) pasangPutar(putar);
      const tab = el.querySelector('[data-tab]'), tombol = [...tab.querySelectorAll('.tab-nama button')], bagian = [...tab.querySelectorAll(':scope > section')];
      const buka = n => { tombol.forEach((t, i) => t.setAttribute('aria-pressed', i === n)); bagian.forEach((s, i) => { s.hidden = i !== n; }); tab.style.setProperty('--n', n); };
      tab.classList.add('siap'); tombol.forEach((t, i) => t.addEventListener('click', () => buka(i))); buka(0);
      // Mencari ukuran terkecil yang lebarnya sama atau lebih besar dari baju milik pembeli.
      const cari = el.querySelector('[data-cari-ukuran]'); if (!cari) return;
      const pilihan = [...el.querySelectorAll('[name=ukuran]')].sort((a, b) => a.dataset.lebar - b.dataset.lebar), hasil = cari.querySelector('[data-hasil]');
      cari.querySelector('input').addEventListener('input', ({ target }) => {
        const lebar = parseFloat(target.value);
        el.querySelectorAll('[data-baris]').forEach(b => b.classList.remove('cocok'));
        if (!(lebar >= 20)) { hasil.textContent = ''; return; }
        const pas = pilihan.find(p => p.dataset.lebar >= lebar - 0.5);
        if (!pas) { hasil.textContent = 'Ukuran terbesar produk ini lebih sempit dari baju Anda.'; return; }
        el.querySelector(`[data-baris="${pas.value}"]`).classList.add('cocok');
        if (pas.disabled) { hasil.textContent = `Ukuran ${pas.dataset.nama} paling mendekati, tetapi stoknya habis.`; return; }
        pas.checked = true;
        hasil.textContent = `Ukuran ${pas.dataset.nama} paling mendekati, lebarnya ${cm(pas.dataset.lebar)} cm. Sudah kami pilihkan.`;
      });
    },
    aksi: {
      beli: async d => {
        const r = await panggil('keranjang_tambah', { p_ukuran: +d.ukuran, p_jumlah: parseInt(d.jumlah, 10) || 1 });
        if (d.langsung) return ['checkout'];
        await terbang();
        document.querySelectorAll('[data-isi-keranjang]').forEach(b => { b.textContent = r.jumlah; b.hidden = !r.jumlah; });
        kabar(r.teks);
        return false;
      },
    },
  },
  keranjang: {
    judul: 'Keranjang', akun: true, muat: () => panggil('keranjang_saya'),
    isi: d => h`<div class="wadah bagian"><h1>Keranjang</h1>${!d.length ? h`<div class="kosong"><p>Keranjang Anda masih kosong.</p><a class="tombol" href="#/katalog">Lihat katalog</a></div>` : h`<div class="dua-kolom"><ul class="barang">${d.map(i => h`<li>${kecil(i.gambar)}
      <div><a href="#/produk?id=${i.id_produk}"><strong>${i.nama}</strong></a><span>${i.toko}, ukuran ${i.ukuran}</span><span>${rp(i.harga)}</span>${i.halangan && h`<span class="merah">${i.halangan}</span>`}</div>
      <form data-aksi="ubah" novalidate><input type="hidden" name="id" value="${i.id}"><label>Jumlah <input type="number" name="jumlah" min="0" max="${i.stok}" value="${i.jumlah}" data-kirim></label><button class="tautan" name="hapus" value="1">Hapus</button></form></li>`)}</ul>
      <aside class="total"><p>Subtotal <strong>${rp(d.reduce((s, i) => s + i.harga * i.jumlah, 0))}</strong></p><p>Ongkir dihitung di langkah berikutnya.</p>${d.some(i => i.halangan) ? h`<p class="merah">Perbaiki barang yang bermasalah sebelum checkout.</p>` : h`<a class="tombol" href="#/checkout">Lanjut ke checkout</a>`}</aside></div>`}</div>`,
    aksi: { ubah: async d => { await panggil('keranjang_ubah', { p_id: +d.id, p_jumlah: d.hapus ? 0 : parseInt(d.jumlah, 10) || 0 }); } },
  },
  checkout: {
    judul: 'Checkout', akun: true, muat: () => panggil('info_checkout'), alih: (i, d) => !d.isi.length || d.isi.some(x => x.halangan) ? 'keranjang' : null,
    isi: d => {
      const subtotal = d.isi.reduce((s, i) => s + i.harga * i.jumlah, 0), nToko = new Set(d.isi.map(i => i.id_toko)).size, kini = d.lama.wilayah;
      return h`<div class="wadah bagian"><h1>Checkout</h1>${!d.siap_bayar && h`<p class="galat">Rekening toko belum diisi admin, jadi pesanan belum bisa dibuat.</p>`}<form class="dua-kolom" data-aksi="pesan"><div class="form">
        <label>Nama penerima <input name="penerima" required maxlength="100" autocomplete="name" value="${d.lama.penerima}"></label><label>Nomor WhatsApp <input name="telepon" required inputmode="tel" value="${d.lama.telepon}"></label>
        <label>Alamat lengkap <small>Jalan, nomor, kelurahan, kecamatan, kota, kode pos</small><textarea name="alamat" required minlength="15" maxlength="255" rows="3">${d.lama.alamat}</textarea></label>
        <fieldset><legend>Wilayah pengiriman</legend>${Object.entries(WILAYAH).map(([k, l]) => h`<label class="centang"><input type="radio" name="wilayah" value="${k}"${k === kini && h` checked`}> ${l} <span>${rp(d.ongkir[k])} per toko</span></label>`)}</fieldset></div>
        <aside class="total"><ul>${d.isi.map(i => h`<li>${i.jumlah} × ${i.nama} (${i.ukuran}) <span>${rp(i.harga * i.jumlah)}</span></li>`)}</ul><p>Subtotal <span>${rp(subtotal)}</span></p><p>Ongkir${nToko > 1 && ` dari ${nToko} toko`} <span data-teks-ongkir></span></p><p>Total <strong data-teks-total></strong></p>
        <input type="hidden" name="total"><p>Pembayaran lewat transfer ke ${d.bank || 'rekening toko'}.</p><button class="tombol">Buat pesanan</button></aside></form></div>`;
    },
    pasang: (el, d) => {
      const form = el.querySelector('form'), subtotal = d.isi.reduce((s, i) => s + i.harga * i.jumlah, 0), nToko = new Set(d.isi.map(i => i.id_toko)).size;
      const hitung = () => { const o = nToko * d.ongkir[form.elements.wilayah.value]; el.querySelector('[data-teks-ongkir]').textContent = rp(o); el.querySelector('[data-teks-total]').textContent = rp(subtotal + o); form.elements.total.value = subtotal + o; };
      form.addEventListener('change', hitung); hitung();
    },
    aksi: {
      pesan: async (d, { data }) => {
        try { return ['transaksi?kode=' + await panggil('buat_transaksi', { p_penerima: d.penerima, p_telepon: d.telepon, p_alamat: d.alamat, p_wilayah: d.wilayah, p_total: +d.total }), 'Pesanan dibuat. Transfer sesuai total di bawah, lalu unggah buktinya.']; }
        catch (x) {
          if (!/berubah/.test(x.message)) throw x;
          // Isian pembeli dipertahankan, hanya harga dan ongkirnya yang diperbarui.
          const baru = await panggil('info_checkout'); Object.assign(data, baru, { lama: { penerima: d.penerima, telepon: d.telepon, alamat: d.alamat, wilayah: d.wilayah } });
          const el = document.querySelector('#isi'); el.innerHTML = halaman.checkout.isi(data); halaman.checkout.pasang(el, data);
          throw x;
        }
      },
    },
  },
  pesanan: {
    judul: 'Pesanan saya', akun: true, muat: () => panggil('pesanan_saya'),
    isi: d => h`<div class="wadah bagian"><h1>Pesanan saya</h1>${!d.length ? h`<div class="kosong"><p>Belum ada pesanan.</p><a class="tombol" href="#/katalog">Lihat katalog</a></div>` : h`<ul class="daftar">${d.map(t => h`<li><a href="#/transaksi?kode=${t.kode}"><span><strong>${t.kode}</strong><small>${tgl(t.dibuat)}</small></span><span>${t.isi}</span><span>${rp(t.total)}</span><span>${(t.status === 'lunas' ? t.kirim : [t.status]).map(s => h`${lencana(s)} `)}</span></a></li>`)}</ul>`}</div>`,
  },
  transaksi: {
    judul: t => 'Pesanan ' + t.kode, akun: true, muat: q => panggil('transaksi_detail', { p_kode: q.kode || '' }),
    isi: t => h`<div class="wadah bagian"><h1>${t.kode}</h1><p>${lencana(t.status)} Dibuat ${tgl(t.dibuat)}</p>${t.catatan && h`<p class="galat">${t.catatan}</p>`}<div class="dua-kolom"><div>
      ${t.status === 'menunggu_bayar' && h`<section class="bayar"><h2>Transfer ${rp(t.total)}</h2><p>${t.bank.nama}<br><strong class="rekening">${t.bank.nomor}</strong> <button type="button" class="tautan" data-salin="${t.bank.nomor}">Salin nomor</button><br>a.n. ${t.bank.pemilik}</p>
        <p>Bayar sebelum <strong>${tgl(t.batas_bayar)}</strong>. Lewat dari itu, pesanan batal otomatis.</p><form class="form" data-aksi="bukti"><label>Bukti transfer <small>Foto atau tangkapan layar</small><input type="file" name="bukti" accept="image/jpeg,image/png,image/webp" required data-pratinjau></label><button class="tombol">Kirim bukti</button></form>
        <form data-aksi="batal" data-yakin="Batalkan pesanan ini?"><button class="tautan">Batalkan pesanan</button></form></section>`}
      ${t.pesanan.map(p => h`<section class="paket"><h2>Dari ${p.toko}</h2><p>${lencana(p.status)}${p.resi && h` ${p.kurir}, resi <strong>${p.resi}</strong>`}</p><ul class="barang">${p.barang.map(i => h`<li>${kecil(i.gambar)}<div><strong>${i.nama}</strong><span>Ukuran ${i.ukuran}, ${i.jumlah} × ${rp(i.harga)}</span>
          ${i.bintang ? h`<span class="bintang" role="img" aria-label="Ulasan Anda ${i.bintang} dari 5">${'★'.repeat(i.bintang)}</span>` : p.status === 'selesai' && h`<details><summary>Tulis ulasan</summary><form class="form" data-aksi="ulasan"><input type="hidden" name="id" value="${i.id}"><label>Bintang <select name="bintang">${[5, 4, 3, 2, 1].map(b => h`<option>${b}</option>`)}</select></label><label>Ulasan <textarea name="isi" required maxlength="500" rows="3"></textarea></label><button class="tombol kecil">Kirim ulasan</button></form></details>`}</div></li>`)}</ul>
        ${p.retur && h`<div class="info-retur"><p><strong>Retur</strong> ${lencana(p.retur)}</p>${p.tanggapan && h`<p>Admin: ${p.tanggapan}</p>`}${p.retur === 'disetujui' && h`<p>Kirim barang ke: ${p.toko}, ${p.alamat_toko}</p><form class="form" data-aksi="resi"><input type="hidden" name="id" value="${p.id}"><label>Kurir dan nomor resi <input name="resi" required maxlength="100"></label><button class="tombol kecil">Simpan resi</button></form>`}</div>`}
        ${p.status === 'dikirim' && (!p.retur || p.retur === 'ditolak') && h`<p>Coba dulu ukurannya. Retur tidak bisa diajukan setelah pesanan diselesaikan. Pesanan selesai otomatis pada ${tgl(new Date(p.dikirim_pada).getTime() + 7 * 864e5)}.</p><div class="aksi"><form data-aksi="terima" data-yakin="Barang sudah diterima dan sesuai?"><input type="hidden" name="id" value="${p.id}"><button class="tombol">Barang diterima dan sesuai</button></form>${!p.retur && h`<a class="tombol garis" href="#/retur?id=${p.id}">Ajukan retur</a>`}</div>`}</section>`)}</div>
      <aside class="total">${t.pesanan.map(p => h`<p>${p.toko} <span>${rp(p.subtotal)}</span></p><p>Ongkir <span>${rp(p.ongkir)}</span></p>`)}<p>Total <strong>${rp(t.total)}</strong></p><hr><p class="alamat baris"><strong>${t.penerima}</strong><br>${t.telepon}<br>${t.alamat}</p></aside></div></div>`,
    aksi: {
      bukti: async (d, { data }) => { await panggil('kirim_bukti', { p_kode: data.kode, p_berkas: await unggah(d.bukti, 'privat') }); return [null, 'Bukti terkirim. Admin akan memeriksanya.']; },
      batal: async (d, { data }) => { await panggil('batalkan_transaksi', { p_kode: data.kode }); return [null, 'Pesanan dibatalkan.', 'info']; },
      terima: async d => { await panggil('terima_pesanan', { p_id: +d.id }); return [null, 'Terima kasih. Pesanan selesai, dan Anda bisa menulis ulasan.']; },
      ulasan: async d => { await panggil('tulis_ulasan', { p_item: +d.id, p_bintang: +d.bintang, p_isi: d.isi }); return [null, 'Ulasan Anda sudah tayang.']; },
      resi: async d => { await panggil('simpan_resi_balik', { p_id: +d.id, p_resi: d.resi }); return [null, 'Resi tersimpan. Dana dikembalikan setelah barang diterima.']; },
    },
  },
  retur: {
    judul: 'Ajukan retur', akun: true, muat: q => panggil('retur_info', { p_id: parseInt(q.id, 10) || 0 }),
    isi: p => h`<div class="wadah sempit bagian"><h1>Ajukan retur</h1><p>Paket dari ${p.toko}, pesanan ${p.kode}. Dana yang dikembalikan: <strong>${rp(p.subtotal)}</strong>, tidak termasuk ongkir.</p><form class="form" data-aksi="kirim">
      <label>Alasan <select name="alasan">${ALASAN_RETUR.map(a => h`<option>${a}</option>`)}</select></label><label>Penjelasan <textarea name="rincian" required maxlength="1000" rows="4"></textarea></label>
      <label>Foto barang <small>JPG, PNG, atau WebP</small><input type="file" name="foto" required accept="image/jpeg,image/png,image/webp" data-pratinjau></label><label>Rekening pengembalian dana <small>Bank, nomor, dan nama pemilik</small><input name="rekening" required maxlength="200"></label><button class="tombol">Kirim pengajuan</button></form></div>`,
    aksi: { kirim: async (d, { data }) => { await panggil('ajukan_retur', { p_id: data.id, p_alasan: d.alasan, p_rincian: d.rincian, p_foto: await unggah(d.foto, 'privat'), p_rekening: d.rekening }); return ['transaksi?kode=' + data.kode, 'Pengajuan retur terkirim. Admin akan memeriksanya.']; } },
  },
  masuk: {
    judul: 'Masuk', alih: i => i.saya ? 'akun' : null,
    isi: (d, q, info) => h`<div class="wadah sempit bagian"><h1>Masuk</h1><form class="form" data-aksi="masuk"><label>Email <input type="email" name="email" required autocomplete="email"></label><label>Sandi <input type="password" name="sandi" required autocomplete="current-password"></label><button class="tombol">Masuk</button></form>
      <p>Belum punya akun? <a href="#/daftar">Daftar</a></p><p>Lupa sandi? Hubungi admin${info.kontak && ` di ${info.kontak}`} untuk mendapat sandi baru.</p><div class="baris-tema"><span><strong>Mode gelap</strong><small>Tekan atau geser tombolnya</small></span></div></div>`,
    pasang: pasangTombolTema,
    aksi: {
      masuk: async d => {
        const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.sandi });
        if (error) throw galatAkun(error, { invalid_credentials: 'Email atau sandi salah.', email_not_confirmed: 'Email belum dikonfirmasi. Buka tautan di email Anda dulu.', over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.' }, 'Belum bisa masuk.');
        const tujuan = ambilTujuan();
        if (tujuan != null) return [tujuan];
        const { saya } = await panggil('info_umum');
        return [{ admin: 'admin', mitra: 'mitra' }[saya?.peran] || ''];
      },
    },
  },
  daftar: {
    judul: 'Daftar', alih: i => i.saya ? 'akun' : null,
    isi: () => h`<div class="wadah sempit bagian"><h1>Buat akun</h1><form class="form" data-aksi="daftar"><label>Nama <input name="nama" required maxlength="100" autocomplete="name"></label><label>Email <input type="email" name="email" required autocomplete="email"></label>
      <label>Nomor WhatsApp <input name="telepon" required inputmode="tel" autocomplete="tel" pattern="\\+?[0-9 \\-]{9,16}" title="Contoh: 081234567890"></label><label>Sandi <small>Minimal 8 karakter</small><input type="password" name="sandi" required minlength="8" maxlength="72" autocomplete="new-password"></label><button class="tombol">Daftar</button></form><p>Sudah punya akun? <a href="#/masuk">Masuk</a></p></div>`,
    aksi: {
      daftar: async d => {
        const { data, error } = await sb.auth.signUp({ email: d.email.trim(), password: d.sandi, options: { data: { nama: d.nama.trim(), telepon: d.telepon.trim() } } });
        if (error) throw galatAkun(error, { user_already_exists: 'Email itu sudah terdaftar. Silakan masuk.', email_exists: 'Email itu sudah terdaftar. Silakan masuk.', weak_password: 'Sandi terlalu mudah ditebak. Pakai sandi lain.', email_address_invalid: 'Alamat email belum benar.', validation_failed: 'Alamat email belum benar.', signup_disabled: 'Pendaftaran sedang ditutup.',
          over_email_send_rate_limit: 'Pendaftaran sedang dibatasi. Hubungi admin.', email_address_not_authorized: 'Pendaftaran belum dibuka penuh. Hubungi admin.', over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu beberapa menit.' }, 'Akun belum jadi.');
        if (!data.session) return ['masuk', 'Akun dibuat. Buka tautan konfirmasi di email Anda, lalu masuk.', 'info'];
        return [ambilTujuan() ?? '', 'Akun Anda sudah jadi.'];
      },
    },
  },
  akun: {
    judul: 'Akun', akun: true,
    isi: (d, q, info) => { const { saya, toko } = info, menu = (ke, gambarIkon, nama, ket, n) => h`<li><a href="#/${ke}">${ikon(gambarIkon)}<span><strong>${nama}</strong><small>${ket}</small></span>${n > 0 && h`<b>${n}<span class="baca"> menunggu</span></b>`}${ikon('kanan')}</a></li>`;
      return h`<div class="wadah sempit bagian"><h1>Akun</h1><p>${saya.email}</p><ul class="menu-akun">${saya.peran === 'admin' && menu('admin', 'dasbor', 'Dasbor admin', 'Pembayaran, produk, dan mitra', jumlahTugas('admin', info))}
        ${toko ? menu('mitra', 'toko', 'Toko saya', toko.nama, info.perlu_kirim) : menu('jadi-mitra', 'toko', 'Jadi mitra', 'Jual brand Anda di Techno Fit')}</ul><div class="baris-tema"><span><strong>Mode gelap</strong><small>Tekan atau geser tombolnya</small></span></div>
      <h2>Profil</h2><form class="form" data-aksi="profil"><label>Nama <input name="nama" required maxlength="100" value="${saya.nama}"></label><label>Nomor WhatsApp <input name="telepon" required inputmode="tel" value="${saya.telepon}"></label><button class="tombol">Simpan profil</button></form>
      <h2>Ganti sandi</h2><form class="form" data-aksi="sandi"><label>Sandi lama <input type="password" name="lama" required autocomplete="current-password"></label><label>Sandi baru <small>Minimal 8 karakter</small><input type="password" name="baru" required minlength="8" maxlength="72" autocomplete="new-password"></label><button class="tombol">Ganti sandi</button></form>
      <form class="form" data-aksi="keluar"><button class="tombol garis">Keluar</button></form></div>`; },
    pasang: pasangTombolTema,
    aksi: {
      profil: async d => { await panggil('simpan_profil', { p_nama: d.nama, p_telepon: d.telepon }); return [null, 'Profil tersimpan.']; },
      sandi: async (d, { info }) => {
        const lama = await sb.auth.signInWithPassword({ email: info.saya.email, password: d.lama });
        if (lama.error) throw new Galat(lama.error.code === 'invalid_credentials' ? 'Sandi lama salah.' : 'Belum berhasil. Tunggu sebentar, lalu coba lagi.');
        const { error } = await sb.auth.updateUser({ password: d.baru });
        if (error) throw new Galat({ same_password: 'Sandi baru harus berbeda dari sandi lama.', weak_password: 'Sandi terlalu mudah ditebak. Pakai sandi lain.' }[error.code] || 'Sandi belum berubah. Coba lagi.');
        return [null, 'Sandi sudah diganti.'];
      },
      keluar: async () => { await sb.auth.signOut({ scope: 'local' }); return ['', 'Anda sudah keluar.', 'info']; },
    },
  },
  'jadi-mitra': {
    judul: 'Jadi mitra', alih: i => i.toko ? 'mitra' : null,
    isi: (d, q, info) => h`<div class="wadah sempit bagian"><h1>Jual brand Anda di sini</h1><p>Daftarkan toko, unggah produk dengan size chart, lalu kirim pesanan yang masuk. Komisi ${info.komisi}% dipotong dari harga barang yang terjual. Pendaftarannya gratis.</p>
      ${!info.saya ? h`<p>Buat akun dulu untuk mendaftarkan toko.</p><div class="aksi"><a class="tombol" href="#/daftar">Buat akun</a><a class="tombol garis" href="#/masuk">Saya sudah punya akun</a></div>` : h`<form class="form" data-aksi="daftar">${isianToko({})}<button class="tombol">Daftarkan toko</button></form>`}</div>`,
    pasang: (el, d, info) => { if (!info.saya) try { sessionStorage.setItem('tujuan', 'jadi-mitra'); } catch { /* mode pribadi */ } },
    aksi: { daftar: async d => { await simpanToko(d); return ['mitra', 'Pendaftaran terkirim. Sambil menunggu persetujuan, Anda sudah bisa mengunggah produk.']; } },
  },
  panduan: {
    judul: 'Panduan ukuran dan retur',
    isi: () => h`<div class="wadah sempit bagian"><h1>Panduan ukuran</h1><p>Semua ukuran di Techno Fit ditulis dalam sentimeter dan diukur saat pakaian dibentangkan rata.</p>
      <ol><li>Ambil baju Anda yang paling pas, lalu bentangkan di lantai.</li><li>Ukur lebar dada, dari bawah ketiak kiri ke ketiak kanan.</li><li>Ukur panjang, dari pangkal leher sampai ujung bawah.</li><li>Bandingkan dengan size chart di halaman produk, atau ketik lebar dadanya di “Cari ukuran Anda”.</li></ol><p>Untuk celana, ukur lebar pinggang dari sisi kiri ke kanan saat kancing tertutup.</p>
      <h2>Kebijakan retur</h2><ul><li>Retur diajukan setelah paket dikirim dan sebelum Anda menekan “Barang diterima dan sesuai”.</li><li>Pesanan selesai otomatis 7 hari setelah dikirim. Setelah itu retur ditutup.</li><li>Barang belum dicuci, belum dipakai keluar, dan label masih terpasang.</li><li>Alasan yang diterima: ${ALASAN_RETUR.join(', ').toLowerCase()}.</li><li>Retur berlaku untuk satu paket penuh dari satu toko.</li><li>Harga barang dikembalikan penuh lewat transfer setelah barang diterima. Ongkir tidak dikembalikan.</li></ul>
      <p>Cara mengajukan: buka <a href="#/pesanan">Pesanan</a>, pilih pesanannya, lalu tekan “Ajukan retur”.</p></div>`,
  },
  instal: {
    judul: 'Instal aplikasi',
    isi: () => { const milik = perangkat(); return h`<div class="wadah sempit bagian instal"><h1>Instal Techno Fit</h1><p data-instal-teks>${terpasang() ? 'Techno Fit sudah terpasang di perangkat ini.' : 'Buka Techno Fit langsung dari layar utama atau desktop, tanpa mengetik alamat. Akun, stok, dan pesanannya sama di semua perangkat.'}</p>
      <button type="button" class="tombol" data-pasang-app${(!ajakan || terpasang()) && h` hidden`}>Instal sekarang</button>${!isSecureContext && h`<p class="galat">Alamat ini belum memakai HTTPS, jadi aplikasi belum bisa diinstal.</p>`}
      ${[milik, ...Object.keys(CARA).filter(k => k !== milik)].map(k => h`<details data-perangkat="${k}"${k === milik && h` open`}><summary>${CARA[k][0]}</summary><ol>${CARA[k][1].map(l => h`<li>${l}</li>`)}</ol></details>`)}<p><small>Setelah diinstal, Anda mungkin perlu masuk sekali lagi.</small></p></div>`; },
    pasang: el => el.querySelector('[data-pasang-app]').addEventListener('click', async ev => { if (!ajakan) return; ajakan.prompt(); await ajakan.userChoice; ajakan = null; ev.target.hidden = true; }),
  },
};

export const isianToko = t => h`<label>Nama toko atau brand <input name="nama" required maxlength="80" value="${t.nama}"></label><label>Tentang brand <textarea name="deskripsi" required maxlength="1000" rows="4">${t.deskripsi}</textarea></label><label>Alamat toko <small>Dipakai untuk pengiriman retur</small><input name="alamat" required maxlength="255" value="${t.alamat}"></label>
  ${!t.resmi && h`<fieldset><legend>Rekening pencairan</legend><label>Bank atau e-wallet <input name="bank_nama" required maxlength="50" value="${t.bank_nama}"></label><label>Nomor <input name="bank_nomor" required maxlength="40" value="${t.bank_nomor}"></label><label>Atas nama <input name="bank_pemilik" required maxlength="100" value="${t.bank_pemilik}"></label></fieldset>`}`;
export const simpanToko = d => panggil('simpan_toko', { p_nama: d.nama, p_deskripsi: d.deskripsi, p_alamat: d.alamat, p_bank_nama: d.bank_nama || '', p_bank_nomor: d.bank_nomor || '', p_bank_pemilik: d.bank_pemilik || '' });
export { angkaDesimal };
