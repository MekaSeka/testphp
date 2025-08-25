const input = document.getElementById('query');
const resultsEl = document.getElementById('results');
const statusEl = document.getElementById('status');

function safe(v) {
  const d = document.createElement('div');
  d.textContent = v == null ? '' : String(v);
  return d.innerHTML;
}
function getItems() {
  try {
    return JSON.parse(localStorage.getItem('items') || '[]');
  } catch {
    return [];
  }
}
function renderEmpty(msg='Начните вводить запрос…') {
  resultsEl.innerHTML = `<div class="empty">${msg}</div>`;
}
function renderResults(list) {
  if (!list.length) {
    renderEmpty('Ничего не найдено');
    return;
  }
  resultsEl.innerHTML = list.map(item => `
    <article class="card">
      <h3 class="card-title">${safe(item.name)}</h3>
      <div class="card-sub">${[item.phone, item.email].filter(Boolean).map(safe).join(' • ')}</div>
      ${item.address ? `<dl class="kv"><dt>Адрес:</dt><dd>${safe(item.address)}</dd></dl>` : ''}
    </article>
  `).join('');
}
function search(q) {
  q = q.trim().toLowerCase();
  if (q.length < 2) {
    statusEl.textContent = '';
    renderEmpty('Введите минимум 2 символа');
    return;
  }
  const items = getItems();
  const filtered = items.filter(it =>
    [it.name, it.phone, it.email, it.address]
      .filter(Boolean)
      .some(v => v.toLowerCase().includes(q))
  );
  statusEl.textContent = filtered.length ? `Найдено: ${filtered.length}` : 'Ничего не найдено';
  renderResults(filtered);
}

// События
input.addEventListener('input', () => {
  clearTimeout(input._t);
  input._t = setTimeout(() => search(input.value), 300);
});

renderEmpty();
