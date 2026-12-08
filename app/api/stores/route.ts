import { NextRequest, NextResponse } from 'next/server';
import { STORES, dayIndex } from '@/lib/data';
import { db, fail } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sid = req.nextUrl.searchParams.get('sid') ?? '';
    const stores = STORES.filter((s) => s.sid === sid).sort(
      (a, b) => dayIndex(a) - dayIndex(b) || a.no - b.no
    );
    if (!stores.length) return NextResponse.json({ error: 'Salesman tidak ditemukan' }, { status: 404 });

    const { data, error } = await db()
      .from('seasonal_answers')
      .select('customer_id,answer')
      .eq('salesman_id', sid)
      .range(0, 999);
    if (error) throw new Error(error.message);

    const answers: Record<string, string> = {};
    for (const r of data ?? []) answers[r.customer_id] = r.answer;

    return NextResponse.json({ name: stores[0].sn, stores, answers });
  } catch (e) {
    return fail(e);
  }
}
