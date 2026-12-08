"""
Bikin data/stores.json dari Excel JKS.
Pakai:  python3 scripts/build_stores.py path/ke/JKS.xlsx
Kalau JKS berubah (rute baru / toko baru), jalankan ulang lalu commit data/stores.json.
Jawaban yang sudah masuk di database TIDAK hilang (key = Id Salesman + Id Pelanggan).
"""
import sys, json, re
import pandas as pd

DEPO = "SP KEBAYORAN"
src = sys.argv[1] if len(sys.argv) > 1 else "JKS.xlsx"
df = pd.read_excel(src, dtype=str).fillna("")
df = df[df["Depo"].str.strip().str.upper() == DEPO]

HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]

def parse_hari(v):
    t = v.upper()
    days = [h for h in HARI if h.upper() in t]
    # urutkan sesuai urutan muncul di teks
    days.sort(key=lambda h: t.index(h.upper()))
    m = re.search(r"MINGGU\s*(\d)\s*&\s*(\d)", t)
    minggu = f"Minggu {m.group(1)}&{m.group(2)}" if m else "Tiap minggu"
    return days, minggu

def num(x):
    try:
        return round(float(x), 6)
    except Exception:
        return None

rows = []
for _, r in df.iterrows():
    days, minggu = parse_hari(r["Hari Kunj"])
    if not days:
        continue
    try:
        no = int(float(r["No Urut"]))
    except Exception:
        no = 0
    rows.append({
        "sid": r["Id Salesman"].strip(),
        "sn": r["Nama Salesman"].strip(),
        "tipe": r["Tipe Sales"].strip(),
        "h": days,
        "w": minggu,
        "no": no,
        "cid": r["Id Pelanggan"].strip(),
        "n": r["Nama Pelanggan"].strip(),
        "a": r["Alamat"].strip(),
        "kel": r["Kelurahan"].strip(),
        "kec": r["Kecamatan"].strip(),
        "cc": r["CC1"].strip(),
        "cc2": r["CC2"].strip(),
        "st": r["Status"].strip(),
        "lat": num(r["Latitude"]),
        "lng": num(r["Longitude"]),
    })

with open("data/stores.json", "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(rows)} baris JKS, {len(set(r['sid'] for r in rows))} salesman -> data/stores.json")
