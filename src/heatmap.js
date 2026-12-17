// heatmap.js — GitHub-style contribution grid renderer.

const WEEKS = 53;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay()); // back to Sunday
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function bucket(count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

// Build a 53-week grid of Dates ending on the current week.
function buildGrid(weeks, today) {
  const endWeek = startOfWeek(today);
  const start = addDays(endWeek, -(weeks - 1) * 7);
  const grid = [];
  for (let c = 0; c < weeks; c++) {
    const col = [];
    for (let r = 0; r < 7; r++) col.push(addDays(start, c * 7 + r));
    grid.push(col);
  }
  return grid;
}

export function renderHeatmap(heatmap, { mini = false } = {}) {
  const activities = heatmap.activities || [];

  // Index activities by date so each cell can count + list its events.
  const byDate = new Map();
  for (const a of activities) {
    if (!a.date) continue;
    const e = byDate.get(a.date) || { count: 0, events: [] };
    e.count++;
    e.events.push(a);
    byDate.set(a.date, e);
  }

  const today = new Date();
  const grid = buildGrid(WEEKS, today);

  const root = document.createElement('div');
  root.className = 'heatmap' + (mini ? ' heatmap--mini' : '');
  root.style.setProperty('--accent-h', String(heatmap.accent));

  // Top row: spacer + month labels.
  const top = document.createElement('div');
  top.className = 'hm-top';
  const corner = document.createElement('div');
  corner.className = 'hm-corner';
  top.append(corner);

  const months = document.createElement('div');
  months.className = 'hm-months';
  let lastMonth = -1;
  for (let c = 0; c < grid.length; c++) {
    const m = grid[c][0].getMonth();
    const slot = document.createElement('div');
    slot.className = 'hm-month-slot';
    if (m !== lastMonth) {
      slot.textContent = MONTHS[m];
      lastMonth = m;
    }
    months.append(slot);
  }
  top.append(months);

  // Bottom row: weekday labels + the week columns.
  const bottom = document.createElement('div');
  bottom.className = 'hm-bottom';

  const weekdays = document.createElement('div');
  weekdays.className = 'hm-weekdays';
  const wdLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
  for (let r = 0; r < 7; r++) {
    const wd = document.createElement('div');
    wd.className = 'hm-wd';
    wd.textContent = wdLabels[r];
    weekdays.append(wd);
  }
  bottom.append(weekdays);

  const cells = document.createElement('div');
  cells.className = 'hm-grid';
  const tip = document.getElementById('hm-tooltip');

  for (let c = 0; c < grid.length; c++) {
    const col = document.createElement('div');
    col.className = 'hm-week';
    for (let r = 0; r < 7; r++) {
      const date = grid[c][r];
      const key = dateKey(date);
      const entry = byDate.get(key) || { count: 0, events: [] };
      const future = date.getTime() > today.getTime();

      const cell = document.createElement('div');
      cell.className = 'cell lv' + (future ? 0 : bucket(entry.count));
      if (future) cell.classList.add('cell--future');

      if (!future && !mini && tip) {
        cell.dataset.date = key;
        cell.dataset.count = String(entry.count);
        cell.dataset.names = entry.events.map((e) => e.name || 'Untitled').join(', ');
        cell.addEventListener('mouseenter', () => showTip(cell, entry, tip));
        cell.addEventListener('mousemove', () => moveTip(cell, tip));
        cell.addEventListener('mouseleave', () => hideTip(tip));
      }
      col.append(cell);
    }
    cells.append(col);
  }
  bottom.append(cells);

  root.append(top, bottom);
  return root;
}

function showTip(cell, entry, tip) {
  const d = new Date(cell.dataset.date + 'T00:00:00');
  const when = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  let html;
  if (entry.count === 0) {
    html = `<span>No activity, ${when}</span>`;
  } else {
    const n = entry.count;
    html = `<span class="tip-strong">${n} ${n === 1 ? 'activity' : 'activities'}</span> on ${when}`;
    if (entry.events.length) {
      const items = entry.events
        .map(
          (e) =>
            `<li>${escapeHtml(e.name || 'Untitled')}${
              e.description ? ' — ' + escapeHtml(e.description) : ''
            }</li>`
        )
        .join('');
      html += `<ul class="tip-list">${items}</ul>`;
    }
  }
  tip.innerHTML = html;
  tip.hidden = false;
  moveTip(cell, tip);
}

function moveTip(cell, tip) {
  const rect = cell.getBoundingClientRect();
  const w = tip.offsetWidth;
  const h = tip.offsetHeight;
  let left = rect.left + rect.width / 2 - w / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
  let top = rect.top - h - 8;
  if (top < 8) top = rect.bottom + 8; // flip below if no room above
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}

function hideTip(tip) {
  tip.hidden = true;
}
