/* Fixed stage layout (viewBox 960x600). Every lesson of this format reuses it. */
import type { ElId, IconName, PosId, Waypoint } from './types';

export const W = 960;
export const H = 600;

export const POS: Record<PosId, { x: number; y: number }> = {
  user: { x: 90, y: 125 },
  api: { x: 330, y: 125 }, etcd: { x: 430, y: 125 }, sched: { x: 530, y: 125 }, ctrl: { x: 630, y: 125 },
  k1: { x: 75, y: 440 }, p1: { x: 155, y: 440 },
  k2: { x: 385, y: 440 }, p2: { x: 465, y: 440 }, 'np-placed': { x: 550, y: 440 },
  k3: { x: 695, y: 440 }, p3: { x: 775, y: 440 },
  'np-pending': { x: 480, y: 285 },
};

export const resolve = (w: Waypoint): { x: number; y: number } =>
  typeof w === 'string' ? POS[w] : { x: w[0], y: w[1] };

export const WORKERS = [
  { cx: 170, name: 'worker-1' }, { cx: 480, name: 'worker-2' }, { cx: 790, name: 'worker-3' },
] as const;

type Prim =
  | { t: 'path'; d: string; fill?: boolean }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx: number; fill?: boolean }
  | { t: 'ellipse'; cx: number; cy: number; rx: number; ry: number };

/** 24x24 glyphs as data, so they render as elements rather than raw SVG strings. */
export const ICONS: Record<IconName, Prim[]> = {
  service: [
    { t: 'ellipse', cx: 5, cy: 12, rx: 2.5, ry: 2.5 }, { t: 'ellipse', cx: 19, cy: 5, rx: 2.5, ry: 2.5 },
    { t: 'ellipse', cx: 19, cy: 12, rx: 2.5, ry: 2.5 }, { t: 'ellipse', cx: 19, cy: 19, rx: 2.5, ry: 2.5 },
    { t: 'path', d: 'M7.5 12h9M7.2 11l9.6-5M7.2 13l9.6 5' },
  ],
  client: [{ t: 'rect', x: 3, y: 4, w: 18, h: 12, rx: 2 }, { t: 'path', d: 'M8 20h8M12 16v4' }],
  cloud: [{ t: 'path', d: 'M7 18a4 4 0 0 1-.6-7.9A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9H7z' }],
  api: [{ t: 'path', d: 'M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4' }],
  etcd: [
    { t: 'ellipse', cx: 12, cy: 6, rx: 7, ry: 3 },
    { t: 'path', d: 'M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3' },
  ],
  sched: [
    { t: 'rect', x: 3, y: 3, w: 7, h: 7, rx: 1.5 }, { t: 'rect', x: 14, y: 3, w: 7, h: 7, rx: 1.5 },
    { t: 'rect', x: 3, y: 14, w: 7, h: 7, rx: 1.5 }, { t: 'rect', x: 14, y: 14, w: 7, h: 7, rx: 1.5, fill: true },
  ],
  ctrl: [{ t: 'path', d: 'M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5' }],
  kubelet: [{ t: 'path', d: 'M2 12h5l2.5-6 4 12 2.5-6H22' }],
  deploy: [{ t: 'path', d: 'M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5' }],
  replicaset: [
    { t: 'rect', x: 3, y: 8, w: 12, h: 12, rx: 2 },
    { t: 'path', d: 'M9 8V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4' },
  ],
  job: [{ t: 'ellipse', cx: 12, cy: 12, rx: 9, ry: 9 }, { t: 'path', d: 'M8 12.5l2.7 2.7L16 9.5' }],
  node: [
    { t: 'rect', x: 3, y: 4, w: 18, h: 6, rx: 1.5 }, { t: 'rect', x: 3, y: 14, w: 18, h: 6, rx: 1.5 },
    { t: 'path', d: 'M7 7h.01M7 17h.01' },
  ],
  endpoints: [
    { t: 'ellipse', cx: 6, cy: 12, rx: 2.5, ry: 2.5 }, { t: 'ellipse', cx: 18, cy: 6, rx: 2.5, ry: 2.5 },
    { t: 'ellipse', cx: 18, cy: 18, rx: 2.5, ry: 2.5 }, { t: 'path', d: 'M8.2 11l7.6-4M8.2 13l7.6 4' },
  ],
  sa: [{ t: 'ellipse', cx: 12, cy: 8, rx: 4, ry: 4 }, { t: 'path', d: 'M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7' }],
  pod: [
    { t: 'rect', x: 6, y: 5, w: 5.2, h: 5.2, rx: 1, fill: true }, { t: 'rect', x: 12.8, y: 5, w: 5.2, h: 5.2, rx: 1, fill: true },
    { t: 'rect', x: 2.4, y: 11.6, w: 5.2, h: 5.2, rx: 1, fill: true }, { t: 'rect', x: 9.2, y: 11.6, w: 5.2, h: 5.2, rx: 1, fill: true },
    { t: 'rect', x: 16, y: 11.6, w: 5.2, h: 5.2, rx: 1, fill: true },
  ],
};

export interface HexDef { id: ElId; pos: PosId; r: number; icon: IconName; label: string; pod?: boolean }
export const HEXES: HexDef[] = [
  { id: 'api', pos: 'api', r: 32, icon: 'api', label: 'kube-apiserver' },
  { id: 'etcd', pos: 'etcd', r: 32, icon: 'etcd', label: 'etcd' },
  { id: 'sched', pos: 'sched', r: 32, icon: 'sched', label: 'kube-scheduler' },
  { id: 'ctrl', pos: 'ctrl', r: 32, icon: 'ctrl', label: 'controller-mgr' },
  { id: 'k1', pos: 'k1', r: 22, icon: 'kubelet', label: 'kubelet' },
  { id: 'k2', pos: 'k2', r: 22, icon: 'kubelet', label: 'kubelet' },
  { id: 'k3', pos: 'k3', r: 22, icon: 'kubelet', label: 'kubelet' },
  { id: 'p1', pos: 'p1', r: 30, icon: 'pod', label: 'web-1', pod: true },
  { id: 'p2', pos: 'p2', r: 30, icon: 'pod', label: 'web-2', pod: true },
  { id: 'p3', pos: 'p3', r: 30, icon: 'pod', label: 'db-1', pod: true },
];

export function hexPoints(x: number, y: number, r: number): string {
  return [0, 1, 2, 3, 4, 5].map(k => {
    const a = (-90 + 60 * k) * Math.PI / 180;
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

/** Fixed layout of the explorer stage (same viewBox). */
export const EXPLORER = {
  api: [480, 100] as const,
  frame: { x: 60, y: 190, w: 840, h: 240 },
  dock: [480, 345] as const,
  hint: [480, 510] as const,
};
