# Seasonal JKS – SP Kebayoran

Form HP untuk salesman menandai tiap toko di JKS-nya: **bisa beli seasonal / tidak**.
Semua jawaban masuk satu database (Supabase), admin bisa export ke Excel.

## Setup (sekali)

1. **Supabase**: buat project → SQL Editor → jalankan isi `supabase/schema.sql`.
   Ambil `Project URL` dan `service_role key` (Settings → API).
2. **GitHub**: push folder ini ke repo baru.
3. **Vercel**: Import repo → isi Environment Variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PIN` (PIN bebas, buat buka halaman admin)
4. Deploy. Selesai.

## Pemakaian

- Salesman buka `https://<domain>/` → pilih nama → tap **Bisa** / **Tidak** per toko (tap lagi = batalkan).
  Link langsung per salesman: `https://<domain>/form/<Id Salesman>` (bisa dishare lewat WA).
- Filter: hari (chip), minggu (1&3 / 2&4 / tiap minggu), status jawaban, dan cari nama/alamat.
- Admin: `https://<domain>/admin` → masukkan PIN → lihat progres per salesman → **Export ke Excel**.
  Excel berisi 3 sheet: `Rekap Salesman`, `Detail JKS`, `Bisa Seasonal`.

## Update JKS (toko/rute berubah)

```bash
pip install pandas openpyxl
python3 scripts/build_stores.py path/ke/JKS_baru.xlsx   # menimpa data/stores.json
git add data/stores.json && git commit -m "update JKS" && git push
```

Jawaban lama tetap aman (key = Id Salesman + Id Pelanggan). Ganti `DEPO` di script kalau mau depo lain.

## Catatan

- Akses tulis database hanya lewat server (service role + RLS aktif), key tidak pernah sampai ke HP.
- Salesman tidak pakai password; siapa pun yang tahu link bisa mengisi. Kalau perlu dikunci per salesman, tinggal tambah PIN per salesman.
- Lokal: `cp .env.example .env.local`, isi, lalu `npm install && npm run dev`.
