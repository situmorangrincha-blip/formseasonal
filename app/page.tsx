import Link from 'next/link';
import { getSalesmen } from '@/lib/data';

export default function Home() {
  const salesmen = getSalesmen();
  return (
    <div className="wrap">
      <div className="hero">
        <h1>Toko Seasonal – SP Kebayoran</h1>
        <p>Pilih nama kamu, lalu tandai tiap toko: bisa beli seasonal atau tidak.</p>
      </div>
      <div className="sm-list">
        {salesmen.map((s) => (
          <Link key={s.sid} href={`/form/${s.sid}`} className="sm-item">
            <span className="sm-name">{s.name}</span>
            <span className="sm-count">{s.total} toko ›</span>
          </Link>
        ))}
      </div>
      <Link href="/admin" className="admin-link">Admin</Link>
    </div>
  );
}
