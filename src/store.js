// store.js — single localStorage-backed store for heatmaps + their activities.

const KEY = 'gh_heatmaps_v1';

function uid() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function clampHue(h) {
  h = Number(h);
  if (!Number.isFinite(h)) return 140;
  return ((Math.round(h) % 360) + 360) % 360;
}

function fresh() {
  return { version: 1, heatmaps: [] };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.heatmaps)) {
      // Normalize so older/hand-edited records can't break the app.
      parsed.heatmaps = parsed.heatmaps.map((h) => ({
        id: h.id || uid(),
        name: typeof h.name === 'string' ? h.name : 'Untitled heatmap',
        accent: clampHue(typeof h.accent === 'number' ? h.accent : 140),
        createdAt: h.createdAt || new Date().toISOString(),
        activities: Array.isArray(h.activities)
          ? h.activities
              .filter((a) => a && a.date)
              .map((a) => ({
                id: a.id || uid(),
                date: a.date,
                name: typeof a.name === 'string' ? a.name : '',
                description: typeof a.description === 'string' ? a.description : '',
              }))
          : [],
      }));
      return { version: 1, heatmaps: parsed.heatmaps };
    }
  } catch (e) {
    console.warn('Could not read heatmaps from storage; starting fresh.', e);
  }
  return fresh();
}

let state = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save heatmaps.', e);
  }
}

export const store = {
  getState() {
    return state;
  },
  heatmaps() {
    return state.heatmaps;
  },
  getHeatmap(id) {
    return state.heatmaps.find((h) => h.id === id);
  },
  createHeatmap(name, accent) {
    const h = {
      id: uid(),
      name: (name || '').trim() || 'Untitled heatmap',
      accent: clampHue(accent ?? 140),
      createdAt: new Date().toISOString(),
      activities: [],
    };
    state.heatmaps.push(h);
    persist();
    return h;
  },
  deleteHeatmap(id) {
    state.heatmaps = state.heatmaps.filter((h) => h.id !== id);
    persist();
  },
  addActivity(heatmapId, event) {
    const h = store.getHeatmap(heatmapId);
    if (!h || !event || !event.date) return null;
    const activity = {
      id: uid(),
      date: event.date,
      name: (event.name || '').trim(),
      description: (event.description || '').trim(),
    };
    h.activities.push(activity);
    persist();
    return activity;
  },
  deleteActivity(heatmapId, activityId) {
    const h = store.getHeatmap(heatmapId);
    if (!h) return;
    h.activities = h.activities.filter((a) => a.id !== activityId);
    persist();
  },
};
