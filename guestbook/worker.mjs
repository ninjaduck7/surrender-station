const file = 'https://api.github.com/repos/ninjaduck7/surrender-station/contents/comments.json';
const branch = 'guestbook-data';

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

async function save(comment, token) {
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
    Accept: 'application/vnd.github+json', 'User-Agent': 'surrender-station-guestbook' };
  for (let attempt = 0; attempt < 4; attempt++) {
    const read = await fetch(file + '?ref=' + branch, { headers, cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!read.ok) return false;
    const record = await read.json();
    if (record.encoding !== 'base64' || !record.sha) return false;
    const entries = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(record.content), c => c.charCodeAt(0))));
    if (!Array.isArray(entries)) return false;
    entries.unshift(comment);
    const content = toBase64(JSON.stringify(entries, null, 2) + '\n');
    if (content.length > 1300000) return false; // Archive before reaching the Contents API inline limit.
    const write = await fetch(file, { method: 'PUT', headers, signal: AbortSignal.timeout(6000),
      body: JSON.stringify({ message: 'Add guestbook entry', content, branch, sha: record.sha }) });
    if (write.ok) return true;
    if (write.status !== 409) return false;
  }
  return false;
}

export default {
  async fetch(request, env) {
    const headers = {
      'access-control-allow-origin': env.SITE_ORIGIN,
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      'cache-control': 'no-store', 'vary': 'Origin'
    };
    const reply = (status) => new Response(null, { status, headers });
    if (new URL(request.url).pathname !== '/comments') return reply(404);
    if (request.headers.get('Origin') !== env.SITE_ORIGIN) return reply(403);
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method === 'GET') {
      if (!env.GH_CONTENTS_TOKEN || !env.POST_LIMIT) return reply(503);
      try {
        const r = await fetch(file + '?ref=' + branch, { headers: {
          Authorization: 'Bearer ' + env.GH_CONTENTS_TOKEN, Accept: 'application/vnd.github.raw+json',
          'User-Agent': 'surrender-station-guestbook' }, cache: 'no-store', signal: AbortSignal.timeout(6000) });
        if (!r.ok) return reply(503);
        const entries = await r.json();
        return Array.isArray(entries) ? Response.json(entries, { headers }) : reply(503);
      } catch { return reply(503); }
    }
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415);
    if (!env.GH_CONTENTS_TOKEN || !env.POST_LIMIT) return reply(503);

    let data;
    try {
      let total = 0;
      const reader = request.body?.getReader();
      if (!reader) return reply(400);
      const decoder = new TextDecoder();
      let json = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if ((total += value.byteLength) > 4096) { await reader.cancel(); return reply(413); }
        json += decoder.decode(value, { stream: true });
      }
      data = JSON.parse(json + decoder.decode());
    } catch { return reply(400); }
    if (typeof data?.body !== 'string' || (data.nickname !== undefined && typeof data.nickname !== 'string')) return reply(400);
    const body = data.body.replace(/\r\n?/g, '\n').trim();
    const name = (data.nickname || '').trim() || '访客';
    if (!body || body.length > 360 || name.length > 24 || /[\r\n]/.test(name) ||
        /[\u0000-\u0008\u000b-\u001f\u007f]/.test(name + body)) return reply(400);
    try {
      const ip = request.headers.get('CF-Connecting-IP');
      if (!ip) return reply(503);
      if (!(await env.POST_LIMIT.limit({ key: ip })).success) return reply(429);
      const comment = { id: crypto.randomUUID(), nickname: name, body, createdAt: new Date().toISOString() };
      if (!await save(comment, env.GH_CONTENTS_TOKEN)) return reply(503);
      return Response.json(comment, { status: 201, headers });
    } catch { return reply(503); }
  }
};
