// A public read-only preview. GitHub handles sign-in, posting and moderation.
(() => {
  const api = 'https://api.github.com/repos/ninjaduck7/surrender-station/issues/1/comments';
  const status = document.getElementById('comment-status');
  const list = document.getElementById('comments');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  async function page(url) {
    const r = await fetch(url, { signal: controller.signal, credentials: 'omit', cache: 'no-store' });
    if (!r.ok) throw Error('comments unavailable');
    return r;
  }
  async function load() {
    let response = await page(api + '?per_page=5');
    const last = (response.headers.get('Link') || '').match(/<([^>]+)>; rel="last"/);
    if (last) response = await page(last[1]);
    const comments = await response.json();
    status.textContent = comments.length ? '最近留言' : '还没有留言，来写第一条建议吧。';
    for (const comment of comments.reverse()) {
      const item = document.createElement('li');
      const author = document.createElement('strong');
      const excerpt = document.createElement('p');
      author.textContent = comment.user?.login || 'GitHub 用户';
      const body = (comment.body || '').trim();
      excerpt.textContent = body.length > 360 ? body.slice(0, 360) + '…' : body;
      item.append(author, excerpt);
      list.append(item);
    }
    list.hidden = !comments.length;
  }
  load().catch(() => {
    status.textContent = '暂时无法同步留言，可到 GitHub 查看或发表。';
  }).finally(() => clearTimeout(timeout));
})();
