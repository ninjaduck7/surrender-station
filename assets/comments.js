(() => {
  const endpoint = 'https://surrender-station-guestbook.zyf230822.workers.dev/comments';
  const archive = 'https://raw.githubusercontent.com/ninjaduck7/surrender-station/guestbook-data/comments.json';
  const byId = id => document.getElementById(id);
  const form = byId('guest-form'), list = byId('comments'), more = byId('guest-more');
  const status = byId('comment-status'), availability = byId('guest-availability'), result = byId('guest-result');
  let entries = [], visible = 5;

  function render() {
    list.replaceChildren();
    for (const comment of entries.slice(0, visible)) {
      const item = document.createElement('li'), author = document.createElement('strong'), body = document.createElement('p');
      author.textContent = comment.nickname || '访客';
      body.textContent = comment.body;
      item.append(author, body);
      list.append(item);
    }
    status.textContent = entries.length ? '最近留言 · ' + entries.length + ' 条' : '还没有公开留言。';
    list.hidden = !entries.length;
    more.hidden = entries.length <= visible;
  }
  async function read(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw Error();
    const data = await r.json();
    if (!Array.isArray(data)) throw Error();
    return data;
  }
  async function start() {
    try {
      entries = await read(endpoint);
      availability.hidden = true;
      form.hidden = false;
    } catch {
      availability.textContent = '暂时只能查看留言。';
      try { entries = await read(archive); }
      catch { status.textContent = '暂时无法读取留言，请稍后刷新。'; return; }
    }
    render();
  }
  more.addEventListener('click', () => { visible += 10; render(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    const body = form.elements.body.value.trim();
    if (!body) { result.textContent = '请填写留言正文。'; form.elements.body.focus(); return; }
    button.disabled = true;
    form.elements.body.readOnly = form.elements.nickname.readOnly = true;
    result.textContent = '正在发表…';
    try {
      const r = await fetch(endpoint, { method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({ body, nickname: form.elements.nickname.value.trim() }) });
      if (r.status === 201) {
        const entry = await r.json();
        entries.unshift(entry); render(); form.reset(); result.textContent = '留言已发表。';
      } else if (r.status === 429) result.textContent = '发表得太快了，请一分钟后再试。';
      else if (r.status === 400) result.textContent = '请检查昵称和正文后重试。';
      else throw Error();
    } catch { result.textContent = '未能确认发表。请保留正文，稍后在留言列表中确认。'; }
    finally { button.disabled = false; form.elements.body.readOnly = form.elements.nickname.readOnly = false; }
  });
  start();
})();
