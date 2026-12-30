/* Guards the lesson data. TypeScript catches wrong ids at compile time; these tests catch
   the content rules a type can't express. They run on every lesson automatically. */
import { describe, expect, it } from 'vitest';
import { course, levels, levelOf, lessons } from '../src/lessons';
import { EXPLORER, HEXES, POS, ICONS } from '../src/lib/layout';
import { parse } from '../src/lib/markup';
import { tokenize } from '../src/lib/yaml';
import type { Bubble, DocumentLesson, ExplorerLesson, Lesson, Scene, StepsLesson } from '../src/lib/types';

const RAW_HTML = /<\/?(b|i|em|strong|code|span|mark|a|div|p|br|script|img|svg|iframe|style)\b/i;
const EL_IDS = new Set<string>([...HEXES.map(h => h.id), 'user', 'np']);

const bubbleStrings = (b: Pick<Bubble, 'who' | 'tabs'>, out: string[]) => {
  out.push(b.who);
  Object.values(b.tabs).forEach(([c, o]) => out.push(c, o));
};

/** Every string a lesson can show. */
function strings(l: Lesson): string[] {
  const out: string[] = [l.title, l.sub, l.docs.label];
  if (l.format === 'steps') {
    const scene = (s: Scene) => (s.bubbles ?? []).forEach(b => bubbleStrings(b, out));
    l.steps.forEach(s => { out.push(s.label, s.title, ...s.body, ...(s.tips ?? []).map(x => x.text)); if (s.example) bubbleStrings(s.example, out); scene(s.scene); });
    l.practice.forEach(q => { out.push(q.title, q.prompt, ...q.options.flatMap(o => [o.t, o.why])); scene(q.scene); });
  } else if (l.format === 'explorer') {
    out.push(l.frame, l.intro.title, ...l.intro.body);
    l.links.forEach(k => out.push(k.label));
    l.items.forEach(i => {
      out.push(i.label, i.name, i.kicker, i.watches, i.acts, ...i.body, ...(i.tips ?? []).map(x => x.text));
      bubbleStrings(i.example, out);
    });
  } else {
    out.push(l.intro.title, ...l.intro.body);
    l.fields.forEach(f => {
      out.push(f.label, f.kicker, f.writer, f.needed, ...f.body, ...(f.tips ?? []).map(x => x.text));
      bubbleStrings(f.example, out);
    });
  }
  return out;
}

const scenes = (l: StepsLesson): [string, Scene][] => [
  ...l.steps.map((s, i): [string, Scene] => [`step ${i + 1}`, s.scene]),
  ...l.practice.map((q, i): [string, Scene] => [`question ${i + 1}`, q.scene]),
];

describe('course', () => {
  it('has unique lesson ids that all appear in the outline', () => {
    const ids = lessons.map(l => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(course.some(c => c.id === id), `${id} missing from course`).toBe(true);
  });

  it('lists every lesson once, under the level the lesson itself declares', () => {
    expect(levels.map(l => l.id)).toEqual(['beginner', 'intermediate', 'advanced']);
    const listed = course.filter(c => c.id).map(c => c.id!);
    expect(new Set(listed).size, 'a lesson is listed twice').toBe(listed.length);
    for (const l of lessons) expect(levelOf(l.id)?.title, `${l.id}: level in the outline differs from the lesson's own level`).toBe(l.level);
    for (const c of course) if (c.id) expect(lessons.some(l => l.id === c.id), `outline points at unknown lesson ${c.id}`).toBe(true);
  });
});

describe.each(lessons.map(l => [l.id, l] as const))('lesson %s (all formats)', (_id, lesson) => {
  it('links to the official Kubernetes docs over https', () => {
    expect(lesson.docs.url).toMatch(/^https:\/\/kubernetes\.io\//);
  });

  it('uses inline markup only: no raw HTML, no unbalanced markers', () => {
    for (const str of strings(lesson)) {
      expect(RAW_HTML.test(str), `raw HTML in: ${str}`).toBe(false);
      for (const span of parse(str)) {
        if (span.k === 'b' || span.k === 'i') expect(/`|\*\*|\{(good|bad|mark|dim)\|/.test(span.v), `markup nested inside ${span.k} (not supported): ${str}`).toBe(false);
        if (span.k === 'text') expect(/\*\*|`|\{(good|bad|mark|dim)\|/.test(span.v), `unbalanced markup in: ${str}`).toBe(false);
      }
    }
  });
});

describe.each(lessons.filter((l): l is StepsLesson => l.format === 'steps').map(l => [l.id, l] as const))('steps lesson %s', (_id, lesson) => {
  it('has steps with every required field', () => {
    expect(lesson.steps.length).toBeGreaterThan(0);
    for (const s of lesson.steps) {
      for (const f of [s.label, s.title]) expect(f.trim().length, `empty field in "${s.title}"`).toBeGreaterThan(0);
      expect(s.body.length, `"${s.title}" needs 2+ paragraphs`).toBeGreaterThanOrEqual(2);
      for (const p of s.body) expect(p.trim().length, `empty paragraph in "${s.title}"`).toBeGreaterThan(60);
    }
  });

  it('references only real elements and anchors in every scene', () => {
    for (const [where, s] of scenes(lesson)) {
      for (const id of s.focus ?? []) expect(EL_IDS.has(id), `${where}: unknown focus "${id}"`).toBe(true);
      for (const path of s.flows ?? []) {
        expect(path.length, `${where}: a flow needs 2+ points`).toBeGreaterThanOrEqual(2);
        for (const p of path) if (typeof p === 'string') expect(p in POS, `${where}: unknown flow point "${p}"`).toBe(true);
      }
      for (const b of s.bubbles ?? []) {
        if (typeof b.at === 'string') expect(b.at in POS, `${where}: unknown bubble anchor "${b.at}"`).toBe(true);
        expect(Object.keys(b.tabs).length, `${where}: bubble needs a tab`).toBeGreaterThan(0);
        if (b.tab) expect(b.tab in b.tabs, `${where}: default tab "${b.tab}" missing`).toBe(true);
      }
    }
  });

  it('puts every example terminal on a real stage element', () => {
    for (const s of lesson.steps) if (s.example) {
      expect(s.example.at, `step "${s.title}": example needs an anchor (at)`).toBeDefined();
      if (typeof s.example.at === 'string') expect(s.example.at in POS, `step "${s.title}": unknown anchor "${s.example.at}"`).toBe(true);
      if (s.example.tab) expect(s.example.tab in s.example.tabs).toBe(true);
    }
  });

  it('workload lessons: every scene has a deploy or ReplicaSet rows that fit the stage', () => {
    if (lesson.stage !== 'workload') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [{ deploy: s.deploy, rows: s.rows, hl: s.hl }, ...(s.frames ?? [])];
      expect(s.frames === undefined || s.frames.length >= 2, `${where}: an animation needs 2+ frames`).toBe(true);
      pictures.forEach((f, n) => {
        const at = `${where}, picture ${n}`;
        expect(f.rows?.length, `${at}: workload scenes need 1-2 rows`).toBeGreaterThanOrEqual(1);
        expect(f.rows!.length).toBeLessThanOrEqual(2);
        for (const r of f.rows!) {
          expect(Math.max(r.want, r.pods.length), `${at}: "${r.name}" has more than 6 slots`).toBeLessThanOrEqual(6);
          expect(r.want).toBeGreaterThanOrEqual(0);
        }
        expect(new Set(f.rows!.map(r => r.id)).size, `${at}: duplicate row ids`).toBe(f.rows!.length);
        for (const h of f.hl ?? []) expect(h === 'deploy' ? !!f.deploy : f.rows!.some(r => r.id === h), `${at}: highlight "${h}" does not exist`).toBe(true);
      });
    }
  });

  it('service lessons: every picture has valid Pods and a request that reaches a real Pod', () => {
    if (lesson.stage !== 'service') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.svc, ...(s.frames ?? []).map(f => f.svc)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: service scenes need svc`).toBeDefined();
        expect(v!.pods.length, `${at}: 1-4 Pods`).toBeGreaterThanOrEqual(1);
        expect(v!.pods.length).toBeLessThanOrEqual(4);
        if (v!.hit !== undefined && !v!.fail) {
          const p = v!.pods[v!.hit];
          expect(p, `${at}: hit points at a missing Pod`).toBeDefined();
          expect(p.state, `${at}: a request reaches a Pod that cannot answer`).toBe('running');
          expect(p.match !== false, `${at}: a request reaches a Pod the selector does not match`).toBe(true);
        }
        if (v!.entry) expect(v!.client?.outside, `${at}: an entry point needs a client outside the cluster`).toBe(true);
      });
    }
  });

  it('config lessons: every picture fits the stage and references real sources', () => {
    if (lesson.stage !== 'config') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.cfg, ...(s.frames ?? []).map(f => f.cfg)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: config scenes need cfg`).toBeDefined();
        expect(v!.sources.length, `${at}: 1-2 sources`).toBeGreaterThanOrEqual(1);
        expect(v!.sources.length).toBeLessThanOrEqual(2);
        for (const src of v!.sources) expect(src.entries.length, `${at}: "${src.name}" has more than 4 entries`).toBeLessThanOrEqual(4);
        expect(v!.pod.env.length, `${at}: at most 4 env rows`).toBeLessThanOrEqual(4);
        expect(v!.pod.files.length, `${at}: at most 4 file rows`).toBeLessThanOrEqual(4);
        for (const r of [...v!.pod.env, ...v!.pod.files]) if (r.from) expect(v!.sources.some(x => x.id === r.from), `${at}: row "${r.k}" comes from a missing source`).toBe(true);
        if (v!.flow) expect((v!.flow === 'env' ? v!.pod.env : v!.pod.files).length, `${at}: flow "${v!.flow}" has no rows to land on`).toBeGreaterThan(0);
        if (v!.pod.files.length) expect(v!.pod.mountDir, `${at}: files need a mountDir`).toBeDefined();
      });
    }
  });

  it('ingress lessons: every picture has 1-2 Services, 0-2 Pods each, 1-3 rules, and a request that can land', () => {
    if (lesson.stage !== 'ingress') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.ing, ...(s.frames ?? []).map(f => f.ing)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: ingress scenes need ing`).toBeDefined();
        expect(v!.svcs.length, `${at}: 1-2 Services`).toBeGreaterThanOrEqual(1);
        expect(v!.svcs.length).toBeLessThanOrEqual(2);
        for (const sv of v!.svcs) expect(sv.pods.length, `${at}: "${sv.name}" has more than 2 Pods`).toBeLessThanOrEqual(2);
        expect((v!.rules ?? []).length, `${at}: at most 3 rules`).toBeLessThanOrEqual(3);
        for (const r of v!.rules ?? []) expect(v!.svcs.some(sv => sv.name === r.to), `${at}: rule points at missing Service "${r.to}"`).toBe(true);
        if (v!.fail === 'ingress') expect(v!.ingress, `${at}: a failure at the Ingress needs an Ingress`).toBeDefined();
        if (v!.fail === 'svc') expect(v!.hit, `${at}: a failure at a Service needs hit`).toBeDefined();
        if (v!.hit) {
          const sv = v!.svcs[v!.hit.svc];
          expect(sv, `${at}: hit points at a missing Service`).toBeDefined();
          if (v!.hit.pod !== undefined && !v!.fail) {
            const p = sv.pods[v!.hit.pod];
            expect(p, `${at}: hit points at a missing Pod`).toBeDefined();
            expect(p.state, `${at}: a request reaches a Pod that cannot answer`).toBe('running');
          }
          if (v!.ingress && !v!.fail) expect(v!.ingress.controller, `${at}: a request is routed with no controller`).toBe(true);
        }
      });
    }
  });

  it('scheduling lessons: every picture has 1-3 nodes whose Pods fit in the capacity bars', () => {
    if (lesson.stage !== 'sched') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.sched, ...(s.frames ?? []).map(f => f.sched)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: scheduling scenes need sched`).toBeDefined();
        expect(v!.nodes.length, `${at}: 1-3 nodes`).toBeGreaterThanOrEqual(1);
        expect(v!.nodes.length).toBeLessThanOrEqual(3);
        for (const nd of v!.nodes) {
          expect(nd.pods.length, `${at}: "${nd.name}" has more than 4 Pods`).toBeLessThanOrEqual(4);
          for (const k of ['cpu', 'mem'] as const) expect(nd.pods.reduce((a, p) => a + p[k], 0), `${at}: "${nd.name}" reserves more ${k} than it has`).toBeLessThanOrEqual(nd[k]);
        }
        if (v!.to !== undefined) {
          const target = v!.nodes[v!.to];
          expect(target, `${at}: "to" points at a missing node`).toBeDefined();
          if (target.verdict) expect(target.verdict.ok, `${at}: the Pod is sent to a node that said no`).toBe(true);
          expect(v!.pod, `${at}: "to" needs a Pod`).toBeDefined();
        }
        // The verdicts must agree with the arithmetic of the bars for a Pending Pod.
        const rq = /cpu (\d+)m · mem (\d+)Mi/.exec(v!.pod?.req ?? '');
        if (rq && v!.pod!.state === 'pending') {
          const want = { cpu: Number(rq[1]), mem: Number(rq[2]) };
          for (const nd of v!.nodes) {
            const free = { cpu: nd.cpu - nd.pods.reduce((a, p) => a + p.cpu, 0), mem: nd.mem - nd.pods.reduce((a, p) => a + p.mem, 0) };
            const fits = free.cpu >= want.cpu && free.mem >= want.mem;
            const text = nd.verdict?.text ?? '';
            if (/Insufficient cpu/.test(text)) expect(free.cpu < want.cpu, `${at}: "${nd.name}" says Insufficient cpu but has ${free.cpu}m free for ${want.cpu}m`).toBe(true);
            if (/not enough memory/.test(text)) expect(free.mem < want.mem, `${at}: "${nd.name}" says not enough memory but has ${free.mem}Mi free for ${want.mem}Mi`).toBe(true);
            if (nd.verdict?.ok) expect(fits, `${at}: "${nd.name}" is marked as fitting but has only ${free.cpu}m / ${free.mem}Mi free for ${want.cpu}m / ${want.mem}Mi`).toBe(true);
          }
        }
        for (const m of v!.pod?.meters ?? []) expect(m.over === (m.use >= m.limit), `${at}: meter "${m.label}" over-flag does not match its numbers`).toBe(true);
      });
    }
  });

  it('triage lessons: the journey track is consistent and every card fits', () => {
    if (lesson.stage !== 'triage') return;
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.tri, ...(s.frames ?? []).map(f => f.tri)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: triage scenes need tri`).toBeDefined();
        expect(v!.stages.length, `${at}: one entry per stage`).toBe(6);
        const firstBad = v!.stages.findIndex(x => x !== 'ok');
        // Passed stages come first, then at most one failure, then stages not looked at yet.
        if (firstBad >= 0) expect(v!.stages.slice(firstBad + (v!.stages[firstBad] === 'fail' ? 1 : 0)).every(x => x === 'todo'), `${at}: stages after the first problem must be "todo"`).toBe(true);
        expect(v!.stages.filter(x => x === 'fail').length, `${at}: at most one failing stage`).toBeLessThanOrEqual(1);
        expect(v!.cards.length, `${at}: at most 4 cards`).toBeLessThanOrEqual(4);
        for (const c of v!.cards) {
          expect(c.title.length, `${at}: card title "${c.title}" is too long`).toBeLessThanOrEqual(19);
          expect((c.lines ?? []).length, `${at}: card "${c.title}" has more than 3 lines`).toBeLessThanOrEqual(3);
          for (const ln of c.lines ?? []) expect(ln.length, `${at}: line "${ln}" is too long for a card`).toBeLessThanOrEqual(26);
        }
      });
    }
  });

  it('lifecycle lessons: every timeline obeys the rules of probes and traffic', () => {
    if (lesson.stage !== 'lifecycle') return;
    const CONTAINER = ['', 'start', 'run', 'restart', 'stop', 'gone'], PROBE = ['', 'ok', 'fail', 'skip'], TRAFFIC = ['', 'on', 'off', 'drop'];
    for (const [where, s] of scenes(lesson)) {
      const pictures = [s.life, ...(s.frames ?? []).map(f => f.life)];
      pictures.forEach((v, n) => {
        const at = `${where}, picture ${n}`;
        expect(v, `${at}: lifecycle scenes need life`).toBeDefined();
        const len = v!.container.length;
        expect(len, `${at}: 1-12 ticks`).toBeGreaterThanOrEqual(1);
        expect(len).toBeLessThanOrEqual(12);
        for (const k of ['startup', 'readiness', 'liveness', 'traffic'] as const) expect(v![k].length, `${at}: row "${k}" is longer than the container row`).toBeLessThanOrEqual(len);
        const rows = v!.rows ?? ['startup', 'readiness', 'liveness'];
        let startupDone = false, failsR = 0, failsL = 0;
        for (let i = 0; i < len; i++) {
          const c = v!.container[i], st = v!.startup[i] ?? '', r = v!.readiness[i] ?? '', l = v!.liveness[i] ?? '', t = v!.traffic[i] ?? '';
          const tick = `${at}, tick ${i + 1}`;
          expect(CONTAINER.includes(c), `${tick}: bad container cell "${c}"`).toBe(true);
          for (const p of [st, r, l]) expect(PROBE.includes(p), `${tick}: bad probe cell "${p}"`).toBe(true);
          expect(TRAFFIC.includes(t), `${tick}: bad traffic cell "${t}"`).toBe(true);
          for (const [k, p] of [['startup', st], ['readiness', r], ['liveness', l]] as const) {
            if (p !== '') expect(rows.includes(k), `${tick}: probe "${k}" is drawn but not in rows`).toBe(true);
            if (p !== '') expect(['run', 'restart'].includes(c), `${tick}: probe "${k}" runs in a container that is "${c}"`).toBe(true);
          }
          if (t === 'on') expect(c, `${tick}: traffic reaches a container that is "${c}"`).toBe('run');
          if (t === 'drop') expect(['stop', 'gone'].includes(c), `${tick}: a request is dropped by a container that is "${c}"`).toBe(true);
          if (startupDone) expect(st, `${tick}: the startup probe runs again after it passed`).toBe('');
          if (st === 'ok') startupDone = true;
          if (rows.includes('readiness') && r === 'ok') expect(t, `${tick}: ready, but kept out of traffic`).not.toBe('off');
          // Three failures in a row are a verdict; fewer are forgiven.
          failsR = r === 'fail' ? failsR + 1 : 0;
          failsL = l === 'fail' ? failsL + 1 : 0;
          if (t === 'on') expect(failsR, `${tick}: 3 readiness failures in a row, but still receiving traffic`).toBeLessThan(3);
          if (failsL === 3) expect(c, `${tick}: the 3rd liveness failure must restart the container`).toBe('restart');
          if (c === 'restart') expect(failsL, `${tick}: restarted without 3 liveness failures in a row`).toBeGreaterThanOrEqual(3);
        }
      });
    }
  });

  it('keeps terminal bubbles for Practice only (Learn scenes stay clean)', () => {
    for (const s of lesson.steps) expect(s.scene.bubbles, `step "${s.title}" has stage bubbles`).toBeUndefined();
  });

  it('has exactly one correct answer per question and a valid review link', () => {
    for (const q of lesson.practice) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.options.filter(o => o.ok).length, `"${q.title}" must have exactly one correct option`).toBe(1);
      expect(q.review).toBeGreaterThanOrEqual(0);
      expect(q.review).toBeLessThan(lesson.steps.length);
      for (const o of q.options) expect(o.why.trim().length, `"${q.title}": every option needs an explanation`).toBeGreaterThan(0);
    }
  });
});

describe.each(lessons.filter((l): l is ExplorerLesson => l.format === 'explorer').map(l => [l.id, l] as const))('explorer lesson %s', (_id, lesson) => {
  it('has unique items with complete content', () => {
    const ids = lesson.items.map(i => i.id);
    expect(new Set(ids).size, 'duplicate item ids').toBe(ids.length);
    expect(lesson.items.length).toBeGreaterThanOrEqual(2);
    for (const i of lesson.items) {
      for (const f of [i.label, i.name, i.watches, i.acts]) expect(f.trim().length, `empty field in "${i.label}"`).toBeGreaterThan(0);
      expect(i.body.length, `"${i.label}" needs 2+ paragraphs`).toBeGreaterThanOrEqual(2);
      expect(i.icon in ICONS, `"${i.label}": unknown icon`).toBe(true);
      expect(Object.keys(i.example.tabs).length).toBeGreaterThan(0);
      if (i.example.tab) expect(i.example.tab in i.example.tabs, `"${i.label}": default tab missing`).toBe(true);
    }
  });

  it('keeps every item inside the frame without overlapping another', () => {
    const f = EXPLORER.frame, R = 34;
    for (const i of lesson.items) {
      expect(i.x - R, `${i.label} left of frame`).toBeGreaterThanOrEqual(f.x);
      expect(i.x + R, `${i.label} right of frame`).toBeLessThanOrEqual(f.x + f.w);
      expect(i.y - R, `${i.label} above frame`).toBeGreaterThanOrEqual(f.y);
      expect(i.y + R + 24, `${i.label} label below frame`).toBeLessThanOrEqual(f.y + f.h);
    }
    for (const a of lesson.items) for (const b of lesson.items) {
      if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.label} overlaps ${b.label}`).toBeGreaterThan(2 * R + 20);
    }
  });

  it('links only items that exist', () => {
    const ids = new Set(lesson.items.map(i => i.id));
    for (const l of lesson.links) {
      expect(ids.has(l.from), `link from unknown "${l.from}"`).toBe(true);
      expect(ids.has(l.to), `link to unknown "${l.to}"`).toBe(true);
    }
  });
});

describe.each(lessons.filter((l): l is DocumentLesson => l.format === 'document').map(l => [l.id, l] as const))('document lesson %s', (_id, lesson) => {
  it('has unique fields with complete content', () => {
    const ids = lesson.fields.map(f => f.id);
    expect(new Set(ids).size, 'duplicate field ids').toBe(ids.length);
    for (const f of lesson.fields) {
      for (const t of [f.label, f.writer, f.needed]) expect(t.trim().length, `empty field in "${f.label}"`).toBeGreaterThan(0);
      expect(f.body.length, `"${f.label}" needs 2+ paragraphs`).toBeGreaterThanOrEqual(2);
      expect(Object.keys(f.example.tabs).length).toBeGreaterThan(0);
      if (f.example.tab) expect(f.example.tab in f.example.tabs, `"${f.label}": default tab missing`).toBe(true);
    }
  });

  it('only covers lines that exist, and covers every line so any click selects something', () => {
    const n = lesson.yaml.length;
    const covered = new Set<number>();
    for (const f of lesson.fields) {
      expect(f.lines.length, `"${f.label}" has no lines`).toBeGreaterThan(0);
      for (const [a, b] of f.lines) {
        expect(a, `"${f.label}" range start`).toBeGreaterThanOrEqual(1);
        expect(b, `"${f.label}" range end`).toBeLessThanOrEqual(n);
        expect(a).toBeLessThanOrEqual(b);
        for (let i = a; i <= b; i++) covered.add(i);
      }
    }
    for (let i = 1; i <= n; i++) expect(covered.has(i), `line ${i} ("${lesson.yaml[i - 1]}") is not covered by any field`).toBe(true);
    expect(lesson.ghostFrom).toBeGreaterThanOrEqual(1);
    expect(lesson.ghostFrom).toBeLessThanOrEqual(n + 1);
  });

  it('shows valid-looking YAML: no tabs, two-space indentation', () => {
    for (const line of lesson.yaml) {
      expect(line.includes('\t'), `tab in: ${line}`).toBe(false);
      expect((line.length - line.trimStart().length) % 2, `odd indentation: ${line}`).toBe(0);
    }
  });

  it('colours every line without changing its text', () => {
    for (const line of lesson.yaml) expect(tokenize(line).map(t => t.v).join(''), `round-trip failed: ${line}`).toBe(line);
  });
});

describe('markup parser', () => {
  it('renders plain text and styles, and never produces HTML', () => {
    expect(parse('a **b** `c` *d* {bad|e} f')).toEqual([
      { k: 'text', v: 'a ' }, { k: 'b', v: 'b' }, { k: 'text', v: ' ' }, { k: 'code', v: 'c' }, { k: 'text', v: ' ' },
      { k: 'i', v: 'd' }, { k: 'text', v: ' ' }, { k: 'bad', v: 'e' }, { k: 'text', v: ' f' },
    ]);
    expect(parse('<img src=x onerror=alert(1)>')).toEqual([{ k: 'text', v: '<img src=x onerror=alert(1)>' }]);
  });
});
