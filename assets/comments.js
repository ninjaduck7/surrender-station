(() => {
  const endpoint = ''; // After deployment: https://<worker-host>/comments
  const api = 'https://api.github.com/repos/ninjaduck7/surrender-station/issues/1/comments';
  const status = document.getElementById('comment-status');
  const list = document.getElementById('comments');
  async function page(url, signal) {
    const r = await fetch(url, { signal, credentials: 'omit', cache: 'no-store' });
    if (!r.ok) throw Error('comments unavailable');
    return r;
  }
  let version = 0;
  async function load() {
    const current = ++version;
    const signal = AbortSignal.timeout(9000);
    const first = await page(api + '?per_page=5', signal);
    const link = (r, rel) => (r.headers.get('Link') || '').split(',').find(s => s.includes('rel="' + rel + '"'))?.match(/<([^>]+)>/)?.[1];
    const last = link(first, 'last');
    const response = last ? await page(last, signal) : first;
    let comments = await response.json();
    const prev = link(response, 'prev');
    if (comments.length < 5 && prev) {
      const previous = prev === first.url ? first : await page(prev, signal);
      comments = (await previous.json()).concat(comments).slice(-5);
    }
    if (current !== version) return;
    list.replaceChildren();
    status.textContent = comments.length ? '最近留言' : '还没有留言，来写第一条建议吧。';
    for (const comment of comments.reverse()) {
      const item = document.createElement('li');
      const author = document.createElement('strong');
      const excerpt = document.createElement('p');
      let body = (comment.body || '').trimEnd();
      const guest = /^<!-- whiteflag-guest:v1 -->\n\n    ([^\n]+)\n\n([\s\S]+)$/.exec(body);
      author.textContent = guest ? guest[1] + '（游客）' : comment.user?.login || 'GitHub 用户';
      body = guest ? guest[2].replace(/^ {4}/gm, '') : body.trim();
      excerpt.textContent = body.length > 360 ? body.slice(0, 360) + '…' : body;
      item.append(author, excerpt);
      list.append(item);
    }
    list.hidden = !comments.length;
  }
  function refresh() { const pending = load(); const current = version; return pending.catch(() => {
    if (current !== version) return;
    status.textContent = '暂时无法同步留言，可到 GitHub 查看或发表。';
  }); }
  refresh();

  if (!endpoint) return;
  const form = document.getElementById('guest-form');
  const result = document.getElementById('guest-result');
  const button = form.querySelector('button');
  form.hidden = false;
  document.getElementById('guest-fallback').hidden = true;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const body = form.elements.body.value.trim();
    if (!body) { result.textContent = '请填写留言正文。'; form.elements.body.focus(); return; }
    button.disabled = true;
    form.elements.body.readOnly = form.elements.nickname.readOnly = true;
    result.textContent = '正在发表…';
    try {
      const response = await fetch(endpoint, { method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ body, nickname: form.elements.nickname.value.trim() }) });
      if (response.status === 201) {
        form.reset(); result.textContent = '留言已发表。'; refresh();
      } else {
        result.textContent = response.status === 429 ? '发表得太快了，请一分钟后再试。' :
          response.status === 400 ? '请检查昵称和正文后重试。' : '未能确认发表，请先查看全部留言。';
      }
    } catch { result.textContent = '未能确认发表，请先查看全部留言。'; }
    finally { button.disabled = false; form.elements.body.readOnly = form.elements.nickname.readOnly = false; }
  });
})();
