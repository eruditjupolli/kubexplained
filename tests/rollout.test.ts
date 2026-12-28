/* The rolling-update model must obey the documented limits for every setting the playground allows. */
import { describe, expect, it } from 'vitest';
import { simulate, type RolloutParams } from '../src/lib/rollout';

const count = (pods: string[], s: string) => pods.filter(p => p === s).length;

describe('rolling update model', () => {
  const all: RolloutParams[] = [];
  for (const replicas of [1, 2, 3, 4, 5, 6])
    for (const maxSurge of [0, 1, 2, 3])
      for (const maxUnavailable of [0, 1, 2, 3])
        for (const startTicks of [1, 3])
          all.push({ replicas, maxSurge, maxUnavailable, startTicks, broken: false });

  it('never exceeds replicas + maxSurge Pods and never drops below replicas - maxUnavailable ready', () => {
    for (const p of all) {
      const surge = p.maxSurge === 0 && p.maxUnavailable === 0 ? 1 : p.maxSurge;
      const { frames } = simulate(p);
      for (const f of frames) {
        const [old, neu] = f.rows;
        const alive = old.pods.length - count(old.pods, 'terminating') + neu.pods.length;
        const ready = count(old.pods, 'running') + count(neu.pods, 'running');
        expect(alive, JSON.stringify(p)).toBeLessThanOrEqual(p.replicas + surge);
        expect(ready, JSON.stringify(p)).toBeGreaterThanOrEqual(p.replicas - p.maxUnavailable);
      }
    }
  });

  it('finishes with every Pod on the new ReplicaSet and the old one at zero', () => {
    for (const p of all) {
      const { frames, stats } = simulate(p);
      const [old, neu] = frames[frames.length - 1].rows;
      expect(stats.stalled, JSON.stringify(p)).toBe(false);
      expect(old.pods.length, JSON.stringify(p)).toBe(0);
      expect(count(neu.pods, 'running'), JSON.stringify(p)).toBe(p.replicas);
    }
  });

  it('keeps every row within the six slots the stage can draw', () => {
    for (const p of all) for (const f of simulate(p).frames) for (const r of f.rows) expect(Math.max(r.want, r.pods.length)).toBeLessThanOrEqual(6);
  });

  it('stalls safely when the new version is broken: old Pods keep serving', () => {
    const { frames, stats } = simulate({ replicas: 3, maxSurge: 1, maxUnavailable: 0, startTicks: 2, broken: true });
    const last = frames[frames.length - 1].rows;
    expect(stats.stalled).toBe(true);
    expect(count(last[0].pods, 'running')).toBe(3);
    expect(count(last[1].pods, 'running')).toBe(0);
    expect(last[1].pods.every(p => p === 'crashing')).toBe(true);
  });

  it('takes down only maxUnavailable old Pods when the new version is broken', () => {
    const { frames } = simulate({ replicas: 4, maxSurge: 0, maxUnavailable: 2, startTicks: 1, broken: true });
    const last = frames[frames.length - 1].rows;
    expect(count(last[0].pods, 'running')).toBe(2);
  });

  it('treats surge 0 with unavailable 0 as invalid and reports the adjustment', () => {
    const { stats } = simulate({ replicas: 3, maxSurge: 0, maxUnavailable: 0, startTicks: 1, broken: false });
    expect(stats.adjusted).toBe(true);
    expect(stats.stalled).toBe(false);
  });

  it('reports peak and minimum for the default settings (3 replicas, surge 1, unavailable 0)', () => {
    const { stats } = simulate({ replicas: 3, maxSurge: 1, maxUnavailable: 0, startTicks: 2, broken: false });
    expect(stats.peakPods).toBe(4);
    expect(stats.minReady).toBe(3);
  });
});
