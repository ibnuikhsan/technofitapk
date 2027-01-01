// Alat bersama: sambungan database, penulisan HTML yang aman, format, dan unggah gambar.
const K = window.TECHNOFIT || {};
export const tersambung = /^https?:\/\//.test(K.alamat || '') && !!K.kunci;
export const sb = tersambung ? window.supabase.createClient(K.alamat.trim().replace(/\/+$/, ''), K.kunci.trim(), { auth: { flowType: 'pkce' }, global: { fetch: ambil } }) : null;

/** Masa berlaku sesi dihitung dari jam perangkat ini, sehingga jam yang meleset tidak membuat akun keluar sendiri. */
async function ambil(alamat, isi) {
  const jawab = await fetch(alamat, isi);
  if (!jawab.ok || !/\/auth\/v1\/(token|signup)\b/.test(String(alamat))) return jawab;
  const data = await jawab.json();
  if (data.expires_in) delete data.expires_at;
  return new Response(JSON.stringify(data), { status: jawab.status, headers: { 'content-type': 'application/json' } });
}

/** Kesalahan yang teksnya memang untuk dibaca pengguna. */
export class Galat extends Error { constructor(teks, jenis = '') { super(teks); this.jenis = jenis; } }

const LURING = 'Tidak tersambung ke Techno Fit. Periksa internet Anda, lalu coba lagi.';
const tersimpan = () => { try { return !!localStorage.getItem(sb.auth.storageKey); } catch { return false; } };

/** Sesi masuk saat ini. Sesi yang masih tersimpan tetapi belum bisa diperbarui (internet putus, laptop baru menyala) bukan berarti sudah keluar. */
export async function sesi() {
  // supabase.js (versi di folder ini) mengingat kegagalan jaringan selama 60 detik. Dilupakan saja, supaya akun pulih begitu internet kembali.
  if (sb.auth.lastRefreshFailure?.result?.error?.name === 'AuthRetryableFetchError') sb.auth.lastRefreshFailure = null;
  const { data: { session } } = await sb.auth.getSession();
  if (!session && tersimpan()) throw new Galat(LURING, 'luring');
  return session;
}

let pembaruan = null;
/** Memperbarui sesi satu kali walau diminta beberapa permintaan bersamaan. Hasil: true jika akun masih masuk. */
const perbarui = () => pembaruan ||= (async () => {
  if (!await sesi()) return false;
  const { data, error } = await sb.auth.refreshSession();
  if (data?.session) return true;
  if (tersimpan()) { console.error(error); throw new Galat(LURING, 'luring'); }
  return false;
})().finally(() => { pembaruan = null; });

/** Memanggil fungsi di database. Aturan toko diperiksa di sana, bukan di browser. */
export async function panggil(nama, isi = {}) {
  let { data, error } = await sb.rpc(nama, isi);
  // Ditolak karena sesi: perbarui dulu lalu ulangi. Permintaan yang ditolak belum mengubah data apa pun.
  if (error && ['PGRST301', 'PGRST303', '42501'].includes(error.code)) {
    if (!await perbarui()) throw new Galat('Sesi Anda berakhir. Masuk lagi.', 'masuk');
    ({ data, error } = await sb.rpc(nama, isi));
  }
  if (!error) return data;
  if (error.code === 'P0001') throw new Galat(error.message, error.hint || 'aturan');
  if (['PGRST202', 'PGRST205', '3F000'].includes(error.code)) throw new Galat('Database belum disiapkan.', 'skema');
  if (!navigator.onLine || !error.code) throw new Galat(LURING, 'luring');
  console.error(nama, error);
  throw new Galat('Ada gangguan di server. Data Anda tidak berubah. Coba lagi sebentar lagi.', 'server');
}

/** Pesan untuk galat masuk dan daftar. Kode aslinya ditampilkan jika penyebabnya tidak dikenali. */
export function galatAkun(error, pesan, awalan) {
  if (pesan[error.code]) return new Galat(pesan[error.code]);
  if (!navigator.onLine || error.name === 'AuthRetryableFetchError') return new Galat(`${awalan} Server tidak bisa dihubungi. Periksa internet Anda, lalu coba lagi.`);
  console.error(error);
  return new Galat(`${awalan} Ada masalah di pengaturan akun, bukan di internet Anda. Kode: ${error.code || error.status || error.message}.`);
}

// ---------- HTML ----------
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const ganti = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const jadi = v => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(jadi).join('') : String(v).replace(/[&<>"']/g, c => ganti[c]);
/** Semua nilai yang disisipkan otomatis diamankan, kecuali hasil h`` lain. */
export const h = (potong, ...nilai) => new Html(potong.reduce((s, p, i) => s + jadi(nilai[i - 1]) + p));

const GAMBAR_IKON = {
  beranda: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', katalog: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  keranjang: 'M5 8h14l1 12H4zM8.500 8V7a3.500 3.500 0 0 1 7 0v1', pesanan: 'M4 7.500 12 3l8 4.500v9L12 21l-8-4.500zM4 7.500l8 4.500 8-4.500M12 12v9',
  akun: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500', cari: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20',
  ringkasan: 'M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z', transaksi: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', produk: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
  toko: 'M4 9l1.500-5h13L20 9a2.700 2.700 0 0 1-5.300 0 2.700 2.700 0 0 1-5.400 0A2.700 2.700 0 0 1 4 9zM5.500 12v8h13v-8M10 20v-5h4v5', keuangan: 'M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1zM4 7l11-3v3M20 11h-4v4h4',
  lainnya: 'M5 7h14M5 12h14M5 17h14', saring: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', dasbor: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  kiri: 'M19 12H5M11 6l-6 6 6 6', kanan: 'M5 12h14M13 6l6 6-6 6', tutup: 'M6 6l12 12M18 6 6 18',
  Kaos: 'M8.500 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5.500-3c-1 2-6 2-7 0z', Hoodie: 'M8 7.500C8 4.500 9.500 3 12 3s4 1.500 4 4.500L20 9l1 10h-3v2H6v-2H3L4 9zM8 7.500c1 2 2.500 3 4 3.500 1.500-.5 3-1.500 4-3.500M9 16h6',
  Jaket: 'M9 4 4.500 6 3 19h3v1h12v-1h3L19.500 6 15 4l-3 3zM12 7v13M8.500 13v3M15.500 13v3', Kemeja: 'M9 4 3 7l2 4.500 2-1V20h10v-9.500l2 1L21 7l-6-3-3 3zM12 7v13M9 4l1 5 2-2 2 2 1-5',
  Celana: 'M7 3h10l2 18h-5l-2-11-2 11H5zM6.700 6h10.600', Topi: 'M5 15c0-6 3-9 7-9s7 3 7 9M2.500 18c2-3 6-4 9.500-4s7.500 1 9.500 4c-3-1.300-6-2-9.500-2s-6.500.7-9.500 2zM12 6V4.500',
};
export const ikon = n => h`<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="${GAMBAR_IKON[n]}"/></svg>`;

export const KATEGORI = ['Kaos', 'Hoodie', 'Jaket', 'Kemeja', 'Celana', 'Topi'];
export const WILAYAH = { semarang: 'Kota Semarang', jawa: 'Pulau Jawa', luar: 'Luar Pulau Jawa' };
export const ALASAN_RETUR = ['Ukuran tidak pas', 'Barang cacat atau rusak', 'Barang tidak sesuai pesanan'];
const STATUS = {
  menunggu_bayar: 'Menunggu pembayaran', diperiksa: 'Pembayaran diperiksa', lunas: 'Lunas', batal: 'Dibatalkan', diproses: 'Sedang disiapkan', dikirim: 'Dikirim', selesai: 'Selesai',
  dikembalikan: 'Dana dikembalikan', menunggu: 'Menunggu kurasi', tayang: 'Tayang', ditolak: 'Ditolak', arsip: 'Diarsipkan', disetujui: 'Disetujui', diajukan: 'Diajukan', dikirim_balik: 'Dikirim balik',
};
export const lencana = s => h`<span class="status s-${s}">${STATUS[s] || s}</span>`;

// ---------- Format ----------
export const rp = n => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID');
export const cm = n => String(+n).replace('.', ',');
export const bintang = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const wib = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** Tanggal WIB berbentuk 2026-12-30, dari waktu database. */
export const hari = w => { const b = Object.fromEntries(wib.formatToParts(new Date(w)).map(p => [p.type, p.value])); return { tanggal: `${b.year}-${b.month}-${b.day}`, jam: `${b.hour}.${b.minute}` }; };
export const tglSaja = t => { const [y, m, d] = t.split('-').map(Number); return `${d} ${BULAN[m - 1]} ${y}`; };
export const tgl = (w, jam = true) => { if (!w) return '-'; const x = hari(w); return tglSaja(x.tanggal) + (jam ? `, ${x.jam}` : ''); };

// ---------- Gambar ----------
export const gambar = g => g.startsWith('awal/') ? `img/potong/${g.slice(5)}.webp` : `${K.alamat.trim().replace(/\/+$/, '')}/storage/v1/object/public/produk/${g.split('/').map(encodeURIComponent).join('/')}`;
/** Gambar tanpa latar: ilustrasi awal, atau unggahan transparan (nama berkasnya diawali "p-"). */
export const tanpaLatar = g => g.startsWith('awal/') || /\/p-[^/]+$/.test(g);
export const kelasFoto = g => tanpaLatar(g) ? 'potong' : 'penuh';

/** Mengecilkan dan menulis ulang gambar. Data lokasi di foto ikut hilang, dan berkas yang bukan gambar ditolak. */
export async function siapkanGambar(berkas) {
  if (!berkas || !berkas.size) throw new Galat('Pilih gambarnya dulu.');
  if (berkas.size > 20 * 1024 * 1024) throw new Galat('Ukuran gambar maksimal 20 MB.');
  const alamat = URL.createObjectURL(berkas), img = new Image();
  try {
    img.src = alamat;
    await img.decode();
  } catch { throw new Galat('Gambar harus berformat JPG, PNG, atau WebP.'); } finally { setTimeout(() => URL.revokeObjectURL(alamat), 1000); }
  const skala = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), kanvas = document.createElement('canvas');
  kanvas.width = Math.max(1, Math.round(img.naturalWidth * skala)); kanvas.height = Math.max(1, Math.round(img.naturalHeight * skala));
  const c = kanvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0, kanvas.width, kanvas.height);
  const titik = c.getImageData(0, 0, kanvas.width, kanvas.height).data;
  let bening = 0;
  for (let i = 3; i < titik.length; i += 4) if (titik[i] < 128) bening++;
  const transparan = bening > titik.length / 4 * .05;
  if (!transparan) { c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#fff'; c.fillRect(0, 0, kanvas.width, kanvas.height); }
  const blob = await new Promise(r => kanvas.toBlob(r, transparan ? 'image/webp' : 'image/jpeg', .88));
  if (!blob || blob.size > 4 * 1024 * 1024) throw new Galat('Gambar masih terlalu besar. Pilih gambar yang lebih kecil.');
  return { blob, transparan };
}
export async function unggah(berkas, wadah) {
  const { blob, transparan } = await siapkanGambar(berkas);
  const session = await sesi();
  if (!session) throw new Galat('Masuk dulu untuk melanjutkan.', 'masuk');
  const acak = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  const nama = `${session.user.id}/${transparan ? 'p-' : ''}${acak}.${{ 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'}`;
  const kirim = () => sb.storage.from(wadah).upload(nama, blob, { contentType: blob.type, cacheControl: '31536000' });
  let { error } = await kirim();
  if (error && /jwt|exp|unauthorized/i.test(error.message) && await perbarui()) ({ error } = await kirim());
  if (error) { console.error(error); throw new Galat('Gambar gagal diunggah. Periksa internet Anda, lalu coba lagi.'); }
  return nama;
}
/** Alamat sementara (1 jam) untuk bukti transfer dan foto retur. */
export async function alamatPribadi(daftar) {
  if (!daftar.length) return {};
  const { data } = await sb.storage.from('privat').createSignedUrls(daftar, 3600);
  return Object.fromEntries((data || []).map(d => [d.path, d.signedUrl]));
}
