const issue = 'https://api.github.com/repos/ninjaduck7/surrender-station/issues/1/comments';

export default {
  async fetch(request, env) {
    const headers = {
      'access-control-allow-origin': env.SITE_ORIGIN,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      'cache-control': 'no-store', 'vary': 'Origin'
    };
    const reply = (status) => new Response(null, { status, headers });
    if (new URL(request.url).pathname !== '/comments') return reply(404);
    if (request.headers.get('Origin') !== env.SITE_ORIGIN) return reply(403);
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415);
    if (!env.GH_ISSUES_TOKEN || !env.POST_LIMIT) return reply(503);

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
      // Indented plain text keeps guest input out of GitHub Markdown and mentions.
      const comment = '<!-- whiteflag-guest:v1 -->\n\n    ' + name + '\n\n' +
        body.split('\n').map(line => '    ' + line).join('\n');
      const upstream = await fetch(issue, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { Authorization: 'Bearer ' + env.GH_ISSUES_TOKEN, 'Content-Type': 'application/json',
          Accept: 'application/vnd.github+json', 'User-Agent': 'surrender-station-guestbook' },
        body: JSON.stringify({ body: comment })
      });
      return reply(upstream.status === 201 ? 201 : 503);
    } catch { return reply(503); }
  }
};
