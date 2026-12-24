import { findLesson } from '../lessons';

const KEY = 'kx';
type Theme = 'dark' | 'light';
interface Saved { done: Record<string, true>; seen: Record<string, number>; visited: Record<string, string[]>; theme: Theme | null }

/** localStorage is untrusted input: keep only values of exactly the expected shape. */
function load(): Saved {
  const saved: Saved = { done: {}, seen: {}, visited: {}, theme: null };
  let raw: unknown;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return saved; }
  if (typeof raw !== 'object' || raw === null) return saved;
  const r = raw as Record<string, unknown>;
  if (r.theme === 'dark' || r.theme === 'light') saved.theme = r.theme;
  const each = (v: unknown) => (typeof v === 'object' && v !== null ? Object.entries(v) : []);
  for (const [id, v] of each(r.done)) if (findLesson(id) && v === true) saved.done[id] = true;
  for (const [id, v] of each(r.seen)) {
    const l = findLesson(id);
    if (l?.format === 'steps' && typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < l.steps.length) saved.seen[id] = v;
  }
  for (const [id, v] of each(r.visited)) {
    const l = findLesson(id);
    if (l && l.format !== 'steps' && Array.isArray(v)) {
      const valid = new Set((l.format === 'explorer' ? l.items : l.fields).map(i => i.id));
      saved.visited[id] = [...new Set(v.filter((x): x is string => typeof x === 'string' && valid.has(x)))];
    }
  }
  return saved;
}

export const progress = $state<Saved>(load());
export const ui = $state({ paused: false, reduced: false });

export function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* storage unavailable */ }
}

export function setTheme(t: Theme): void {
  progress.theme = t;
  document.documentElement.dataset.theme = t;
  persist();
}

export function initEnvironment(): void {
  if (progress.theme) document.documentElement.dataset.theme = progress.theme;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  ui.reduced = mq.matches;
  mq.addEventListener('change', e => { ui.reduced = e.matches; });
}
