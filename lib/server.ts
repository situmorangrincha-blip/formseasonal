import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';

export type Answer = {
  salesman_id: string;
  customer_id: string;
  answer: 'bisa' | 'tidak';
  updated_at: string;
};

export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Env SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel');
  return createClient(url, key, { auth: { persistSession: false } });
}

// Supabase membatasi 1000 baris per request, jadi ambil per halaman.
export async function fetchAllAnswers(): Promise<Answer[]> {
  const client = db();
  const out: Answer[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await client
      .from('seasonal_answers')
      .select('salesman_id,customer_id,answer,updated_at')
      .order('salesman_id')
      .order('customer_id')
      .range(from, from + size - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as Answer[]));
    if (!data || data.length < size) break;
  }
  return out;
}

export function adminOk(req: NextRequest): boolean {
  const pin = process.env.ADMIN_PIN;
  const given = req.headers.get('x-admin-pin') ?? '';
  if (!pin) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(pin);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function fail(e: unknown, status = 500) {
  const message = e instanceof Error ? e.message : String(e);
  return NextResponse.json({ error: message }, { status });
}
