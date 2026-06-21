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
    list.innerHTML = '<li class="bm-empty">No bookmarks yet. Add one above.</li>';
    return;
  }

  const matches = bookmarks
    .map((bm, i) => ({ bm, i }))
    .filter(({ bm }) => !query || bm.title.toLowerCase().includes(query));

  if (matches.length === 0) {
    list.innerHTML = '<li class="bm-empty">No bookmarks match your search.</li>';
    return;
  }

  matches.forEach(({ bm, i }) => {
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
      <button class="bm-delete" aria-label="Delete bookmark" data-index="${i}">✕</button>
    `;

    list.appendChild(li);
  });
}

document.getElementById('bm-form').addEventListener('submit', e => {
  e.preventDefault();
  const titleInput = document.getElementById('bm-title');
  const urlInput = document.getElementById('bm-url');
  const errorEl = document.getElementById('bm-error');

  const title = titleInput.value.trim();
  const url = urlInput.value.trim();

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
  bookmarks.unshift({ title, url, added: Date.now() });
  save(bookmarks);
  render(currentQuery());

  titleInput.value = '';
  urlInput.value = '';
  titleInput.focus();
});

document.getElementById('bm-list').addEventListener('click', e => {
  const btn = e.target.closest('.bm-delete');
  if (!btn) return;
  const i = parseInt(btn.dataset.index, 10);
  const bookmarks = load();
  bookmarks.splice(i, 1);
  save(bookmarks);
  render(currentQuery());
});

document.getElementById('bm-search').addEventListener('input', e => {
  render(e.target.value.trim().toLowerCase());
});

render();
