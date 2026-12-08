import raw from '@/data/stores.json';

export type Store = {
  sid: string;
  sn: string;
  tipe: string;
  h: string[];
  w: string;
  no: number;
  cid: string;
  n: string;
  a: string;
  kel: string;
  kec: string;
  cc: string;
  cc2: string;
  st: string;
  lat: number | null;
  lng: number | null;
};

export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const STORES = raw as Store[];

export type Salesman = { sid: string; name: string; total: number };

export function getSalesmen(): Salesman[] {
  const map = new Map<string, Salesman>();
  for (const s of STORES) {
    const cur = map.get(s.sid);
    if (cur) cur.total += 1;
    else map.set(s.sid, { sid: s.sid, name: s.sn, total: 1 });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function dayIndex(s: Store) {
  const i = DAYS.indexOf(s.h[0]);
  return i < 0 ? 99 : i;
}
