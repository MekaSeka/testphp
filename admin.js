// admin.js
const listEl = document.getElementById('adminList');
const statusEl = document.getElementById('adminStatus');

function setStatus(text, isError = false) {
  statusEl.textContent = text || '';
  statusEl.classList.toggle('error', !!isError);
}

function safe(v) {
  const d = document.createElement('div');
  d.textContent = v == null ? '' : String(v);
  return d.innerHTML;
}

function itemCard(item) {
  const subtitle = [item.phone, item.email].filter(Boolean).join(' • ');
  return `
    <article class="card">
      <header class="card-header">
        <h3 class="card-title">${safe(item.name)}</h3>
      </header>
      ${subtitle ? `<div class="card-sub">${safe(subtitle)}</div>` : ''}
      ${item.address ? `<dl class="kv"><dt>Адрес:</dt><dd>${safe(item.address)}</dd></dl>` : ''}
      <div class="actions" style="margin-top:12px;">
        <button class="btn secondary" data-del="${item.id}">Удалить</button>
        <span class="mono" style="color:#6b7280;">ID: ${item.id}</span>
      </div>
    </article>
  `;
}

async function loadItems() {
  setStatus('Загрузка…');
  try {
    const res = await fetch('/api/items', { headers: { 'Accept': 'application/json' } });
    if (!res.ok) {
      if (res.status === 401) setStatus('Требуется авторизация (обновите страницу)', true);
      else setStatus('Ошибка загрузки списка', true);
      return;
    }
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      listEl.innerHTML = `<div class="empty">Пока нет записей</div>`;
    } else {
      listEl.innerHTML = items.map(itemCard).join('');
    }
    setStatus(`Записей: ${items.length}`);
  } catch (e) {
    setStatus('Сеть недоступна', true);
  }
}

async function addItem(payload) {
  setStatus('Сохранение…');
  const res = await fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const msg = res.status === 400 ? 'Заполните поле «Имя»' : 'Ошибка сохранения';
    setStatus(msg, true);
    return null;
  }
  const item = await res.json();
  setStatus('Добавлено');
  return item;
}

async function deleteItem(id) {
  const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('delete_failed');
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('f-name').value.trim(),
    phone: document.getElementById('f-phone').value.trim(),
    email: document.getElementById('f-email').value.trim(),
    address: document.getElementById('f-address').value.trim()
  };
  const created = await addItem(payload);
  if (created) {
    // Очистим форму, обновим список
    e.target.reset();
    await loadItems();
  }
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-del]');
  if (!btn) return;
  const id = btn.getAttribute('data-del');
  if (!confirm('Удалить запись?')) return;
  try {
    await deleteItem(id);
    setStatus('Удалено');
    await loadItems();
  } catch {
    setStatus('Не удалось удалить', true);
  }
});

// Первая загрузка
loadItems();
