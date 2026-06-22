const STORAGE_KEY = 'bookmarks';

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function save(bookmarks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

function faviconUrl(url) {
  try {
    return new URL(url).origin + '/favicon.ico';
  } catch {
    return null;
  }
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function currentQuery() {
  return document.getElementById('bm-search').value.trim().toLowerCase();
}

function render(query = '') {
  const bookmarks = load();
  const list = document.getElementById('bm-list');
  list.innerHTML = '';

  if (bookmarks.length === 0) {
    list.innerHTML = '<p class="bm-empty">No bookmarks yet. Add one above.</p>';
    return;
  }

  const matches = bookmarks
    .map((bm, i) => ({ bm, i }))
    .filter(({ bm }) => !query ||
      bm.title.toLowerCase().includes(query) ||
      (bm.category && bm.category.toLowerCase().includes(query)));

  if (matches.length === 0) {
    list.innerHTML = '<p class="bm-empty">No bookmarks match your search.</p>';
    return;
  }

  const groups = new Map();
  matches.forEach(({ bm, i }) => {
    const key = bm.category || '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ bm, i });
  });

  const sortedKeys = [...groups.keys()].sort((a, b) => {
    if (a === '') return 1;
    if (b === '') return -1;
    return a.localeCompare(b);
  });

  sortedKeys.forEach(key => {
    const group = document.createElement('div');
    group.className = 'bm-group';

    if (key) {
      const heading = document.createElement('h2');
      heading.className = 'bm-group-heading';
      heading.textContent = key;
      group.appendChild(heading);
    }

    const ul = document.createElement('ul');
    ul.className = 'bm-group-list';

    groups.get(key).forEach(({ bm, i }) => {
      const li = document.createElement('li');
      li.className = 'bm-item';

      const favicon = faviconUrl(bm.url);
      const iconHtml = favicon
        ? `<img class="bm-favicon" src="${escHtml(favicon)}" alt="" onerror="this.outerHTML='<span class=bm-favicon-fallback>🔗</span>'">`
        : `<span class="bm-favicon-fallback">🔗</span>`;

      li.innerHTML = `
        ${iconHtml}
        <span class="bm-info">
          <a class="bm-title" href="${escHtml(bm.url)}" target="_blank" rel="noopener">${escHtml(bm.title)}</a>
          <span class="bm-url">${escHtml(bm.url)}</span>
        </span>
        <button class="bm-edit" aria-label="Edit bookmark" data-index="${i}">✏</button>
        <button class="bm-delete" aria-label="Delete bookmark" data-index="${i}">✕</button>
      `;

      ul.appendChild(li);
    });

    group.appendChild(ul);
    list.appendChild(group);
  });
}

document.getElementById('bm-form').addEventListener('submit', e => {
  e.preventDefault();
  const titleInput = document.getElementById('bm-title');
  const urlInput = document.getElementById('bm-url');
  const categoryInput = document.getElementById('bm-category');
  const errorEl = document.getElementById('bm-error');

  const title = titleInput.value.trim();
  const url = urlInput.value.trim();
  const category = categoryInput.value.trim();

  let error = '';
  if (!title) error = 'Please enter a title.';
  else if (!url) error = 'Please enter a URL.';
  else {
    try { new URL(url); } catch { error = 'Please enter a valid URL (e.g. https://example.com).'; }
  }

  if (error) {
    errorEl.textContent = error;
    errorEl.hidden = false;
    return;
  }

  errorEl.hidden = true;
  const bookmarks = load();
  bookmarks.unshift({ title, url, category, added: Date.now() });
  save(bookmarks);
  render(currentQuery());

  titleInput.value = '';
  urlInput.value = '';
  categoryInput.value = '';
  titleInput.focus();
});

document.getElementById('bm-list').addEventListener('click', e => {
  if (e.target.closest('.bm-delete')) {
    const i = parseInt(e.target.closest('.bm-delete').dataset.index, 10);
    const bookmarks = load();
    bookmarks.splice(i, 1);
    save(bookmarks);
    render(currentQuery());
    return;
  }

  if (e.target.closest('.bm-edit')) {
    const btn = e.target.closest('.bm-edit');
    const i = parseInt(btn.dataset.index, 10);
    const bm = load()[i];
    const li = btn.closest('.bm-item');
    li.innerHTML = `
      <span class="bm-edit-form">
        <input class="bm-edit-input" type="text" value="${escHtml(bm.title)}" placeholder="Title" />
        <input class="bm-edit-input" type="url" value="${escHtml(bm.url)}" placeholder="https://example.com" />
        <input class="bm-edit-input" type="text" value="${escHtml(bm.category || '')}" placeholder="Category (optional)" />
        <span class="bm-edit-actions">
          <button class="bm-save" data-index="${i}">Save</button>
          <button class="bm-cancel">Cancel</button>
        </span>
      </span>
    `;
    li.querySelector('.bm-edit-input').focus();
    return;
  }

  if (e.target.closest('.bm-save')) {
    const btn = e.target.closest('.bm-save');
    const i = parseInt(btn.dataset.index, 10);
    const li = btn.closest('.bm-item');
    const [titleInput, urlInput, categoryInput] = li.querySelectorAll('.bm-edit-input');
    const title = titleInput.value.trim();
    const url = urlInput.value.trim();
    const category = categoryInput.value.trim();

    let valid = true;
    [titleInput, urlInput].forEach(el => el.classList.remove('bm-input-error'));
    if (!title) { titleInput.classList.add('bm-input-error'); valid = false; }
    if (!url) { urlInput.classList.add('bm-input-error'); valid = false; }
    else { try { new URL(url); } catch { urlInput.classList.add('bm-input-error'); valid = false; } }
    if (!valid) return;

    const bookmarks = load();
    bookmarks[i] = { ...bookmarks[i], title, url, category };
    save(bookmarks);
    render(currentQuery());
    return;
  }

  if (e.target.closest('.bm-cancel')) {
    render(currentQuery());
  }
});

document.getElementById('bm-search').addEventListener('input', e => {
  render(e.target.value.trim().toLowerCase());
});

render();
