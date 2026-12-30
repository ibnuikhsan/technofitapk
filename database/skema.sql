-- Database Techno Fit untuk Supabase.
-- Cara pakai: buka Supabase > SQL Editor > New query, tempel seluruh isi file ini, lalu tekan Run.
-- Aman dijalankan ulang: tabel dan data yang sudah ada tidak dihapus.
--
-- Prinsip keamanan: browser tidak boleh menyentuh tabel sama sekali. Semua lewat fungsi di bawah,
-- dan setiap fungsi memeriksa dulu siapa yang memanggilnya.

-- ===================== TABEL =====================
create table if not exists public.pengguna (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null, email text not null, telepon text not null default '',
  peran text not null default 'pembeli' check (peran in ('pembeli','mitra','admin')),
  aktif boolean not null default true,
  dibuat timestamptz not null default now()
);
create table if not exists public.toko (
  id bigint generated always as identity primary key,
  id_pengguna uuid not null unique references public.pengguna(id),
  nama text not null, deskripsi text not null, alamat text not null,
  bank_nama text not null default '', bank_nomor text not null default '', bank_pemilik text not null default '',
  resmi boolean not null default false,
  status text not null default 'menunggu' check (status in ('menunggu','disetujui','ditolak')),
  catatan text not null default '',
  dibuat timestamptz not null default now()
);
create unique index if not exists toko_nama on public.toko (lower(nama));
create table if not exists public.produk (
  id bigint generated always as identity primary key,
  id_toko bigint not null references public.toko(id),
  nama text not null, kategori text not null, deskripsi text not null, bahan text not null,
  harga integer not null check (harga between 1000 and 50000000),
  gambar text not null,
  status text not null default 'menunggu' check (status in ('menunggu','tayang','ditolak','arsip')),
  catatan text not null default '',
  dibuat timestamptz not null default now()
);
create index if not exists produk_status on public.produk (status, kategori);
create index if not exists produk_toko on public.produk (id_toko);
-- Satu baris untuk satu ukuran: sekaligus size chart (dalam cm) dan stok.
create table if not exists public.ukuran_produk (
  id bigint generated always as identity primary key,
  id_produk bigint not null references public.produk(id),
  ukuran text not null, lebar numeric(5,1) not null, panjang numeric(5,1) not null,
  stok integer not null default 0 check (stok >= 0),
  unique (id_produk, ukuran)
);
create table if not exists public.keranjang (
  id bigint generated always as identity primary key,
  id_pengguna uuid not null references public.pengguna(id) on delete cascade,
  id_ukuran bigint not null references public.ukuran_produk(id) on delete cascade,
  jumlah integer not null check (jumlah > 0),
  unique (id_pengguna, id_ukuran)
);
-- Satu transaksi = satu kali bayar. Isinya bisa beberapa pesanan, satu per toko.
create table if not exists public.transaksi (
  id bigint generated always as identity primary key,
  kode text not null unique,
  id_pengguna uuid not null references public.pengguna(id),
  penerima text not null, telepon text not null, alamat text not null, wilayah text not null,
  total integer not null,
  status text not null default 'menunggu_bayar' check (status in ('menunggu_bayar','diperiksa','lunas','batal')),
  bukti text not null default '', catatan text not null default '',
  batas_bayar timestamptz not null, dibayar_pada timestamptz,
  dibuat timestamptz not null default now()
);
create index if not exists transaksi_batas on public.transaksi (status, batas_bayar);
create index if not exists transaksi_pengguna on public.transaksi (id_pengguna);
create table if not exists public.pesanan (
  id bigint generated always as identity primary key,
  id_transaksi bigint not null references public.transaksi(id),
  id_toko bigint not null references public.toko(id),
  subtotal integer not null, ongkir integer not null, komisi integer not null,
  status text not null default 'menunggu_bayar' check (status in ('menunggu_bayar','diproses','dikirim','selesai','batal','dikembalikan')),
  kurir text not null default '', resi text not null default '',
  dikirim_pada timestamptz, selesai_pada timestamptz, dicairkan_pada timestamptz
);
create index if not exists pesanan_transaksi on public.pesanan (id_transaksi);
create index if not exists pesanan_toko on public.pesanan (id_toko, status);
-- Nama, harga, dan gambar disalin agar riwayat tidak berubah saat produk diedit.
create table if not exists public.item_pesanan (
  id bigint generated always as identity primary key,
  id_pesanan bigint not null references public.pesanan(id),
  id_produk bigint not null references public.produk(id),
  ukuran text not null, nama text not null, gambar text not null,
  harga integer not null, jumlah integer not null
);
create index if not exists item_pesanan_pesanan on public.item_pesanan (id_pesanan);
create table if not exists public.retur (
  id bigint generated always as identity primary key,
  id_pesanan bigint not null unique references public.pesanan(id),
  alasan text not null, rincian text not null, foto text not null, rekening text not null,
  status text not null default 'diajukan' check (status in ('diajukan','disetujui','dikirim_balik','selesai','ditolak')),
  resi_balik text not null default '', tanggapan text not null default '',
  dibuat timestamptz not null default now()
);
create table if not exists public.ulasan (
  id bigint generated always as identity primary key,
  id_item bigint not null unique references public.item_pesanan(id),
  id_produk bigint not null references public.produk(id),
  id_pengguna uuid not null references public.pengguna(id),
  bintang smallint not null check (bintang between 1 and 5),
  isi text not null, dibuat timestamptz not null default now()
);
create index if not exists ulasan_produk on public.ulasan (id_produk);
create table if not exists public.pengaturan (kunci text primary key, nilai text not null);
insert into public.pengaturan values ('bank_nama',''),('bank_nomor',''),('bank_pemilik',''),('kontak',''),('komisi','10'),
  ('ongkir_semarang','10000'),('ongkir_jawa','18000'),('ongkir_luar','35000') on conflict do nothing;

-- Tabel ditutup dari browser. RLS tanpa kebijakan berarti tidak ada baris yang boleh dibaca langsung.
do $$ declare t text; begin
  foreach t in array array['pengguna','toko','produk','ukuran_produk','keranjang','transaksi','pesanan','item_pesanan','retur','ulasan','pengaturan'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ===================== ALAT BANTU (tidak bisa dipanggil dari browser) =====================
create schema if not exists dalam;
revoke all on schema dalam from public, anon, authenticated;

create or replace function dalam.gagal(p text) returns void language plpgsql as $$ begin raise exception '%', p using errcode = 'P0001'; end $$;

/* Teks wajib diisi, dirapikan, dan dibatasi panjangnya. */
create or replace function dalam.teks(p text, maks int, pesan text default null) returns text language plpgsql as $$
begin
  p := left(btrim(coalesce(p, '')), maks);
  if p = '' and pesan is not null then perform dalam.gagal(pesan); end if;
  return p;
end $$;

create or replace function dalam.setelan(k text) returns text language sql stable security definer set search_path = '' as $$ select coalesce((select nilai from public.pengaturan where kunci = k), '') $$;

create or replace function dalam.saya() returns public.pengguna language plpgsql stable security definer set search_path = '' as $$
declare u public.pengguna;
begin
  select * into u from public.pengguna where id = auth.uid();
  if u.id is null then raise exception 'Masuk dulu untuk melanjutkan.' using errcode = 'P0001', hint = 'masuk'; end if;
  if not u.aktif then raise exception 'Akun ini dinonaktifkan. Hubungi admin.' using errcode = 'P0001', hint = 'nonaktif'; end if;
  return u;
end $$;
create or replace function dalam.admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin if (dalam.saya()).peran <> 'admin' then raise exception 'Halaman ini khusus admin.' using errcode = 'P0001', hint = 'tolak'; end if; end $$;
create or replace function dalam.toko() returns public.toko language plpgsql stable security definer set search_path = '' as $$
declare t public.toko;
begin
  select * into t from public.toko where id_pengguna = (dalam.saya()).id;
  if t.id is null then raise exception 'Anda belum punya toko.' using errcode = 'P0001', hint = 'toko'; end if;
  return t;
end $$;

/* Berkas harus sudah ada di folder milik pemanggil. */
create or replace function dalam.berkas(p_wadah text, p_nama text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if split_part(coalesce(p_nama, ''), '/', 1) <> auth.uid()::text
     or not exists (select 1 from storage.objects where bucket_id = p_wadah and name = p_nama) then
    perform dalam.gagal('Gambar belum terunggah. Coba lagi.');
  end if;
  return p_nama;
end $$;

create or replace function dalam.kembalikan_stok(p_pesanan bigint) returns void language sql security definer set search_path = '' as $$
  update public.ukuran_produk u set stok = u.stok + i.n
  from (select id_produk, ukuran, sum(jumlah)::int n from public.item_pesanan where id_pesanan = p_pesanan group by 1, 2) i
  where i.id_produk = u.id_produk and i.ukuran = u.ukuran $$;

create or replace function dalam.batalkan(p_id bigint, p_catatan text) returns boolean language plpgsql security definer set search_path = '' as $$
declare p record;
begin
  update public.transaksi set status = 'batal', catatan = p_catatan where id = p_id and status = 'menunggu_bayar';
  if not found then return false; end if;
  for p in select id from public.pesanan where id_transaksi = p_id loop perform dalam.kembalikan_stok(p.id); end loop;
  update public.pesanan set status = 'batal' where id_transaksi = p_id;
  return true;
end $$;

/* Pembatalan setelah 24 jam dan penyelesaian setelah 7 hari. Dipanggil saat halaman dibuka, jadi tidak perlu penjadwal. */
create or replace function dalam.rawat() returns void language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  for t in select id from public.transaksi where status = 'menunggu_bayar' and batas_bayar < now() order by id limit 20 for update skip locked loop
    perform dalam.batalkan(t.id, 'Batas waktu pembayaran terlewati.');
  end loop;
  update public.pesanan p set status = 'selesai', selesai_pada = now()
  where p.id in (select x.id from public.pesanan x where x.status = 'dikirim' and x.dikirim_pada < now() - interval '7 days'
                 and not exists (select 1 from public.retur r where r.id_pesanan = x.id and r.status <> 'ditolak') for update skip locked);
end $$;

create or replace view dalam.kartu as
  select p.id, p.nama, p.kategori, p.harga, p.gambar, p.id_toko, t.nama as toko,
         coalesce((select sum(stok) from public.ukuran_produk u where u.id_produk = p.id), 0)::int as stok
  from public.produk p join public.toko t on t.id = p.id_toko where p.status = 'tayang' and t.status = 'disetujui';

create or replace function dalam.ukuran(p_produk bigint) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'ukuran', ukuran, 'lebar', lebar, 'panjang', panjang, 'stok', stok) order by lebar, id), '[]') from public.ukuran_produk where id_produk = p_produk $$;
create or replace function dalam.barang(p_pesanan bigint) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'id_produk', i.id_produk, 'nama', i.nama, 'gambar', i.gambar, 'ukuran', i.ukuran, 'harga', i.harga, 'jumlah', i.jumlah, 'bintang', l.bintang) order by i.id), '[]')
  from public.item_pesanan i left join public.ulasan l on l.id_item = i.id where i.id_pesanan = p_pesanan $$;
create or replace function dalam.telepon(p text) returns text language plpgsql as $$
begin
  p := btrim(coalesce(p, ''));
  if p !~ '^\+?[0-9 -]{9,16}$' then perform dalam.gagal('Nomor WhatsApp belum benar.'); end if;
  return p;
end $$;

-- ===================== AKUN =====================
/* Setiap akun baru otomatis punya profil pembeli. Peran tidak pernah diambil dari isian pendaftar. */
create or replace function dalam.akun_baru() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.pengguna (id, nama, email, telepon) values (new.id,
    coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'nama'), 100), ''), split_part(new.email, '@', 1)), new.email,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'telepon', '')), 20)) on conflict do nothing;
  return new;
end $$;
drop trigger if exists technofit_akun_baru on auth.users;
create trigger technofit_akun_baru after insert on auth.users for each row execute function dalam.akun_baru();
insert into public.pengguna (id, nama, email) select id, split_part(email, '@', 1), email from auth.users where email is not null on conflict do nothing;

/* Dibaca setiap halaman: pengaturan umum, akun, toko, dan isi keranjang. */
create or replace function public.info_umum() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.pengguna; t public.toko;
begin
  perform dalam.rawat();
  select * into u from public.pengguna where id = auth.uid();
  if u.id is not null then select * into t from public.toko where id_pengguna = u.id; end if;
  return jsonb_build_object('siap', exists (select 1 from public.pengguna where peran = 'admin'),
    'kontak', dalam.setelan('kontak'), 'komisi', dalam.setelan('komisi'),
    'saya', case when u.id is null then null else jsonb_build_object('nama', u.nama, 'email', u.email, 'telepon', u.telepon, 'peran', u.peran, 'aktif', u.aktif) end,
    'toko', case when t.id is null then null else jsonb_build_object('id', t.id, 'nama', t.nama, 'resmi', t.resmi, 'status', t.status) end,
    'keranjang', (select coalesce(sum(jumlah), 0) from public.keranjang where id_pengguna = u.id),
    'tugas', case when u.aktif and u.peran = 'admin' then jsonb_build_object(
      'pembayaran', (select count(*) from public.transaksi where status = 'diperiksa'),
      'kurasi', (select count(*) from public.produk where status = 'menunggu'),
      'mitra', (select count(*) from public.toko where status = 'menunggu'),
      'retur', (select count(*) from public.retur where status in ('diajukan', 'dikirim_balik')),
      'pencairan', (select count(distinct p.id_toko) from public.pesanan p join public.toko k on k.id = p.id_toko where p.status = 'selesai' and p.dicairkan_pada is null and not k.resmi)) end,
    'perlu_kirim', case when t.id is null then 0 else (select count(*) from public.pesanan where id_toko = t.id and status = 'diproses') end);
end $$;
create or replace function public.simpan_profil(p_nama text, p_telepon text) returns void language plpgsql security definer set search_path = '' as $$
begin update public.pengguna set nama = dalam.teks(p_nama, 100, 'Isi nama Anda.'), telepon = dalam.telepon(p_telepon) where id = (dalam.saya()).id; end $$;

-- ===================== KATALOG (boleh tanpa akun) =====================
create or replace function public.beranda() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'baru', (select coalesce(jsonb_agg(to_jsonb(k) order by k.id desc), '[]') from (select * from dalam.kartu order by id desc limit 12) k),
    'brand', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nama', nama, 'n', n) order by resmi desc, nama), '[]') from
      (select t.id, t.nama, t.resmi, count(*) n from public.toko t join dalam.kartu k on k.id_toko = t.id group by t.id order by t.resmi desc, t.nama limit 12) b)) $$;
create or replace function public.katalog(p_cari text default '', p_kategori text default '', p_ukuran text default '', p_urut text default 'baru', p_hal int default 1, p_toko bigint default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare pola text := '%' || replace(replace(replace(left(btrim(coalesce(p_cari, '')), 80), '\', '\\'), '%', '\%'), '_', '\_') || '%'; hasil jsonb;
begin
  select coalesce(jsonb_agg(to_jsonb(x) - 'no' order by x.no), '[]') into hasil from (
    select k.*, row_number() over (order by case when p_urut = 'murah' then k.harga when p_urut = 'mahal' then -k.harga end, k.id desc) no from dalam.kartu k
    where (k.nama ilike pola or k.toko ilike pola or k.kategori ilike pola)
      and (coalesce(p_kategori, '') = '' or k.kategori = p_kategori) and (p_toko is null or k.id_toko = p_toko)
      and (coalesce(p_ukuran, '') = '' or exists (select 1 from public.ukuran_produk u where u.id_produk = k.id and u.ukuran = p_ukuran and u.stok > 0))
    order by no limit 25 offset (greatest(1, least(coalesce(p_hal, 1), 10000)) - 1) * 24) x;
  return jsonb_build_object('produk', case when jsonb_array_length(hasil) > 24 then hasil - 24 else hasil end, 'lanjut', jsonb_array_length(hasil) > 24,
    'ukuran', (select coalesce(jsonb_agg(ukuran order by array_position(array['XS','S','M','L','XL','XXL'], ukuran), ukuran), '[]') from (select distinct u.ukuran from public.ukuran_produk u join dalam.kartu k on k.id = u.id_produk) s));
end $$;
create or replace function public.toko_detail(p_id bigint) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nama', nama, 'deskripsi', deskripsi) from public.toko where id = p_id and status = 'disetujui' $$;
create or replace function public.produk_detail(p_id bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.produk; t public.toko; tayang boolean;
begin
  select * into p from public.produk where id = p_id;
  select * into t from public.toko where id = p.id_toko;
  tayang := p.status = 'tayang' and t.status = 'disetujui';
  -- Produk yang belum tayang hanya bisa diintip pemiliknya dan admin.
  if p.id is null or (not tayang and not coalesce(t.id_pengguna = auth.uid(), false) and not exists (select 1 from public.pengguna where id = auth.uid() and peran = 'admin' and aktif)) then return null; end if;
  return jsonb_build_object('id', p.id, 'nama', p.nama, 'kategori', p.kategori, 'deskripsi', p.deskripsi, 'bahan', p.bahan, 'harga', p.harga, 'gambar', p.gambar, 'status', p.status,
    'tayang', tayang, 'id_toko', t.id, 'toko', t.nama, 'ukuran', dalam.ukuran(p.id),
    'ulasan', (select coalesce(jsonb_agg(jsonb_build_object('nama', g.nama, 'ukuran', i.ukuran, 'bintang', l.bintang, 'isi', l.isi, 'dibuat', l.dibuat) order by l.id desc), '[]') from public.ulasan l join public.pengguna g on g.id = l.id_pengguna join public.item_pesanan i on i.id = l.id_item where l.id_produk = p.id),
    'lain', (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from (select * from dalam.kartu where id <> p.id order by (kategori = p.kategori) desc, id desc limit 4) k));
end $$;

-- ===================== KERANJANG DAN CHECKOUT =====================
create or replace function dalam.isi_keranjang(p_id uuid) returns table (id bigint, jumlah int, id_ukuran bigint, ukuran text, stok int, id_produk bigint, nama text, harga int, gambar text, id_toko bigint, toko text, resmi boolean, halangan text)
language sql stable security definer set search_path = '' as $$
  select k.id, k.jumlah, u.id, u.ukuran, u.stok, p.id, p.nama, p.harga, p.gambar, t.id, t.nama, t.resmi,
    case when p.status <> 'tayang' or t.status <> 'disetujui' then 'Produk ini sudah tidak dijual.' when u.stok < 1 then 'Stok ukuran ini habis.' when k.jumlah > u.stok then 'Stok tinggal ' || u.stok || '.' else '' end
  from public.keranjang k join public.ukuran_produk u on u.id = k.id_ukuran join public.produk p on p.id = u.id_produk join public.toko t on t.id = p.id_toko where k.id_pengguna = p_id order by t.nama, u.id $$;

create or replace function public.keranjang_saya() returns jsonb language plpgsql security definer set search_path = '' as $$
begin return (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from dalam.isi_keranjang((dalam.saya()).id) k); end $$;
create or replace function public.keranjang_tambah(p_ukuran bigint, p_jumlah int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya(); x record; punya int;
begin
  select u.id, u.ukuran, u.stok, p.nama, t.id_pengguna, p.status = 'tayang' and t.status = 'disetujui' as tayang into x
  from public.ukuran_produk u join public.produk p on p.id = u.id_produk join public.toko t on t.id = p.id_toko where u.id = p_ukuran;
  if x.id is null then perform dalam.gagal('Pilih ukuran dulu.'); end if;
  if not x.tayang then perform dalam.gagal('Produk ini belum tayang.'); end if;
  if x.id_pengguna = s.id then perform dalam.gagal('Anda tidak bisa membeli dari toko sendiri. Masuk dengan akun pelanggan.'); end if;
  p_jumlah := greatest(1, least(coalesce(p_jumlah, 1), 99));
  punya := coalesce((select jumlah from public.keranjang where id_pengguna = s.id and id_ukuran = x.id), 0);
  if punya + p_jumlah > x.stok then perform dalam.gagal('Stok ukuran ' || x.ukuran || ' tinggal ' || x.stok || case when punya > 0 then ', dan ' || punya || ' sudah ada di keranjang Anda.' else '.' end); end if;
  insert into public.keranjang as k (id_pengguna, id_ukuran, jumlah) values (s.id, x.id, p_jumlah) on conflict (id_pengguna, id_ukuran) do update set jumlah = k.jumlah + excluded.jumlah;
  return jsonb_build_object('teks', x.nama || ' ukuran ' || x.ukuran || ' masuk keranjang.', 'jumlah', (select sum(jumlah) from public.keranjang where id_pengguna = s.id));
end $$;
create or replace function public.keranjang_ubah(p_id bigint, p_jumlah int) returns void language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya();
begin
  if coalesce(p_jumlah, 0) < 1 then delete from public.keranjang where id = p_id and id_pengguna = s.id;
  else update public.keranjang set jumlah = least(p_jumlah, 99) where id = p_id and id_pengguna = s.id; end if;
end $$;
create or replace function public.info_checkout() returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya();
begin
  return jsonb_build_object('isi', public.keranjang_saya(), 'bank', dalam.setelan('bank_nama'), 'siap_bayar', dalam.setelan('bank_nomor') <> '',
    'ongkir', jsonb_build_object('semarang', dalam.setelan('ongkir_semarang')::int, 'jawa', dalam.setelan('ongkir_jawa')::int, 'luar', dalam.setelan('ongkir_luar')::int),
    'lama', coalesce((select jsonb_build_object('penerima', penerima, 'telepon', telepon, 'alamat', alamat, 'wilayah', wilayah) from public.transaksi where id_pengguna = s.id order by id desc limit 1),
      jsonb_build_object('penerima', s.nama, 'telepon', s.telepon, 'alamat', '', 'wilayah', 'semarang')));
end $$;
create or replace function public.buat_transaksi(p_penerima text, p_telepon text, p_alamat text, p_wilayah text, p_total int) returns text language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya(); i record; t record; v_ongkir int; v_total int; v_kode text; v_id bigint; v_pesanan bigint; n int := 0;
begin
  p_penerima := dalam.teks(p_penerima, 100, 'Isi nama penerima.'); p_telepon := dalam.telepon(p_telepon); p_alamat := dalam.teks(p_alamat, 255);
  if length(p_alamat) < 15 then perform dalam.gagal('Isi alamat lengkap.'); end if;
  if coalesce(p_wilayah, '') not in ('semarang', 'jawa', 'luar') then perform dalam.gagal('Pilih wilayah pengiriman.'); end if;
  if dalam.setelan('bank_nomor') = '' then perform dalam.gagal('Rekening toko belum diisi admin, jadi pesanan belum bisa dibuat.'); end if;
  -- Baris stok ditahan sampai selesai, sehingga dua pembeli tidak bisa merebut barang terakhir yang sama.
  perform 1 from public.keranjang where id_pengguna = s.id for update;
  perform 1 from public.ukuran_produk where id in (select id_ukuran from public.keranjang where id_pengguna = s.id) order by id for update;
  for i in select * from dalam.isi_keranjang(s.id) loop
    if i.halangan <> '' then perform dalam.gagal(i.nama || ' (' || i.ukuran || '): ' || i.halangan); end if;
    n := n + 1;
  end loop;
  if n = 0 then perform dalam.gagal('Keranjang Anda kosong.'); end if;
  v_ongkir := dalam.setelan('ongkir_' || p_wilayah)::int;
  select sum(harga * jumlah) + v_ongkir * count(distinct id_toko) into v_total from dalam.isi_keranjang(s.id);
  if v_total is distinct from p_total then perform dalam.gagal('Harga atau ongkir baru saja berubah. Periksa lagi totalnya.'); end if;
  v_kode := 'TF' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 6));
  insert into public.transaksi (kode, id_pengguna, penerima, telepon, alamat, wilayah, total, batas_bayar)
    values (v_kode, s.id, p_penerima, p_telepon, p_alamat, p_wilayah, v_total, now() + interval '24 hours') returning id into v_id;
  for t in select id_toko, bool_or(resmi) resmi, sum(harga * jumlah)::int subtotal from dalam.isi_keranjang(s.id) group by id_toko loop
    -- Komisi hanya dari harga barang mitra. Toko resmi Techno Fit tidak dipotong.
    insert into public.pesanan (id_transaksi, id_toko, subtotal, ongkir, komisi)
      values (v_id, t.id_toko, t.subtotal, v_ongkir, case when t.resmi then 0 else round(t.subtotal * dalam.setelan('komisi')::numeric / 100)::int end) returning id into v_pesanan;
    insert into public.item_pesanan (id_pesanan, id_produk, ukuran, nama, gambar, harga, jumlah)
      select v_pesanan, k.id_produk, k.ukuran, k.nama, k.gambar, k.harga, k.jumlah from dalam.isi_keranjang(s.id) k where k.id_toko = t.id_toko;
  end loop;
  update public.ukuran_produk u set stok = u.stok - k.jumlah from public.keranjang k where k.id_ukuran = u.id and k.id_pengguna = s.id;
  delete from public.keranjang where id_pengguna = s.id;
  return v_kode;
end $$;

-- ===================== PESANAN PEMBELI =====================
create or replace function dalam.transaksi_saya(p_kode text) returns public.transaksi language plpgsql stable security definer set search_path = '' as $$
declare t public.transaksi;
begin
  select * into t from public.transaksi where kode = p_kode and id_pengguna = (dalam.saya()).id;
  if t.id is null then perform dalam.gagal('Pesanan tidak ditemukan.'); end if;
  return t;
end $$;
/* Pesanan milik pemanggil, dicari dari nomor pesanan per toko. */
create or replace function dalam.pesanan_saya(p_id bigint) returns public.pesanan language plpgsql stable security definer set search_path = '' as $$
declare p public.pesanan;
begin
  select x.* into p from public.pesanan x join public.transaksi t on t.id = x.id_transaksi where x.id = p_id and t.id_pengguna = (dalam.saya()).id;
  if p.id is null then perform dalam.gagal('Pesanan tidak ditemukan.'); end if;
  return p;
end $$;
create or replace function public.pesanan_saya() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('kode', t.kode, 'dibuat', t.dibuat, 'total', t.total, 'status', t.status,
    'isi', (select string_agg(i.jumlah || ' × ' || i.nama, ', ' order by i.id) from public.item_pesanan i join public.pesanan p on p.id = i.id_pesanan where p.id_transaksi = t.id),
    'kirim', (select jsonb_agg(distinct p.status) from public.pesanan p where p.id_transaksi = t.id)) order by t.id desc), '[]') from public.transaksi t where t.id_pengguna = s.id);
end $$;
create or replace function public.transaksi_detail(p_kode text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.transaksi := dalam.transaksi_saya(p_kode);
begin
  return to_jsonb(t) - 'id_pengguna' - 'bukti' || jsonb_build_object(
    'bank', jsonb_build_object('nama', dalam.setelan('bank_nama'), 'nomor', dalam.setelan('bank_nomor'), 'pemilik', dalam.setelan('bank_pemilik')),
    'pesanan', (select jsonb_agg(jsonb_build_object('id', p.id, 'toko', k.nama, 'alamat_toko', case when r.status = 'disetujui' then k.alamat end, 'subtotal', p.subtotal, 'ongkir', p.ongkir, 'status', p.status, 'kurir', p.kurir, 'resi', p.resi, 'dikirim_pada', p.dikirim_pada,
      'retur', r.status, 'tanggapan', r.tanggapan, 'barang', dalam.barang(p.id)) order by p.id) from public.pesanan p join public.toko k on k.id = p.id_toko left join public.retur r on r.id_pesanan = p.id where p.id_transaksi = t.id));
end $$;
create or replace function public.kirim_bukti(p_kode text, p_berkas text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.transaksi := dalam.transaksi_saya(p_kode);
begin
  update public.transaksi set bukti = dalam.berkas('privat', p_berkas), status = 'diperiksa', catatan = '' where id = t.id and status = 'menunggu_bayar';
  if not found then perform dalam.gagal('Pesanan ini tidak lagi menunggu pembayaran.'); end if;
end $$;
create or replace function public.batalkan_transaksi(p_kode text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.transaksi := dalam.transaksi_saya(p_kode);
begin if not dalam.batalkan(t.id, 'Dibatalkan pembeli.') then perform dalam.gagal('Pesanan ini tidak bisa dibatalkan lagi.'); end if; end $$;
create or replace function public.terima_pesanan(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare p public.pesanan := dalam.pesanan_saya(p_id);
begin
  perform 1 from public.pesanan where id = p.id for update;
  update public.pesanan set status = 'selesai', selesai_pada = now() where id = p.id and status = 'dikirim'
    and not exists (select 1 from public.retur r where r.id_pesanan = p.id and r.status <> 'ditolak');
  if not found then perform dalam.gagal('Status pesanan ini sudah berubah.'); end if;
end $$;
create or replace function public.tulis_ulasan(p_item bigint, p_bintang int, p_isi text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya(); i record;
begin
  select x.id, x.id_produk into i from public.item_pesanan x join public.pesanan p on p.id = x.id_pesanan join public.transaksi t on t.id = p.id_transaksi where x.id = p_item and t.id_pengguna = s.id and p.status = 'selesai';
  if i.id is null then perform dalam.gagal('Ulasan hanya untuk pesanan yang sudah selesai.'); end if;
  if coalesce(p_bintang, 0) not between 1 and 5 then perform dalam.gagal('Pilih bintangnya.'); end if;
  insert into public.ulasan (id_item, id_produk, id_pengguna, bintang, isi) values (i.id, i.id_produk, s.id, p_bintang, dalam.teks(p_isi, 500, 'Tulis ulasannya.')) on conflict (id_item) do nothing;
end $$;
create or replace function public.retur_info(p_id bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.pesanan := dalam.pesanan_saya(p_id);
begin
  if p.status <> 'dikirim' or exists (select 1 from public.retur where id_pesanan = p.id) then perform dalam.gagal('Retur hanya untuk pesanan yang sudah dikirim dan belum diselesaikan.'); end if;
  return (select jsonb_build_object('id', p.id, 'subtotal', p.subtotal, 'toko', k.nama, 'kode', t.kode) from public.transaksi t, public.toko k where t.id = p.id_transaksi and k.id = p.id_toko);
end $$;
create or replace function public.ajukan_retur(p_id bigint, p_alasan text, p_rincian text, p_foto text, p_rekening text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.pesanan where id = p_id for update;
  perform public.retur_info(p_id);
  if coalesce(p_alasan, '') not in ('Ukuran tidak pas', 'Barang cacat atau rusak', 'Barang tidak sesuai pesanan') then perform dalam.gagal('Pilih alasan retur.'); end if;
  insert into public.retur (id_pesanan, alasan, rincian, foto, rekening) values (p_id, p_alasan, dalam.teks(p_rincian, 1000, 'Tulis penjelasannya.'), dalam.berkas('privat', p_foto), dalam.teks(p_rekening, 200, 'Isi rekening pengembalian dana.'));
end $$;
create or replace function public.simpan_resi_balik(p_id bigint, p_resi text) returns void language plpgsql security definer set search_path = '' as $$
declare p public.pesanan := dalam.pesanan_saya(p_id);
begin
  update public.retur set resi_balik = dalam.teks(p_resi, 100, 'Isi kurir dan nomor resinya.'), status = 'dikirim_balik' where id_pesanan = p.id and status = 'disetujui';
  if not found then perform dalam.gagal('Retur ini sudah diproses.'); end if;
end $$;

-- ===================== MITRA =====================
create or replace function public.simpan_toko(p_nama text, p_deskripsi text, p_alamat text, p_bank_nama text default '', p_bank_nomor text default '', p_bank_pemilik text default '') returns void language plpgsql security definer set search_path = '' as $$
declare s public.pengguna := dalam.saya(); t public.toko; wajib text;
begin
  select * into t from public.toko where id_pengguna = s.id;
  wajib := case when coalesce(t.resmi, false) then null else 'Lengkapi rekening pencairan.' end;
  p_nama := dalam.teks(p_nama, 80, 'Isi nama toko.'); p_deskripsi := dalam.teks(p_deskripsi, 1000, 'Isi tentang brand.'); p_alamat := dalam.teks(p_alamat, 255, 'Isi alamat toko.');
  p_bank_nama := dalam.teks(p_bank_nama, 50, wajib); p_bank_nomor := dalam.teks(p_bank_nomor, 40, wajib); p_bank_pemilik := dalam.teks(p_bank_pemilik, 100, wajib);
  if t.id is null then
    insert into public.toko (id_pengguna, nama, deskripsi, alamat, bank_nama, bank_nomor, bank_pemilik) values (s.id, p_nama, p_deskripsi, p_alamat, p_bank_nama, p_bank_nomor, p_bank_pemilik);
    update public.pengguna set peran = 'mitra' where id = s.id and peran = 'pembeli';
  else
    update public.toko set nama = p_nama, deskripsi = p_deskripsi, alamat = p_alamat, bank_nama = p_bank_nama, bank_nomor = p_bank_nomor, bank_pemilik = p_bank_pemilik,
      status = case when status = 'ditolak' then 'menunggu' else status end where id = t.id;
  end if;
exception when unique_violation then perform dalam.gagal('Nama toko itu sudah dipakai.');
end $$;
create or replace function public.mitra_toko() returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin return to_jsonb(dalam.toko()) - 'id_pengguna'; end $$;
create or replace function public.mitra_ringkasan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin
  return (select jsonb_build_object('status', t.status, 'catatan', t.catatan, 'perlu', count(*) filter (where status = 'diproses'), 'jalan', count(*) filter (where status = 'dikirim'),
      'bersih', coalesce(sum(subtotal + ongkir - komisi) filter (where status = 'selesai'), 0)) from public.pesanan where id_toko = t.id)
    || jsonb_build_object('tipis', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select p.id, p.nama, u.ukuran, u.stok from public.ukuran_produk u join public.produk p on p.id = u.id_produk where p.id_toko = t.id and p.status = 'tayang' and u.stok < 4 order by u.stok, p.id limit 10) x));
end $$;
create or replace function public.mitra_produk(p_id bigint default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin return (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('ukuran', dalam.ukuran(p.id)) order by p.id desc), '[]') from public.produk p where p.id_toko = t.id and (p_id is null or p.id = p_id)); end $$;
create or replace function public.simpan_produk(p_id bigint, p_nama text, p_kategori text, p_deskripsi text, p_bahan text, p_harga int, p_gambar text, p_ukuran jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare t public.toko := dalam.toko(); lama public.produk; u record; v_status text := case when t.resmi then 'tayang' else 'menunggu' end; nama_ukuran text[] := '{}';
begin
  if p_id is not null then
    select * into lama from public.produk where id = p_id and id_toko = t.id for update;
    if lama.id is null then perform dalam.gagal('Produk ini bukan milik toko Anda.'); end if;
  end if;
  p_nama := dalam.teks(p_nama, 120, 'Isi nama produk.'); p_deskripsi := dalam.teks(p_deskripsi, 2000, 'Isi deskripsi produk.'); p_bahan := dalam.teks(p_bahan, 150, 'Isi bahan produk.');
  if coalesce(p_kategori, '') not in ('Kaos', 'Hoodie', 'Jaket', 'Kemeja', 'Celana', 'Topi') then perform dalam.gagal('Pilih kategori.'); end if;
  if p_harga is null or p_harga not between 1000 and 50000000 then perform dalam.gagal('Harga harus antara Rp1.000 dan Rp50.000.000.'); end if;
  if coalesce(p_gambar, '') = '' then p_gambar := coalesce(lama.gambar, ''); else p_gambar := dalam.berkas('produk', p_gambar); end if;
  if p_gambar = '' then perform dalam.gagal('Pilih gambarnya dulu.'); end if;
  if jsonb_typeof(p_ukuran) is distinct from 'array' or jsonb_array_length(p_ukuran) not between 1 and 30 then perform dalam.gagal('Isi minimal satu ukuran.'); end if;
  -- Perubahan isi produk mitra dikurasi ulang agar yang tayang selalu sudah diperiksa.
  if lama.id is null then
    insert into public.produk (id_toko, nama, kategori, deskripsi, bahan, harga, gambar, status) values (t.id, p_nama, p_kategori, p_deskripsi, p_bahan, p_harga, p_gambar, v_status) returning id into p_id;
  else
    update public.produk set nama = p_nama, kategori = p_kategori, deskripsi = p_deskripsi, bahan = p_bahan, harga = p_harga, gambar = p_gambar, status = v_status, catatan = '' where id = p_id;
  end if;
  for u in select upper(left(btrim(coalesce(x.ukuran, '')), 10)) ukuran, x.lebar, x.panjang, x.stok from jsonb_to_recordset(p_ukuran) as x(ukuran text, lebar numeric, panjang numeric, stok int) loop
    if u.ukuran = '' or u.ukuran = any (nama_ukuran) then perform dalam.gagal('Nama ukuran kosong atau dobel.'); end if;
    if u.lebar is null or u.panjang is null or u.lebar <= 0 or u.lebar > 300 or u.panjang <= 0 or u.panjang > 300 then perform dalam.gagal('Isi lebar dan panjang setiap ukuran dalam cm.'); end if;
    nama_ukuran := nama_ukuran || u.ukuran;
    insert into public.ukuran_produk (id_produk, ukuran, lebar, panjang, stok) values (p_id, u.ukuran, u.lebar, u.panjang, greatest(0, least(coalesce(u.stok, 0), 99999)))
      on conflict (id_produk, ukuran) do update set lebar = excluded.lebar, panjang = excluded.panjang, stok = excluded.stok;
  end loop;
  delete from public.ukuran_produk where id_produk = p_id and ukuran <> all (nama_ukuran);
  return v_status;
end $$;
create or replace function public.simpan_stok(p_id bigint, p_stok jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin
  if not exists (select 1 from public.produk where id = p_id and id_toko = t.id) then perform dalam.gagal('Produk ini bukan milik toko Anda.'); end if;
  update public.ukuran_produk u set stok = greatest(0, least(x.stok, 99999)) from jsonb_to_recordset(p_stok) as x(id bigint, stok int) where u.id = x.id and u.id_produk = p_id and x.stok is not null;
end $$;
create or replace function public.arsip_produk(p_id bigint) returns text language plpgsql security definer set search_path = '' as $$
declare t public.toko := dalam.toko(); v text;
begin
  -- Produk yang diarsipkan harus melewati kurasi lagi, kecuali milik toko resmi.
  update public.produk set status = case when status <> 'arsip' then 'arsip' when t.resmi then 'tayang' else 'menunggu' end where id = p_id and id_toko = t.id returning status into v;
  if v is null then perform dalam.gagal('Produk ini bukan milik toko Anda.'); end if;
  return v;
end $$;
create or replace function public.mitra_pesanan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin
  return (select coalesce(jsonb_agg(to_jsonb(x) - 'id_transaksi' || jsonb_build_object('barang', dalam.barang(x.id)) order by x.status = 'diproses' desc, x.id desc), '[]') from (
    select p.id, p.status, p.kurir, p.resi, a.kode, a.penerima, a.telepon, a.alamat, a.dibayar_pada, r.status retur, r.alasan, r.rincian, r.resi_balik, r.foto
    from public.pesanan p join public.transaksi a on a.id = p.id_transaksi left join public.retur r on r.id_pesanan = p.id where p.id_toko = t.id and a.status = 'lunas' order by p.status = 'diproses' desc, p.id desc limit 100) x);
end $$;
create or replace function public.kirim_pesanan(p_id bigint, p_kurir text, p_resi text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin
  update public.pesanan set status = 'dikirim', kurir = dalam.teks(p_kurir, 50, 'Isi nama kurir.'), resi = dalam.teks(p_resi, 60, 'Isi nomor resi.'), dikirim_pada = now() where id = p_id and id_toko = t.id and status = 'diproses';
  if not found then perform dalam.gagal('Status pesanan ini sudah berubah.'); end if;
end $$;
create or replace function public.mitra_pendapatan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.toko := dalam.toko();
begin
  return jsonb_build_object('resmi', t.resmi, 'bank', t.bank_nama || ' ' || t.bank_nomor, 'baris', (select coalesce(jsonb_agg(jsonb_build_object('kode', a.kode, 'selesai_pada', p.selesai_pada, 'subtotal', p.subtotal, 'ongkir', p.ongkir, 'komisi', p.komisi, 'dicairkan_pada', p.dicairkan_pada) order by p.selesai_pada desc), '[]')
    from public.pesanan p join public.transaksi a on a.id = p.id_transaksi where p.id_toko = t.id and p.status = 'selesai'));
end $$;

/* Laporan: pesanan "selesai" pada tanggal selesainya (WIB). p_admin = true untuk seluruh toko. */
create or replace function public.laporan(p_dari date, p_sampai date, p_admin boolean) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_toko bigint; a timestamptz := p_dari::timestamp at time zone 'Asia/Jakarta'; z timestamptz := (p_sampai + 1)::timestamp at time zone 'Asia/Jakarta';
begin
  if p_admin is true then perform dalam.admin(); else v_toko := (dalam.toko()).id; end if;
  return jsonb_build_object(
    'pesanan', (select coalesce(jsonb_agg(jsonb_build_object('id_toko', p.id_toko, 'toko', k.nama, 'resmi', k.resmi, 'kode', t.kode, 'selesai_pada', p.selesai_pada, 'subtotal', p.subtotal, 'ongkir', p.ongkir, 'komisi', p.komisi, 'dicairkan_pada', p.dicairkan_pada, 'unit', i.unit, 'isi', i.isi) order by p.selesai_pada, p.id), '[]')
      from public.pesanan p join public.transaksi t on t.id = p.id_transaksi join public.toko k on k.id = p.id_toko
      join lateral (select sum(jumlah) unit, string_agg(jumlah || ' x ' || nama || ' (' || ukuran || ')', ', ' order by id) isi from public.item_pesanan where id_pesanan = p.id) i on true
      where p.status = 'selesai' and p.selesai_pada >= a and p.selesai_pada < z and (v_toko is null or p.id_toko = v_toko)),
    'produk', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select max(i.nama) nama, k.nama toko, k.resmi, sum(i.jumlah) unit, sum(i.jumlah * i.harga) nilai from public.item_pesanan i join public.pesanan p on p.id = i.id_pesanan join public.toko k on k.id = p.id_toko
      where p.status = 'selesai' and p.selesai_pada >= a and p.selesai_pada < z and (v_toko is null or p.id_toko = v_toko) group by i.id_produk, k.id order by nilai desc, unit desc) x),
    'kembali', (select jsonb_build_object('n', count(*), 'nilai', coalesce(sum(p.subtotal), 0)) from public.pesanan p join public.transaksi t on t.id = p.id_transaksi where p.status = 'dikembalikan' and t.dibuat >= a and t.dibuat < z and (v_toko is null or p.id_toko = v_toko)));
end $$;

-- ===================== ADMIN =====================
create or replace function public.admin_ringkasan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare awal timestamptz := date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
begin
  perform dalam.admin();
  return (select jsonb_build_object('n', count(*), 'barang', coalesce(sum(p.subtotal), 0), 'komisi', coalesce(sum(p.komisi), 0), 'sendiri', coalesce(sum(p.subtotal) filter (where k.resmi), 0)) from public.pesanan p join public.toko k on k.id = p.id_toko where p.status = 'selesai' and p.selesai_pada >= awal)
    || jsonb_build_object('rekening', dalam.setelan('bank_nomor') <> '', 'laku', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select max(i.nama) nama, k.nama toko, sum(i.jumlah) n, sum(i.jumlah * i.harga) uang from public.item_pesanan i join public.pesanan p on p.id = i.id_pesanan join public.toko k on k.id = p.id_toko where p.status = 'selesai' group by i.id_produk, k.id order by n desc limit 5) x));
end $$;
create or replace function public.admin_pembayaran() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return jsonb_build_object('bank', dalam.setelan('bank_nama') || ' ' || dalam.setelan('bank_nomor'), 'daftar', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'kode', t.kode, 'nama', g.nama, 'total', t.total, 'dibuat', t.dibuat, 'bukti', t.bukti) order by t.id), '[]') from public.transaksi t join public.pengguna g on g.id = t.id_pengguna where t.status = 'diperiksa'));
end $$;
create or replace function public.periksa_pembayaran(p_id bigint, p_terima boolean, p_catatan text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  perform dalam.admin();
  if p_terima then
    update public.transaksi set status = 'lunas', dibayar_pada = now() where id = p_id and status = 'diperiksa';
    if not found then perform dalam.gagal('Pembayaran ini sudah diproses.'); end if;
    update public.pesanan set status = 'diproses' where id_transaksi = p_id;
  else
    update public.transaksi set status = 'menunggu_bayar', catatan = 'Bukti ditolak: ' || dalam.teks(p_catatan, 200, 'Tulis alasan penolakannya.'), batas_bayar = now() + interval '24 hours' where id = p_id and status = 'diperiksa';
    if not found then perform dalam.gagal('Pembayaran ini sudah diproses.'); end if;
  end if;
end $$;
create or replace function public.admin_kurasi() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('toko', t.nama, 'status_toko', t.status, 'ukuran', dalam.ukuran(p.id)) order by p.id), '[]') from public.produk p join public.toko t on t.id = p.id_toko where p.status = 'menunggu');
end $$;
create or replace function public.kurasi_produk(p_id bigint, p_terima boolean, p_catatan text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  perform dalam.admin();
  update public.produk set status = case when p_terima then 'tayang' else 'ditolak' end, catatan = case when p_terima then '' else dalam.teks(p_catatan, 255, 'Tulis alasan penolakannya.') end where id = p_id and status = 'menunggu';
  if not found then perform dalam.gagal('Produk ini sudah diproses.'); end if;
end $$;
create or replace function public.admin_mitra() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'nama', t.nama, 'deskripsi', t.deskripsi, 'alamat', t.alamat, 'status', t.status, 'orang', g.nama, 'email', g.email, 'telepon', g.telepon,
    'n', (select count(*) from public.produk p where p.id_toko = t.id and p.status = 'tayang')) order by t.status = 'menunggu' desc, t.id desc), '[]') from public.toko t join public.pengguna g on g.id = t.id_pengguna where not t.resmi);
end $$;
create or replace function public.atur_mitra(p_id bigint, p_terima boolean, p_catatan text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  perform dalam.admin();
  update public.toko set status = case when p_terima then 'disetujui' else 'ditolak' end, catatan = case when p_terima then '' else dalam.teks(p_catatan, 255, 'Tulis alasannya.') end where id = p_id and not resmi;
end $$;
create or replace function public.admin_pesanan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') from (select p.id, t.kode, t.dibuat, t.penerima, t.telepon, k.nama toko, p.subtotal, p.ongkir, p.komisi, case when t.status = 'diperiksa' then 'diperiksa' else p.status end status
    from public.pesanan p join public.transaksi t on t.id = p.id_transaksi join public.toko k on k.id = p.id_toko order by p.id desc limit 200) x);
end $$;
create or replace function public.kembalikan_dana(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform dalam.admin();
  update public.pesanan set status = 'dikembalikan' where id = p_id and status = 'diproses';
  if not found then perform dalam.gagal('Hanya pesanan yang belum dikirim yang bisa dibatalkan.'); end if;
  perform dalam.kembalikan_stok(p_id);
end $$;
create or replace function public.admin_retur() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.status in ('diajukan', 'dikirim_balik') desc, x.id desc), '[]') from (select r.*, p.subtotal, t.kode, t.penerima, t.telepon, k.nama toko from public.retur r join public.pesanan p on p.id = r.id_pesanan
    join public.transaksi t on t.id = p.id_transaksi join public.toko k on k.id = p.id_toko order by r.status in ('diajukan', 'dikirim_balik') desc, r.id desc limit 100) x);
end $$;
create or replace function public.tangani_retur(p_id bigint, p_aksi text, p_tanggapan text default '') returns void language plpgsql security definer set search_path = '' as $$
declare v_pesanan bigint;
begin
  perform dalam.admin();
  if p_aksi = 'selesai' then
    update public.retur set status = 'selesai' where id = p_id and status = 'dikirim_balik' returning id_pesanan into v_pesanan;
    update public.pesanan set status = 'dikembalikan' where id = v_pesanan;
  elsif p_aksi in ('setuju', 'tolak') then
    p_tanggapan := dalam.teks(p_tanggapan, 255, case when p_aksi = 'tolak' then 'Tulis alasan penolakannya.' end);
    update public.retur set status = case when p_aksi = 'setuju' then 'disetujui' else 'ditolak' end, tanggapan = p_tanggapan where id = p_id and status = 'diajukan' returning id_pesanan into v_pesanan;
  end if;
  if v_pesanan is null then perform dalam.gagal('Retur ini sudah diproses.'); end if;
end $$;
create or replace function public.admin_pencairan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform dalam.admin();
  return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select k.id, k.nama, k.bank_nama, k.bank_nomor, k.bank_pemilik, sum(p.subtotal) barang, sum(p.ongkir) ongkir, sum(p.komisi) komisi, count(*) n, jsonb_agg(p.id) pesanan
    from public.pesanan p join public.toko k on k.id = p.id_toko where p.status = 'selesai' and p.dicairkan_pada is null and not k.resmi group by k.id order by min(p.selesai_pada)) x);
end $$;
/* Hanya pesanan yang tadi tampil di layar yang ditandai, bukan yang baru selesai sesudahnya. */
create or replace function public.cairkan(p_toko bigint, p_pesanan bigint[]) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform dalam.admin();
  update public.pesanan set dicairkan_pada = now() where id_toko = p_toko and status = 'selesai' and dicairkan_pada is null and id = any (p_pesanan);
  get diagnostics n = row_count;
  if n = 0 then perform dalam.gagal('Tidak ada yang berubah.'); end if;
  return n;
end $$;
create or replace function public.admin_pengguna() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform dalam.admin(); return (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select * from public.pengguna order by dibuat desc limit 300) x); end $$;
create or replace function public.atur_pengguna(p_id uuid, p_aktif boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform dalam.admin();
  update public.pengguna set aktif = p_aktif where id = p_id and peran <> 'admin';
  if not found then perform dalam.gagal('Akun admin tidak bisa diubah dari sini.'); end if;
end $$;
/* Lupa sandi dibantu admin: sandi sementara dibuat acak, dan semua perangkat akun itu dikeluarkan. */
create or replace function public.sandi_baru(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare v text := 'tf-' || left(replace(gen_random_uuid()::text, '-', ''), 10);
begin
  perform dalam.admin();
  if not exists (select 1 from public.pengguna where id = p_id and peran <> 'admin') then perform dalam.gagal('Akun admin tidak bisa diubah dari sini.'); end if;
  update auth.users set encrypted_password = extensions.crypt(v, extensions.gen_salt('bf')), updated_at = now() where id = p_id;
  delete from auth.sessions where user_id = p_id;
  return v;
end $$;
create or replace function public.admin_pengaturan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform dalam.admin(); return (select jsonb_object_agg(kunci, nilai) from public.pengaturan); end $$;
create or replace function public.simpan_pengaturan(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  perform dalam.admin();
  foreach k in array array['bank_nama', 'bank_nomor', 'bank_pemilik', 'kontak'] loop
    update public.pengaturan set nilai = dalam.teks(p ->> k, 100, 'Lengkapi rekening dan nomor WhatsApp.') where kunci = k;
  end loop;
  foreach k in array array['komisi', 'ongkir_semarang', 'ongkir_jawa', 'ongkir_luar'] loop
    if coalesce(p ->> k, '') !~ '^\d{1,7}$' or (p ->> k)::int > (case when k = 'komisi' then 100 else 1000000 end) then perform dalam.gagal('Komisi atau ongkir belum benar.'); end if;
    update public.pengaturan set nilai = (p ->> k)::int::text where kunci = k;
  end loop;
end $$;

-- ===================== GAMBAR =====================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('produk', 'produk', true, 4194304, array['image/jpeg', 'image/png', 'image/webp']),
  ('privat', 'privat', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
/* Bukti transfer dan foto retur: hanya pengunggah, admin, dan penjual yang barangnya diretur. */
create or replace function public.boleh_lihat_berkas(p_nama text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(p_nama, '/', 1) = auth.uid()::text
    or exists (select 1 from public.pengguna where id = auth.uid() and peran = 'admin' and aktif)
    or exists (select 1 from public.retur r join public.pesanan p on p.id = r.id_pesanan join public.toko k on k.id = p.id_toko where r.foto = p_nama and k.id_pengguna = auth.uid()) $$;
create or replace function public.boleh_unggah(p_wadah text, p_nama text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(p_nama, '/', 1) = auth.uid()::text and exists (select 1 from public.pengguna where id = auth.uid() and aktif)
    and (p_wadah = 'privat' or (p_wadah = 'produk' and exists (select 1 from public.toko where id_pengguna = auth.uid()))) $$;
drop policy if exists technofit_unggah on storage.objects;
create policy technofit_unggah on storage.objects for insert to authenticated with check (bucket_id in ('produk', 'privat') and public.boleh_unggah(bucket_id, name));
drop policy if exists technofit_lihat on storage.objects;
create policy technofit_lihat on storage.objects for select to authenticated using (bucket_id = 'privat' and public.boleh_lihat_berkas(name));

-- ===================== ADMIN PERTAMA =====================
/* Dijalankan sekali dari SQL Editor setelah akun didaftarkan lewat web: select jadikan_admin('email@anda.com'); */
create or replace function public.jadikan_admin(p_email text) returns text language plpgsql security definer set search_path = '' as $$
declare u public.pengguna; v_toko bigint; v_produk bigint; p record;
begin
  select * into u from public.pengguna where lower(email) = lower(btrim(p_email));
  if u.id is null then raise exception 'Akun % belum ada. Daftar dulu lewat web, lalu jalankan lagi.', p_email; end if;
  update public.pengguna set peran = 'admin' where id = u.id;
  if exists (select 1 from public.toko where resmi) then return 'Akun ' || u.email || ' sekarang admin.'; end if;
  insert into public.toko (id_pengguna, nama, deskripsi, alamat, resmi, status) values (u.id, 'Techno Fit', 'Koleksi streetwear resmi Techno Fit.', 'Semarang, Jawa Tengah', true, 'disetujui') returning id into v_toko;
  for p in select * from jsonb_to_recordset('[
    {"nama":"Kaos Boxy TF Hitam","kategori":"Kaos","gambar":"awal/kaos-hitam","bahan":"Katun combed 24s","deskripsi":"Kaos potongan boxy dengan monogram TF di dada. Bahunya jatuh dan badannya lega.","ukuran":[["S",52,66,12],["M",55,69,18],["L",58,72,18],["XL",61,75,10]]},
    {"nama":"Hoodie Pullover TF","kategori":"Hoodie","gambar":"awal/hoodie-arang","bahan":"Cotton fleece","deskripsi":"Hoodie polos warna arang dengan saku kanguru dan monogram kecil di dada kiri.","ukuran":[["M",57,68,10],["L",60,71,12],["XL",63,74,8]]},
    {"nama":"Kaos Lengan Panjang Garis Merah","kategori":"Kaos","gambar":"awal/lengan-panjang","bahan":"Katun combed 24s","deskripsi":"Kaos lengan panjang putih tulang dengan dua garis miring khas Techno Fit di dada.","ukuran":[["S",51,67,8],["M",54,70,14],["L",57,73,14],["XL",60,76,6]]},
    {"nama":"Coach Jacket Merah Bata","kategori":"Jaket","gambar":"awal/coach-jacket","bahan":"Taslan dengan furing","deskripsi":"Jaket ringan berkerah dengan kancing jepret, cocok untuk naik motor sore hari.","ukuran":[["M",58,69,8],["L",61,72,10],["XL",64,75,6]]},
    {"nama":"Celana Cargo Arang","kategori":"Celana","gambar":"awal/cargo","bahan":"Ripstop","deskripsi":"Celana cargo potongan lurus dengan dua saku samping dan pinggang karet.","ukuran":[["M",38,98,9],["L",40,100,12],["XL",43,102,9]]},
    {"nama":"Topi TF Lima Panel","kategori":"Topi","gambar":"awal/topi","bahan":"Kanvas","deskripsi":"Topi lima panel dengan bordir monogram TF dan pengatur ukuran di belakang.","ukuran":[["ALL SIZE",28,17,25]]}
  ]'::jsonb) as x(nama text, kategori text, gambar text, bahan text, deskripsi text, ukuran jsonb) loop
    insert into public.produk (id_toko, nama, kategori, deskripsi, bahan, harga, gambar, status) values (v_toko, p.nama, p.kategori, p.deskripsi, p.bahan, 149000, p.gambar, 'tayang') returning id into v_produk;
    insert into public.ukuran_produk (id_produk, ukuran, lebar, panjang, stok) select v_produk, e ->> 0, (e ->> 1)::numeric, (e ->> 2)::numeric, (e ->> 3)::int from jsonb_array_elements(p.ukuran) e;
  end loop;
  return 'Akun ' || u.email || ' sekarang admin. Toko resmi dan 6 produk awal sudah dibuat.';
exception when unique_violation then raise exception 'Akun ini sudah punya toko mitra. Pakai akun lain untuk admin.';
end $$;

-- ===================== IZIN MEMANGGIL FUNGSI =====================
do $$ declare f record; tamu text[] := array['info_umum', 'beranda', 'katalog', 'toko_detail', 'produk_detail'];
  anggota text[] := array['simpan_profil','keranjang_saya','keranjang_tambah','keranjang_ubah','info_checkout','buat_transaksi','pesanan_saya','transaksi_detail','kirim_bukti','batalkan_transaksi','terima_pesanan','tulis_ulasan','retur_info','ajukan_retur','simpan_resi_balik',
    'simpan_toko','mitra_toko','mitra_ringkasan','mitra_produk','simpan_produk','simpan_stok','arsip_produk','mitra_pesanan','kirim_pesanan','mitra_pendapatan','laporan','boleh_lihat_berkas','boleh_unggah',
    'admin_ringkasan','admin_pembayaran','periksa_pembayaran','admin_kurasi','kurasi_produk','admin_mitra','atur_mitra','admin_pesanan','kembalikan_dana','admin_retur','tangani_retur','admin_pencairan','cairkan','admin_pengguna','atur_pengguna','sandi_baru','admin_pengaturan','simpan_pengaturan'];
begin
  for f in select p.oid::regprocedure::text as nama, p.proname::text as pendek from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any (tamu || anggota || array['jadikan_admin']) loop
    execute 'revoke all on function ' || f.nama || ' from public, anon, authenticated';
    if f.pendek = any (tamu) then execute 'grant execute on function ' || f.nama || ' to anon, authenticated';
    elsif f.pendek = any (anggota) then execute 'grant execute on function ' || f.nama || ' to authenticated'; end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
select 'Database Techno Fit siap.' as hasil;
