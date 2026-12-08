import { NextRequest, NextResponse } from 'next/server';
import { STORES } from '@/lib/data';
import { db, fail } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { sid, cid, answer } = (await req.json()) as {
      sid?: string;
      cid?: string;
      answer?: 'bisa' | 'tidak' | null;
    };
    if (!sid || !cid) return NextResponse.json({ error: 'sid & cid wajib' }, { status: 400 });
    if (answer !== null && answer !== 'bisa' && answer !== 'tidak')
      return NextResponse.json({ error: 'answer harus bisa / tidak / null' }, { status: 400 });

    // pastikan toko memang ada di JKS salesman tsb
    if (!STORES.some((s) => s.sid === sid && s.cid === cid))
      return NextResponse.json({ error: 'Toko tidak ada di JKS salesman ini' }, { status: 404 });

    const client = db();
    if (answer === null) {
      const { error } = await client
        .from('seasonal_answers')
        .delete()
        .eq('salesman_id', sid)
        .eq('customer_id', cid);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await client.from('seasonal_answers').upsert(
        { salesman_id: sid, customer_id: cid, answer, updated_at: new Date().toISOString() },
        { onConflict: 'salesman_id,customer_id' }
      );
      if (error) throw new Error(error.message);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
