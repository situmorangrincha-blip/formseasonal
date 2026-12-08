import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { STORES, getSalesmen, dayIndex } from '@/lib/data';
import { adminOk, fail, fetchAllAnswers } from '@/lib/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const GREEN = 'FFD9F2E3';
const RED = 'FFFADBD8';
const HEAD = 'FF1F3A5F';

function wib(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false });
}

function styleHeader(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  row.height = 24;
  row.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEAD } };
  });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
}

export async function GET(req: NextRequest) {
  if (!adminOk(req)) return NextResponse.json({ error: 'PIN salah' }, { status: 401 });
  try {
    const answers = await fetchAllAnswers();
    const amap = new Map(answers.map((a) => [`${a.salesman_id}|${a.customer_id}`, a]));

    const sorted = [...STORES].sort(
      (a, b) => a.sn.localeCompare(b.sn) || dayIndex(a) - dayIndex(b) || a.no - b.no
    );

    const cols = [
      { header: 'Salesman', key: 'sn', width: 24 },
      { header: 'ID Salesman', key: 'sid', width: 13 },
      { header: 'Hari', key: 'h', width: 14 },
      { header: 'Minggu', key: 'w', width: 13 },
      { header: 'No Urut', key: 'no', width: 8 },
      { header: 'ID Pelanggan', key: 'cid', width: 20 },
      { header: 'Nama Toko', key: 'n', width: 30 },
      { header: 'Alamat', key: 'a', width: 42 },
      { header: 'Kelurahan', key: 'kel', width: 18 },
      { header: 'Kecamatan', key: 'kec', width: 18 },
      { header: 'Kategori', key: 'cc', width: 14 },
      { header: 'Sub Kategori', key: 'cc2', width: 28 },
      { header: 'Status', key: 'st', width: 8 },
      { header: 'Bisa Beli Seasonal?', key: 'ans', width: 18 },
      { header: 'Terakhir Diisi (WIB)', key: 'upd', width: 20 },
    ];

    const wb = new ExcelJS.Workbook();
    wb.created = new Date();

    // ---- Sheet 1: Rekap per salesman
    const rekap = wb.addWorksheet('Rekap Salesman');
    rekap.columns = [
      { header: 'Salesman', key: 'name', width: 26 },
      { header: 'Total Toko', key: 'total', width: 12 },
      { header: 'Bisa', key: 'bisa', width: 10 },
      { header: 'Tidak', key: 'tidak', width: 10 },
      { header: 'Belum Diisi', key: 'belum', width: 13 },
      { header: '% Terisi', key: 'pct', width: 10 },
    ];
    let gT = 0, gB = 0, gN = 0;
    for (const sm of getSalesmen()) {
      const mine = sorted.filter((s) => s.sid === sm.sid);
      let bisa = 0, tidak = 0;
      for (const s of mine) {
        const a = amap.get(`${s.sid}|${s.cid}`);
        if (a?.answer === 'bisa') bisa++;
        else if (a?.answer === 'tidak') tidak++;
      }
      gT += mine.length; gB += bisa; gN += tidak;
      rekap.addRow({
        name: sm.name, total: mine.length, bisa, tidak,
        belum: mine.length - bisa - tidak,
        pct: mine.length ? (bisa + tidak) / mine.length : 0,
      });
    }
    const tot = rekap.addRow({
      name: 'TOTAL', total: gT, bisa: gB, tidak: gN, belum: gT - gB - gN,
      pct: gT ? (gB + gN) / gT : 0,
    });
    tot.font = { bold: true };
    rekap.getColumn('pct').numFmt = '0%';
    styleHeader(rekap);

    // ---- Sheet 2: Detail semua toko
    const detail = wb.addWorksheet('Detail JKS');
    detail.columns = cols;
    // ---- Sheet 3: Hanya yang bisa seasonal
    const bisaWs = wb.addWorksheet('Bisa Seasonal');
    bisaWs.columns = cols;

    for (const s of sorted) {
      const a = amap.get(`${s.sid}|${s.cid}`);
      const label = a ? (a.answer === 'bisa' ? 'Bisa' : 'Tidak') : 'Belum diisi';
      const data = {
        sn: s.sn, sid: s.sid, h: s.h.join(' & '), w: s.w, no: s.no, cid: s.cid,
        n: s.n, a: s.a, kel: s.kel, kec: s.kec, cc: s.cc, cc2: s.cc2, st: s.st,
        ans: label, upd: wib(a?.updated_at),
      };
      const r = detail.addRow(data);
      const cell = r.getCell('ans');
      if (label === 'Bisa') cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } };
      if (label === 'Tidak') cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED } };
      if (label === 'Bisa') bisaWs.addRow(data);
    }
    for (const ws of [detail, bisaWs]) {
      styleHeader(ws);
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
      ws.getColumn('cid').numFmt = '@';
      ws.getColumn('sid').numFmt = '@';
    }

    const buf = await wb.xlsx.writeBuffer();
    const stamp = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    return new Response(buf as ArrayBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Seasonal_SP_Kebayoran_${stamp}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return fail(e);
  }
}
