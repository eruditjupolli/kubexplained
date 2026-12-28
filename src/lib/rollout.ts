/* A tiny model of a Deployment rolling update, used by the playground and the animated steps.
   It follows the documented rules: new Pods are created while total <= replicas + maxSurge, and old
   Pods are removed while ready >= replicas - maxUnavailable. One tick is one frame of the animation. */
import type { DeployInfo, Frame, PodState, RsRow } from './types';

export type WorkloadFrame = Frame & { rows: RsRow[] };

export interface RolloutParams {
  replicas: number;
  maxSurge: number;
  maxUnavailable: number;
  /** Ticks a new Pod needs before it is ready (1-3). */
  startTicks: number;
  /** The new version crashes on start, so new Pods never become ready. */
  broken: boolean;
}

export interface RolloutStats {
  /** The highest number of Pods (not counting stopping ones) alive at once. */
  peakPods: number;
  /** The lowest number of ready Pods during the update. */
  minReady: number;
  /** The update did not finish because new Pods never became ready. */
  stalled: boolean;
  /** Both limits were 0, which Kubernetes rejects, so a surge of 1 was used. */
  adjusted: boolean;
  frames: number;
}

export const OLD_IMAGE = 'web:1.0';
export const NEW_IMAGE = 'web:1.1';

const OLD_NAME = 'web-6f9c7d8b5';
const NEW_NAME = 'web-5d7b9c6f4';

interface State { oldN: number; oldT: number; ready: number; pend: number[] }

export function simulate(input: RolloutParams): { frames: WorkloadFrame[]; stats: RolloutStats } {
  const replicas = Math.max(1, Math.round(input.replicas));
  const adjusted = input.maxSurge <= 0 && input.maxUnavailable <= 0;
  const surge = adjusted ? 1 : Math.max(0, Math.round(input.maxSurge));
  const unavail = Math.max(0, Math.round(input.maxUnavailable));
  const start = Math.max(1, Math.round(input.startTicks));

  const s: State = { oldN: replicas, oldT: 0, ready: 0, pend: [] };
  const frames: WorkloadFrame[] = [];
  const dep: DeployInfo = { name: 'web', image: NEW_IMAGE, replicas };
  let peakPods = replicas, minReady = replicas, last = '';
  let same = 0;

  const snapshot = (caption: string): WorkloadFrame => {
    const bad = input.broken;
    const oldPods: PodState[] = [...Array<PodState>(s.oldN).fill('running'), ...Array<PodState>(s.oldT).fill('terminating')];
    const newPods: PodState[] = [...Array<PodState>(s.ready).fill('running'), ...Array<PodState>(s.pend.length).fill(bad ? 'crashing' : 'pending')];
    const old: RsRow = { id: 'old', name: OLD_NAME, image: OLD_IMAGE, want: s.oldN, pods: oldPods };
    const neu: RsRow = { id: 'new', name: NEW_NAME, image: NEW_IMAGE, want: s.ready + s.pend.length, pods: newPods };
    return { rows: [old, neu], deploy: dep, hl: ['deploy', 'old', 'new'], caption };
  };

  frames.push(snapshot(`Start: ${replicas} Pods run ${OLD_IMAGE}. You change the image to ${NEW_IMAGE}.`));

  for (let tick = 1; tick <= 60; tick++) {
    s.oldT = 0; // Pods that were stopping are gone
    s.pend = s.pend.map(a => a + 1);
    if (!input.broken) {
      const done = s.pend.filter(a => a >= start).length;
      s.ready += done;
      s.pend = s.pend.filter(a => a < start);
    }

    const total = s.oldN + s.ready + s.pend.length;
    const readyNow = s.oldN + s.ready;
    const notes: string[] = [];

    // 1. scale the new ReplicaSet up, within the surge limit
    const newCount = s.ready + s.pend.length;
    const add = Math.min(replicas - newCount, Math.max(0, replicas + surge - total));
    for (let i = 0; i < add; i++) s.pend.push(0);
    if (add > 0) notes.push(`${add} new Pod${add > 1 ? 's' : ''} start (limit: ${replicas + surge} Pods at once)`);

    // 2. scale the old ReplicaSet down, keeping enough Pods ready
    const remove = Math.min(s.oldN, Math.max(0, readyNow - (replicas - unavail)));
    s.oldN -= remove; s.oldT = remove;
    if (remove > 0) notes.push(`${remove} old Pod${remove > 1 ? 's' : ''} stop (keep at least ${replicas - unavail} ready)`);

    const done = s.oldN === 0 && s.ready === replicas;
    if (!notes.length) notes.push(done ? `Done: all ${replicas} Pods run ${NEW_IMAGE}. The old ReplicaSet stays at 0.` : 'Waiting for new Pods to become ready…');

    peakPods = Math.max(peakPods, s.oldN + s.ready + s.pend.length);
    minReady = Math.min(minReady, s.oldN + s.ready);

    const frame = snapshot(notes.join(' · '));
    frames.push(frame);
    if (done && s.oldT === 0) break;

    const sig = `${s.oldN}/${s.oldT}/${s.ready}/${s.pend.length}`;
    same = sig === last ? same + 1 : 0;
    last = sig;
    if (input.broken && same >= 2) { frame.caption = `Stalled: new Pods never become ready, so no more old Pods are removed. Users are served by the ${s.oldN + s.oldT === 0 ? 'remaining' : s.oldN} old Pod${s.oldN === 1 ? '' : 's'}.`; break; }
  }

  const stalled = input.broken && !(s.oldN === 0 && s.ready === replicas);
  return { frames, stats: { peakPods, minReady, stalled, adjusted, frames: frames.length } };
}
