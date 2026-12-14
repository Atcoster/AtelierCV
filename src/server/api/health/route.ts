import { getDb } from '@/lib/db/client';

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    const db = getDb();
    const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
    if (!row || row.ok !== 1) {
      return Response.json({ status: 'error', timestamp }, { status: 503 });
    }
    return Response.json({ status: 'ok', timestamp }, { status: 200 });
  } catch {
    return Response.json({ status: 'error', timestamp }, { status: 503 });
  }
}
