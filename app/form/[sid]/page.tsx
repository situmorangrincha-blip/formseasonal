'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';

type Store = {
  sid: string;
  cid: string;
  n: string;
  a: string;
  kel: string;
  kec: string;
  h: string[];
  w: string;
  no: number;
  cc: string;
  st: string;
  lat: number | null;
  lng: number | null;
};
type Ans = 'bisa' | 'tidak';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function FormPage({ params }: { params: { sid: string } }) {
  const sid = params.sid;
  const [name, setName] = useState('');
  const [stores, setStores] = useState<Store[]>([]);
  const [answers, setAnswers] = useState<Record<string, Ans>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  const [day, setDay] = useState('Semua');
  const [week, setWeek] = useState('Semua');
  const [status, setStatus] = useState('Semua');
  const [q, setQ] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/stores?sid=${encodeURIComponent(sid)}`, { cache: 'no-store' })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Gagal memuat data');
        return j;
      })
      .then((j) => {
        if (!alive) return;
        setName(j.name);
        setStores(j.stores);
        setAnswers(j.answers);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [sid]);

  function showToast(msg: string) {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3500);
  }

  async function choose(cid: string, val: Ans) {
    const prev = answers[cid];
    const next: Ans | null = prev === val ? null : val; // tap lagi = batalkan
    setAnswers((a) => {
      const n = { ...a };
      if (next) n[cid] = next;
      else delete n[cid];
      return n;
    });
    setSaving((s) => ({ ...s, [cid]: true }));
    try {
      const r = await fetch('/api/answer', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sid, cid, answer: next }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || 'Gagal menyimpan');
      }
    } catch (e) {
      // kembalikan ke pilihan sebelumnya
      setAnswers((a) => {
        const n = { ...a };
        if (prev) n[cid] = prev;
        else delete n[cid];
        return n;
      });
      showToast(`Gagal simpan, cek sinyal lalu coba lagi. (${(e as Error).message})`);
    } finally {
      setSaving((s) => {
        const n = { ...s };
        delete n[cid];
        return n;
      });
    }
  }

  const weeks = useMemo(() => [...new Set(stores.map((s) => s.w))].sort(), [stores]);

  const dayStats = useMemo(() => {
    const m: Record<string, { t: number; d: number }> = {};
    for (const d of DAYS) m[d] = { t: 0, d: 0 };
    for (const s of stores)
      for (const d of s.h) {
        if (!m[d]) continue;
        m[d].t += 1;
        if (answers[s.cid]) m[d].d += 1;
      }
    return m;
  }, [stores, answers]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return stores.filter((s) => {
      if (day !== 'Semua' && !s.h.includes(day)) return false;
      if (week !== 'Semua' && s.w !== week) return false;
      const a = answers[s.cid];
      if (status === 'Belum' && a) return false;
      if (status === 'Bisa' && a !== 'bisa') return false;
      if (status === 'Tidak' && a !== 'tidak') return false;
      if (t && !(`${s.n} ${s.a} ${s.cid}`.toLowerCase().includes(t))) return false;
      return true;
    });
  }, [stores, answers, day, week, status, q]);

  const total = stores.length;
  const done = stores.filter((s) => answers[s.cid]).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const days = DAYS.filter((d) => dayStats[d]?.t > 0);

  if (loading) return <div className="wrap"><div className="empty">Memuat…</div></div>;
  if (error)
    return (
      <div className="wrap">
        <Link href="/" className="back">‹</Link>
        <div className="err">{error}</div>
      </div>
    );

  return (
    <div className="wrap">
      <div className="top">
        <div className="top-row">
          <Link href="/" className="back" aria-label="Kembali">‹</Link>
          <h2>{name}</h2>
          <span className="prog-txt">{done}/{total} · {pct}%</span>
        </div>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="chips">
          <button className={`chip ${day === 'Semua' ? 'on' : ''}`} onClick={() => setDay('Semua')}>
            Semua<small>{done}/{total}</small>
          </button>
          {days.map((d) => (
            <button key={d} className={`chip ${day === d ? 'on' : ''}`} onClick={() => setDay(d)}>
              {d}<small>{dayStats[d].d}/{dayStats[d].t}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="filters">
        <input
          className="search"
          type="search"
          placeholder="Cari nama toko / alamat…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={week} onChange={(e) => setWeek(e.target.value)} aria-label="Filter minggu">
          <option value="Semua">Semua minggu</option>
          {weeks.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter jawaban">
          <option value="Semua">Semua jawaban</option>
          <option value="Belum">Belum diisi</option>
          <option value="Bisa">Bisa seasonal</option>
          <option value="Tidak">Tidak</option>
        </select>
      </div>
      <div className="result-info">{filtered.length} toko ditampilkan</div>

      {filtered.length === 0 && <div className="empty">Tidak ada toko untuk filter ini.</div>}

      {filtered.map((s, i) => {
        const a = answers[s.cid];
        const head = day === 'Semua' && (i === 0 || filtered[i - 1].h[0] !== s.h[0]);
        return (
          <div key={s.cid}>
            {head && <div className="day-head">{s.h.join(' & ')}</div>}
            <div className={`card ${a === 'bisa' ? 'yes' : a === 'tidak' ? 'no' : ''}`}>
              <div className="c-name">{s.n}</div>
              <div className="c-addr">{s.a}{s.kel ? `, ${s.kel}` : ''}</div>
              <div className="tags">
                <span className="tag">{s.h.join(' & ')}</span>
                <span className="tag">{s.w}</span>
                <span className="tag">#{s.no}</span>
                <span className="tag">{s.cc}</span>
                {s.lat && s.lng ? (
                  <span className="tag">
                    <a href={`https://www.google.com/maps?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">Maps</a>
                  </span>
                ) : null}
              </div>
              <div className="btns">
                <button
                  className={`btn yes ${a === 'bisa' ? 'on' : ''}`}
                  disabled={!!saving[s.cid]}
                  onClick={() => choose(s.cid, 'bisa')}
                >
                  ✓ Bisa
                </button>
                <button
                  className={`btn no ${a === 'tidak' ? 'on' : ''}`}
                  disabled={!!saving[s.cid]}
                  onClick={() => choose(s.cid, 'tidak')}
                >
                  ✕ Tidak
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
