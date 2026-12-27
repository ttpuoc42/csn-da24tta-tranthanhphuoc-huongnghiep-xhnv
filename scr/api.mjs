// API chung cho SQLite trên máy và Cloudflare D1. Chỉ đọc/ghi sổ tay của chủ sở hữu.
export async function notebookAPI(request, db, owner, isValid) {
  function reply(status, value = {}) {
    return Response.json(value, {status,headers:{'Cache-Control':'no-store, private'}});
  }
  if (!owner) return reply(401);
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply(403);
  try {
    if (request.method === 'GET') {
      const row = await db.prepare('SELECT version, data FROM notebooks WHERE owner = ?').bind(owner).first();
      return reply(200,{scope:owner, revision:row?.version ?? 0, book:row ? JSON.parse(row.data) : null});
    }
    if (request.method !== 'PUT') return reply(405);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415);
    if (Number(request.headers.get('content-length')) > 256000) return reply(413);
    const raw = await request.text();
    if (raw.length > 256000) return reply(413);
    let input;
    try { input = JSON.parse(raw); } catch {return reply(400);}
    if (!input || input.scope !== owner) return reply(403);
    const {revision,book} = input;
    if (!Number.isSafeInteger(revision) || revision < 0 || !isValid(book)) return reply(400);
    const data = JSON.stringify(book);
    // So sánh phiên bản và cập nhật trong một câu lệnh SQL nguyên tử.
    const statement = revision === 0
      ? db.prepare('INSERT INTO notebooks(owner, version, data) VALUES (?, 1, ?) ON CONFLICT(owner) DO NOTHING').bind(owner,data)
      : db.prepare('UPDATE notebooks SET data=?, version=version+1, updated_at=CURRENT_TIMESTAMP WHERE owner=? AND version=?').bind(data,owner,revision);
    const result = await statement.run();
    return result.meta.changes === 1 ? reply(200,{revision:revision+1}) : reply(409);
  } catch {return reply(503);}
}
