// app.js — hash routing, the two views, the two modals, and wiring.

import { store } from './store.js';
import { renderHeatmap } from './heatmap.js';

const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');

/* ---------------- Modal ---------------- */

function closeModal() {
  modalRoot.innerHTML = '';
}

function openModal({ title, submitLabel = 'Save', children, onSubmit }) {
  closeModal();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const dialog = document.createElement('div');
  dialog.className = 'modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');

  const titleEl = document.createElement('h2');
  titleEl.className = 'modal-title';
  titleEl.textContent = title;

  const form = document.createElement('form');
  form.className = 'modal-body';
  form.append(children);

  const actions = document.createElement('div');
  actions.className = 'modal-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-ghost';
  cancel.textContent = 'Cancel';
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'btn btn-primary';
  submit.textContent = submitLabel;
  actions.append(cancel, submit);
  form.append(actions);

  dialog.append(titleEl, form);
  overlay.append(dialog);
  modalRoot.append(overlay);

  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  function close() {
    document.removeEventListener('keydown', onKey);
    closeModal();
  }

  cancel.addEventListener('click', close);
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) close();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const result = onSubmit ? onSubmit(form) : true;
    if (result !== false) close();
  });

  const first = form.querySelector('input, textarea');
  if (first) first.focus();
  return { form, close };
}

/* ---------------- Modal content ---------------- */

function todayInputValue() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const HUE_PRESETS = [140, 210, 270, 25, 330, 90];

function openCreateHeatmap() {
  const body = document.createElement('div');
  let hue = 140;

  const nameField = document.createElement('div');
  nameField.className = 'field';
  nameField.innerHTML = '<label class="field-label" for="hm-name">Name</label>';
  const nameInput = document.createElement('input');
  nameInput.id = 'hm-name';
  nameInput.type = 'text';
  nameInput.className = 'input';
  nameInput.placeholder = 'Untitled heatmap';
  nameInput.maxLength = 60;
  nameField.append(nameInput);
  body.append(nameField);

  const colorField = document.createElement('div');
  colorField.className = 'field';
  colorField.innerHTML = '<span class="field-label">Accent color</span>';

  const swatches = document.createElement('div');
  swatches.className = 'swatches';
  HUE_PRESETS.forEach((h) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch' + (h === hue ? ' swatch--active' : '');
    b.style.setProperty('--sw-h', String(h));
    b.dataset.hue = String(h);
    b.setAttribute('aria-label', 'Accent hue ' + h);
    b.addEventListener('click', () => {
      hue = h;
      [...swatches.children].forEach((s) =>
        s.classList.toggle('swatch--active', Number(s.dataset.hue) === h)
      );
    });
    swatches.append(b);
  });
  colorField.append(swatches);

  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = '359';
  range.value = String(hue);
  range.className = 'hue-range';
  range.setAttribute('aria-label', 'Custom accent hue');
  range.addEventListener('input', () => {
    hue = Number(range.value);
    [...swatches.children].forEach((s) => s.classList.remove('swatch--active'));
  });
  colorField.append(range);

  body.append(colorField);

  openModal({
    title: 'New heatmap',
    submitLabel: 'Create',
    children: body,
    onSubmit() {
      const created = store.createHeatmap(nameInput.value, hue);
      location.hash = '#/h/' + created.id;
    },
  });
}

function openAddActivity(heatmapId) {
  const body = document.createElement('div');

  const dateField = document.createElement('div');
  dateField.className = 'field';
  dateField.innerHTML = '<label class="field-label" for="act-date">Date</label>';
  const dateInput = document.createElement('input');
  dateInput.id = 'act-date';
  dateInput.type = 'date';
  dateInput.className = 'input';
  dateInput.value = todayInputValue();
  dateField.append(dateInput);
  body.append(dateField);

  const nameField = document.createElement('div');
  nameField.className = 'field';
  nameField.innerHTML =
    '<label class="field-label" for="act-name">Name <span class="opt">(optional)</span></label>';
  const nameInput = document.createElement('input');
  nameInput.id = 'act-name';
  nameInput.type = 'text';
  nameInput.className = 'input';
  nameInput.maxLength = 80;
  nameInput.placeholder = 'e.g. Shipped a feature';
  nameField.append(nameInput);
  body.append(nameField);

  const descField = document.createElement('div');
  descField.className = 'field';
  descField.innerHTML =
    '<label class="field-label" for="act-desc">Description <span class="opt">(optional)</span></label>';
  const descInput = document.createElement('textarea');
  descInput.id = 'act-desc';
  descInput.className = 'input';
  descInput.rows = 3;
  descInput.maxLength = 280;
  descField.append(descInput);
  body.append(descField);

  openModal({
    title: 'Add activity',
    submitLabel: 'Add',
    children: body,
    onSubmit() {
      if (!dateInput.value) {
        dateInput.focus();
        return false; // keep the modal open
      }
      store.addActivity(heatmapId, {
        date: dateInput.value,
        name: nameInput.value,
        description: descInput.value,
      });
      render();
    },
  });
}

/* ---------------- Views ---------------- */

function renderList() {
  const page = document.createElement('div');
  page.className = 'page';

  const header = document.createElement('div');
  header.className = 'page-header';
  const h1 = document.createElement('h1');
  h1.textContent = 'Heatmaps';
  const newBtn = document.createElement('button');
  newBtn.className = 'btn btn-primary';
  newBtn.textContent = '+ New heatmap';
  newBtn.addEventListener('click', openCreateHeatmap);
  header.append(h1, newBtn);
  page.append(header);

  const heatmaps = store.heatmaps();
  if (heatmaps.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML =
      '<p>You don’t have any heatmaps yet.</p><p class="muted">Create your first one to start tracking activity.</p>';
    page.append(empty);
  } else {
    const grid = document.createElement('div');
    grid.className = 'card-grid';
    heatmaps
      .slice()
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .forEach((h) => grid.append(renderCard(h)));
    page.append(grid);
  }
  app.append(page);
}

function renderCard(h) {
  const card = document.createElement('div');
  card.className = 'card';
  card.style.setProperty('--accent-h', String(h.accent));

  const head = document.createElement('div');
  head.className = 'card-head';
  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = h.name;
  const del = document.createElement('button');
  del.className = 'icon-btn card-delete';
  del.textContent = '×';
  del.title = 'Delete heatmap';
  del.setAttribute('aria-label', 'Delete ' + h.name);
  del.addEventListener('click', (e) => {
    e.stopPropagation();
    if (confirm(`Delete “${h.name}” and its ${h.activities.length} activities?`)) {
      store.deleteHeatmap(h.id);
      render();
    }
  });
  head.append(title, del);
  card.append(head);

  const preview = document.createElement('div');
  preview.className = 'card-preview';
  preview.append(renderHeatmap(h, { mini: true }));
  card.append(preview);

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const n = h.activities.length;
  const last = lastActivityDate(h);
  meta.innerHTML =
    `<span>${n} ${n === 1 ? 'activity' : 'activities'}</span>` +
    (last ? `<span class="muted"> · last ${last}</span>` : '');
  card.append(meta);

  card.addEventListener('click', () => {
    location.hash = '#/h/' + h.id;
  });
  return card;
}

function renderDetail(h) {
  const page = document.createElement('div');
  page.className = 'page detail';
  page.style.setProperty('--accent-h', String(h.accent));

  const header = document.createElement('div');
  header.className = 'page-header';
  const back = document.createElement('a');
  back.className = 'back';
  back.href = '#/';
  back.textContent = '← All heatmaps';
  const title = document.createElement('h1');
  title.className = 'detail-title';
  title.textContent = h.name;
  const actions = document.createElement('div');
  actions.className = 'header-actions';
  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-primary';
  addBtn.textContent = '+ Add activity';
  addBtn.addEventListener('click', () => openAddActivity(h.id));
  const delBtn = document.createElement('button');
  delBtn.className = 'btn btn-ghost btn-danger';
  delBtn.textContent = 'Delete';
  delBtn.addEventListener('click', () => {
    if (confirm(`Delete “${h.name}” and its ${h.activities.length} activities?`)) {
      store.deleteHeatmap(h.id);
      location.hash = '#/';
    }
  });
  actions.append(addBtn, delBtn);
  header.append(back, title, actions);
  page.append(header);

  const wrap = document.createElement('div');
  wrap.className = 'hm-wrap';
  wrap.append(renderHeatmap(h, { mini: false }));
  wrap.append(renderLegend(h.accent));
  page.append(wrap);

  const section = document.createElement('section');
  section.className = 'events';
  const sectionTitle = document.createElement('h2');
  sectionTitle.className = 'section-title';
  sectionTitle.textContent = `Activities (${h.activities.length})`;
  section.append(sectionTitle);

  if (h.activities.length === 0) {
    const none = document.createElement('p');
    none.className = 'muted';
    none.textContent = 'No activities yet. Click “+ Add activity” to record one.';
    section.append(none);
  } else {
    const list = document.createElement('ul');
    list.className = 'event-list';
    h.activities
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach((a) => list.append(renderEventRow(h.id, a)));
    section.append(list);
  }
  page.append(section);
  app.append(page);
}

function renderEventRow(heatmapId, a) {
  const li = document.createElement('li');
  li.className = 'event-row';

  const date = document.createElement('span');
  date.className = 'event-date';
  date.textContent = formatDateKey(a.date);

  const body = document.createElement('div');
  body.className = 'event-body';
  const name = document.createElement('div');
  name.className = 'event-name';
  name.textContent = a.name || 'Untitled';
  body.append(name);
  if (a.description) {
    const desc = document.createElement('div');
    desc.className = 'event-desc';
    desc.textContent = a.description;
    body.append(desc);
  }

  const del = document.createElement('button');
  del.className = 'icon-btn';
  del.textContent = '×';
  del.title = 'Delete activity';
  del.setAttribute('aria-label', 'Delete activity');
  del.addEventListener('click', () => {
    store.deleteActivity(heatmapId, a.id);
    render();
  });

  li.append(date, body, del);
  return li;
}

function renderLegend(accent) {
  const legend = document.createElement('div');
  legend.className = 'hm-legend';
  legend.style.setProperty('--accent-h', String(accent));
  legend.innerHTML =
    '<span>Less</span>' +
    [0, 1, 2, 3, 4].map((l) => `<span class="cell lv${l}"></span>`).join('') +
    '<span>More</span>';
  return legend;
}

function renderNotFound() {
  const page = document.createElement('div');
  page.className = 'page empty';
  page.innerHTML =
    '<p>That heatmap no longer exists.</p><a class="btn btn-ghost" href="#/">← Back to heatmaps</a>';
  app.append(page);
}

/* ---------------- Helpers + router ---------------- */

function lastActivityDate(h) {
  if (!h.activities.length) return null;
  const dates = h.activities.map((a) => a.date).filter(Boolean).sort();
  return dates.length ? formatDateKey(dates[dates.length - 1]) : null;
}

function formatDateKey(key) {
  const d = new Date(key + 'T00:00:00');
  if (isNaN(d.getTime())) return key;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const m = raw.match(/^\/h\/(.+)$/);
  if (m) return { view: 'detail', id: decodeURIComponent(m[1]) };
  return { view: 'list' };
}

function render() {
  closeModal();
  app.innerHTML = '';
  const route = parseHash();
  if (route.view === 'detail') {
    const h = store.getHeatmap(route.id);
    if (!h) return renderNotFound();
    return renderDetail(h);
  }
  renderList();
}

window.addEventListener('hashchange', render);
if (location.hash) {
  render();
} else {
  location.hash = '#/';
}
