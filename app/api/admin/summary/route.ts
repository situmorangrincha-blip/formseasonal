import { NextRequest, NextResponse } from 'next/server';
import { STORES, getSalesmen } from '@/lib/data';
import { adminOk, fail, fetchAllAnswers } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!adminOk(req)) return NextResponse.json({ error: 'PIN salah' }, { status: 401 });
  try {
    const answers = await fetchAllAnswers();
    const valid = new Set(STORES.map((s) => `${s.sid}|${s.cid}`));
    const rows = getSalesmen().map((sm) => {
      const mine = answers.filter((a) => a.salesman_id === sm.sid && valid.has(`${a.salesman_id}|${a.customer_id}`));
      const bisa = mine.filter((a) => a.answer === 'bisa').length;
      const tidak = mine.length - bisa;
      return { sid: sm.sid, name: sm.name, total: sm.total, bisa, tidak, belum: sm.total - bisa - tidak };
    });
    return NextResponse.json({ rows });
  } catch (e) {
    return fail(e);
  }
}
