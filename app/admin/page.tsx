'use client';

import { useState } from 'react';
import Link from 'next/link';

type Row = { sid: string; name: string; total: number; bisa: number; tidak: number; belum: number };

export default function Admin() {
  const [pin, setPin] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/summary', { headers: { 'x-admin-pin': pin }, cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Gagal');
      setRows(j.rows);
    } catch (e) {
      setRows(null);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function exportXlsx() {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/export', { headers: { 'x-admin-pin': pin }, cache: 'no-store' });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || 'Gagal export');
      }
      const blob = await r.blob();
      const cd = r.headers.get('content-disposition') || '';
      const fn = /filename="([^"]+)"/.exec(cd)?.[1] || 'Seasonal_SP_Kebayoran.xlsx';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fn;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const sum = (k: keyof Row) => (rows ?? []).reduce((a, r) => a + (r[k] as number), 0);

  return (
    <div className="wrap">
      <div className="hero">
        <Link href="/" className="back">‹</Link>
        <h1>Admin – Rekap Seasonal</h1>
      </div>

      <div className="panel">
        <label>PIN admin</label>
        <input
          type="password"
          inputMode="text"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && pin && load()}
          placeholder="Masukkan PIN"
        />
        <button className="primary" disabled={!pin || busy} onClick={load}>
          {busy ? 'Memproses…' : 'Lihat rekap'}
        </button>
        {err && <div className="err">{err}</div>}
      </div>

      {rows && (
        <>
          <div className="panel">
            <div className="tbl-scroll">
              <table className="tbl">
                <thead>
                  <tr><th>Salesman</th><th>Toko</th><th>Bisa</th><th>Tidak</th><th>Belum</th><th>%</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.sid}>
                      <td>{r.name}</td>
                      <td>{r.total}</td>
                      <td>{r.bisa}</td>
                      <td>{r.tidak}</td>
                      <td>{r.belum}</td>
                      <td>{r.total ? Math.round(((r.bisa + r.tidak) / r.total) * 100) : 0}%</td>
                    </tr>
                  ))}
                  <tr className="total">
                    <td>Total</td>
                    <td>{sum('total')}</td>
                    <td>{sum('bisa')}</td>
                    <td>{sum('tidak')}</td>
                    <td>{sum('belum')}</td>
                    <td>{sum('total') ? Math.round(((sum('bisa') + sum('tidak')) / sum('total')) * 100) : 0}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="panel">
            <button className="primary green" disabled={busy} onClick={exportXlsx}>
              {busy ? 'Menyiapkan…' : '⬇ Export ke Excel'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
