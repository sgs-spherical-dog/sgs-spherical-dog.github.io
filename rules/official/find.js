(() => {
  const get = id => document.getElementById(id);
  const modal = get('finder'), field = get('keyword'), list = get('hits');
  const prev = get('prev'), next = get('next'), size = 25;
  const blocks = [], path = [];
  let matches = [], start = 0, selected;
  for (const el of document.querySelectorAll('article > :is(h1,h2,h3,h4,h5,p,blockquote), article th, article td')) {
    const text = el.textContent;
    if (/^H[1-5]$/.test(el.tagName)) {
      path.length = Number(el.tagName[1]) - 1;
      path.push(text);
    }
    blocks.push({el, text, section: path.filter(Boolean).slice(-2).join(' › ')});
  }

  const nav = get('match-nav');
  let current = 0;
  function dismiss() {
    nav.hidden = true;
    CSS.highlights?.delete('found');
    selected?.classList.remove('focus-hit');
  }
  get('end-find').onclick = dismiss;
  get('before-hit').onclick = () => jump(current - 1);
  get('after-hit').onclick = () => jump(current + 1);

  function jump(index) {
    if (!matches.length) return;
    current = (index + matches.length) % matches.length;
    const {block, offset, length} = matches[current];
    if (modal.open) modal.close();
    nav.hidden = false;
    get('position').textContent = (current + 1) + ' / ' + matches.length;
    get('before-hit').disabled = get('after-hit').disabled = matches.length === 1;
    const page = current - current % size;
    if (start !== page) { start = page; render(); }
    selected?.classList.remove('focus-hit');
    selected = block.el;
    const walker = document.createTreeWalker(selected, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let pos = 0;
    for (let node; (node = walker.nextNode());) {
      const end = pos + node.length;
      if (pos <= offset && offset < end) range.setStart(node, offset - pos);
      if (end >= offset + length) {
        range.setEnd(node, offset + length - pos);
        break;
      }
      pos = end;
    }
    if (CSS.highlights) CSS.highlights.set('found', new Highlight(range));
    else selected.classList.add('focus-hit');
    selected.scrollIntoView({block:'center',inline:'nearest'});
    window.scrollBy(0, range.getBoundingClientRect().top - innerHeight / 2);
  }

  function render() {
    list.replaceChildren();
    const end = Math.min(start + size, matches.length);
    get('total').textContent = matches.length ? (start+1)+'–'+end+' / 共 '+matches.length+' 处'
      : field.value.trim() ? '没有找到匹配内容' : '输入关键词查看命中上下文';
    prev.hidden = !start;
    next.hidden = end === matches.length;
    for (let index = start; index < end; index++) {
      const {block, offset, length} = matches[index];
      const text = block.text, after = offset + length;
      const button = document.createElement('button');
      const title = document.createElement('small');
      title.textContent = block.section;
      const mark = document.createElement('mark');
      mark.textContent = text.slice(offset, after);
      button.append(title, (offset > 32 ? '…' : '') + text.slice(Math.max(0,offset-32),offset),
        mark, text.slice(after,after+48) + (text.length > after+48 ? '…' : ''));
      button.onclick = () => jump(index);
      list.append(button);
    }
    list.scrollTop = 0;
  }

  field.oninput = () => {
    dismiss();
    const q = field.value.trim().toLowerCase();
    matches = [];
    start = 0;
    if (q) for (const block of blocks) {
      const text = block.text.toLowerCase();
      for (let i = text.indexOf(q); i !== -1; i = text.indexOf(q,i+q.length))
        matches.push({block,offset:i,length:q.length});
    }
    render();
  };
  field.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing && matches.length) jump(start);
  };
  prev.onclick = () => { start -= size; render(); };
  next.onclick = () => { start += size; render(); };
  get('close').onclick = () => modal.close();
  get('full').onclick = () => { menu(false); modal.showModal(); field.select(); };
  get('full').disabled = false;
  render();
})();
