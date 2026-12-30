/* Lesson 11 — Probes & the Pod lifecycle (Intermediate, track: Workloads; steps format, lifecycle stage).
   Sources: https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
            https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { Frame, LifeCell, LifeView, Scene, StepsLesson } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

/** One tick of a story: the state of every row at that moment, and the sentence shown under it. */
interface Tick { c: LifeCell; s?: LifeCell; r?: LifeCell; l?: LifeCell; t: LifeCell; say: string; note?: string }
type Rows = NonNullable<LifeView['rows']>;

/** Turns a story into frames: frame k shows the first k+1 ticks, so the time line grows from left to right. */
const play = (ticks: Tick[], rows: Rows, note?: string): Frame[] =>
  ticks.map((_, k) => {
    const upto = ticks.slice(0, k + 1);
    return {
      caption: ticks[k].say,
      life: { rows, note: ticks[k].note ?? note, container: upto.map(x => x.c), startup: upto.map(x => x.s ?? ''), readiness: upto.map(x => x.r ?? ''), liveness: upto.map(x => x.l ?? ''), traffic: upto.map(x => x.t) },
    };
  });
const last = (frames: Frame[]) => frames[frames.length - 1].life!;

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (life: LifeView, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>): Scene =>
  ({ life, bubbles: [{ at, who, side: 'bottom', tabs: tabs as Record<string, [string, string]> }] });

const AT = [480, 330] as const;

// 1. A normal start: the container runs before it is ready.
const normal = play([
  { c: 'start', t: 'off', say: 'The kubelet starts the container. Nothing is checked yet, and no traffic arrives.' },
  { c: 'run', r: 'fail', l: 'ok', t: 'off', say: 'It is running, but not ready: the readiness probe says "not yet", so no traffic.' },
  { c: 'run', r: 'fail', l: 'ok', t: 'off', say: 'Still warming up. The liveness probe is happy: the process is alive.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'Readiness passes: the Pod joins the Service endpoints and gets traffic.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'Running, ready and alive. Every probe repeats on a timer from now on.' },
], ['readiness', 'liveness']);

// 2. A slow starter protected by a startup probe.
const slowStart = play([
  { c: 'start', t: 'off', say: 'The container starts. This app needs about a minute to boot.' },
  { c: 'run', s: 'fail', r: 'skip', l: 'skip', t: 'off', say: 'The startup probe fails: fine, it is still booting. The other two probes wait.' },
  { c: 'run', s: 'fail', r: 'skip', l: 'skip', t: 'off', say: 'Failing here is allowed, up to a limit. Nothing is killed yet.' },
  { c: 'run', s: 'fail', r: 'skip', l: 'skip', t: 'off', say: 'Still booting. Liveness cannot kill it, because it has not begun checking.' },
  { c: 'run', s: 'ok', r: 'fail', l: 'ok', t: 'off', say: 'The startup probe passes once, and stops. Now readiness and liveness take over.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'Ready, and the Pod joins the Service. The slow boot was never mistaken for a hang.' },
], ['startup', 'readiness', 'liveness']);

// 3. Readiness: a temporary problem removes the Pod from traffic, without a restart.
const readiness = play([
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'The Pod serves traffic normally.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'All good. Probes run every few seconds.' },
  { c: 'run', r: 'fail', l: 'ok', t: 'off', say: 'The database hiccups. Readiness fails: the Pod is taken out of the Service.' },
  { c: 'run', r: 'fail', l: 'ok', t: 'off', say: 'No traffic, but the container is left alone. It is not restarted.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'It recovers, and is put back into rotation automatically.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'Readiness is about traffic only. It never restarts anything.' },
], ['readiness', 'liveness']);

// 4. Liveness: a stuck process is restarted.
const liveness = play([
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'A healthy Pod: ready and alive.' },
  { c: 'run', r: 'fail', l: 'fail', t: 'off', say: 'The app deadlocks. Both probes start to fail. Failure 1 of 3 for liveness.' },
  { c: 'run', r: 'fail', l: 'fail', t: 'off', say: 'Failure 2 of 3. The kubelet waits: one slow answer is not a verdict.' },
  { c: 'restart', r: 'fail', l: 'fail', t: 'off', say: 'Failure 3 of 3. The kubelet kills the container and restarts it.' },
  { c: 'start', t: 'off', say: 'A fresh container starts. The restart count goes up by one.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'The new container is healthy, and the Pod is back in rotation.' },
], ['readiness', 'liveness']);

// 5. The classic mistake, then the fix.
const crashLoop: Tick[] = [
  { c: 'start', t: 'off', say: 'A slow app starts. It has a liveness probe, but no startup probe.' },
  { c: 'run', l: 'fail', t: 'off', say: 'Liveness fails: the app is still loading. Failure 1 of 3.' },
  { c: 'run', l: 'fail', t: 'off', say: 'Failure 2 of 3. The app needed 60 seconds, and it has had 20.' },
  { c: 'restart', l: 'fail', t: 'off', say: 'Failure 3 of 3. The kubelet kills a perfectly healthy, slow app.' },
  { c: 'start', t: 'off', say: 'It restarts, and loads from the beginning. The same thing will happen again.' },
  { c: 'run', l: 'fail', t: 'off', say: 'A restart loop: the app never finishes booting.' },
];
const fixed: Tick[] = [
  { c: 'start', t: 'off', say: 'The fix: add a startup probe. The app starts again.' },
  { c: 'run', s: 'fail', l: 'skip', t: 'off', say: 'Liveness now waits. The startup probe may fail for up to five minutes.' },
  { c: 'run', s: 'fail', l: 'skip', t: 'off', say: 'The app keeps loading, and nobody interrupts it.' },
  { c: 'run', s: 'ok', l: 'ok', t: 'off', say: 'Boot finished: startup passes, and liveness takes over.' },
  { c: 'run', r: 'ok', l: 'ok', t: 'on', say: 'Ready. No restarts, and the app is no longer killed while it is starting.' },
];
// Both halves share one time line, with a gap column between them, so the bug and the fix are always both on screen.
const GAP = (say: string): Tick => ({ c: '', t: '', say });
const withNote = (ticks: Tick[], note: string): Tick[] => ticks.map(x => ({ ...x, note }));
const problem = play([...withNote(crashLoop, 'without a startup probe'), GAP('Now the same app again, with the fix.'), ...withNote(fixed, 'with a startup probe')], ['startup', 'readiness', 'liveness']);

// 6. Thresholds: a single miss is forgiven.
const thresholds = play([
  { c: 'run', r: 'ok', t: 'on', say: 'The probe runs on a timer, here every 10 seconds, and it passes.' },
  { c: 'run', r: 'fail', t: 'on', say: 'One miss. Failure threshold is 3, so nothing changes yet.' },
  { c: 'run', r: 'fail', t: 'on', say: 'A second miss in a row. Still in rotation.' },
  { c: 'run', r: 'ok', t: 'on', say: 'A pass resets the count. Two misses did no harm.' },
  { c: 'run', r: 'fail', t: 'on', say: 'Misses start counting again: 1.' },
  { c: 'run', r: 'fail', t: 'on', say: 'Miss 2.' },
  { c: 'run', r: 'fail', t: 'off', say: 'Miss 3 in a row: that is a verdict. The Pod is taken out of traffic.' },
], ['readiness'], 'failureThreshold 3 · periodSeconds 10');

// 7. A graceful stop.
const graceful = play([
  { c: 'run', r: 'ok', t: 'on', say: 'The Pod is serving traffic.' },
  { c: 'run', r: 'ok', t: 'on', say: 'You delete it, or a rollout replaces it.' },
  { c: 'stop', t: 'off', say: 'The Pod becomes Terminating. It leaves the endpoints, and the container gets SIGTERM.' },
  { c: 'stop', t: 'off', say: 'The app finishes its in-flight requests and closes connections. The clock is running.' },
  { c: 'stop', t: 'off', say: 'It has terminationGracePeriodSeconds, 30 by default, to finish.' },
  { c: 'gone', t: 'off', say: 'The process exits in time. The Pod is gone. Otherwise: SIGKILL, with no more chances.' },
], ['readiness'], 'terminationGracePeriodSeconds 30');

// 8. Dropped requests during a rollout, then the fix.
const dropBad: Tick[] = [
  { c: 'run', r: 'ok', t: 'on', say: 'A rollout replaces this Pod. It is serving traffic.' },
  { c: 'stop', t: 'drop', say: 'SIGTERM arrives, and the app exits at once. But the endpoint removal is still spreading.' },
  { c: 'gone', t: 'drop', say: 'Requests still reach the dead Pod, and fail. Users see 502 errors.' },
  { c: 'gone', t: 'off', say: 'A moment later every node knows. Too late for those requests.' },
];
const dropFix: Tick[] = [
  { c: 'run', r: 'ok', t: 'on', say: 'The fix: a preStop hook that sleeps for a few seconds. Same rollout.' },
  { c: 'run', t: 'on', say: 'The Pod is Terminating, but preStop runs first. The app keeps serving.' },
  { c: 'run', t: 'off', say: 'Meanwhile the endpoint removal reaches every node. No new requests arrive.' },
  { c: 'stop', t: 'off', say: 'Only now does SIGTERM arrive. The app drains, and nothing is lost.' },
  { c: 'gone', t: 'off', say: 'A clean exit, and zero failed requests.' },
];
const dropped = play([...withNote(dropBad, 'no preStop hook'), GAP('Now the same rollout again, with the fix.'), ...withNote(dropFix, 'with a preStop sleep of 5 seconds')], ['readiness']);

export const probes: StepsLesson = {
  format: 'steps',
  stage: 'lifecycle',
  id: 'probes',
  title: 'Probes & the Pod lifecycle',
  sub: 'How Kubernetes knows a container has started, is ready and is alive, and how it stops one gently.',
  level: 'Intermediate',
  minutes: 12,
  docs: { label: 'Configure probes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' },

  steps: [
    {
      label: 'Three questions', kind: 'CONCEPT', title: 'Running is not the same as ready',
      body: [
        'In the Pods lesson you met probes briefly. Here is the full picture. A container that is **running** only means the process exists. It tells Kubernetes nothing about whether the app inside can answer a request, or whether it has frozen. Kubernetes asks that of the app itself, with three separate questions.',
        '**Has it started?** That is the **startup probe**. **Can it take requests?** That is the **readiness probe**. **Is it still alive?** That is the **liveness probe**. Each one is a small check that the kubelet repeats on a timer, and each one has its own consequence when it fails.',
        'The picture is a time line. Each column is a moment, and each row is one thing that changes. Watch the loop: the container is running long before it is ready, and traffic only starts when readiness passes.',
      ],
      tips: [{ kind: 'simple', text: 'Think of a restaurant. *Has the kitchen opened?* (startup) *Can it take my order now?* (readiness) *Is the cook still standing?* (liveness)' }],
      scene: { life: last(normal), frames: normal, frameMs: 3200 },
    },
    {
      label: 'Startup', kind: 'CONCEPT', title: 'Startup probe: let slow apps boot',
      body: [
        'Some apps take a long time to start: they load a big cache, run migrations, or warm up a runtime. During that time they cannot answer, and a probe would fail. The **startup probe** exists for this. While it is running, the other two probes are **switched off**, so nothing can judge or kill the app before it has finished booting.',
        'It has a generous budget: the failure threshold times the period, for example 30 tries every 10 seconds is five minutes. The first time it passes, it **stops for good**, and readiness and liveness begin. If it never passes within the budget, the kubelet kills the container and restarts it.',
        'In the loop, the dashed cells are probes that are waiting. They only wake up after the startup probe succeeds. If your app starts in a couple of seconds, you do not need one.',
      ],
      example: {
        who: 'a startup probe', at: AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod web-1 -o yaml', `containers:\n- name: web\n  ${mark('startupProbe:')}\n    httpGet: {path: /healthz, port: 8080}\n    periodSeconds: 10\n    failureThreshold: 30   ${dim('# 30 x 10s = 5 min to boot')}`],
          events: ['kubectl describe pod web-1', `Events:\n  Warning  Unhealthy  ${mark('Startup probe failed')}: connection refused\n  Warning  Unhealthy  Startup probe failed: connection refused\n  ${dim('# no restart: still within the budget')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Give the startup probe a *generous* budget, and keep liveness strict. You get both: patience at boot, and quick detection later.' }],
      scene: { life: last(slowStart), frames: slowStart, frameMs: 3400 },
    },
    {
      label: 'Readiness', kind: 'CONCEPT', title: 'Readiness probe: who gets traffic',
      body: [
        'The **readiness probe** answers one question: *should this Pod receive requests right now?* While it passes, the Pod is listed in the Service\'s endpoints. When it fails, the Pod is **removed from the endpoints**, and no new requests are sent to it. This is how a Service only talks to Pods that can answer.',
        'Readiness is forgiving by design. A Pod can fail it for a moment, because it is busy or because a dependency is down, and come back on its own. Notice what does **not** happen: the container is not restarted. It is only kept out of rotation until it is ready again.',
        'That makes readiness the right place to express "I am not ready for traffic". It is also what a rolling update waits for before it removes an old Pod. A wrong readiness probe means either a Pod that never receives traffic, or one that receives it too early.',
      ],
      example: {
        who: 'a readiness probe', at: AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get pods', `NAME    READY   STATUS    RESTARTS\nweb-1   1/1     Running   0\nweb-2   ${bad('0/1')}     Running   0   ${dim('# not ready: kept out of the Service')}`],
          yaml: ['kubectl get pod web-2 -o yaml', `${mark('readinessProbe:')}\n  httpGet: {path: /ready, port: 8080}\n  periodSeconds: 5\n  failureThreshold: 3`],
        },
      },
      tips: [{ kind: 'fun', text: 'The READY column on `kubectl get pods` *is* the readiness probe. `0/1` means one container, and it is not ready.' }],
      scene: { life: last(readiness), frames: readiness, frameMs: 3200 },
    },
    {
      label: 'Liveness', kind: 'CONCEPT', title: 'Liveness probe: restart what is stuck',
      body: [
        'The **liveness probe** asks whether the app is still alive, in the sense of *not stuck*. Some bugs leave a process running but frozen: a deadlock, an endless loop, a thread pool that never frees up. The process exists, but it will never answer again. Restarting is the only cure, and liveness is how Kubernetes decides to do it.',
        'After enough consecutive failures, the kubelet **kills the container and starts a new one**. In the loop, both probes fail, the third liveness failure triggers a restart, and the fresh container has to pass readiness again before it gets traffic. Restarts show in the RESTARTS column and in the Pod\'s events.',
        'Because the consequence is a restart, liveness must be **conservative**. Check only whether the app itself is alive, never whether the things it depends on are. If every Pod\'s liveness checks the database, a database outage restarts every Pod at once, and makes the outage worse.',
      ],
      example: {
        who: 'a liveness failure', at: AT, side: 'bottom', tab: 'events', tabs: {
          events: ['kubectl describe pod web-1', `Events:\n  Warning  Unhealthy  Liveness probe failed: HTTP probe failed with statuscode: 500\n  Normal   Killing    ${bad('Container web failed liveness probe, will be restarted')}\n  Normal   Started    Started container web`],
          get: ['kubectl get pod web-1', `NAME    READY   STATUS    RESTARTS\nweb-1   1/1     Running   ${bad('3')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'A liveness probe should answer *"is this process stuck?"* and nothing else. When in doubt, do not add one. A missing liveness probe is better than a wrong one.' }],
      scene: { life: last(liveness), frames: liveness, frameMs: 3400 },
    },
    {
      label: 'Boot loop', kind: 'PROBLEM', title: 'The slow app that keeps being killed',
      body: [
        'Here is the classic mistake. An app takes 60 seconds to load, and it has a liveness probe that starts checking after only 10. The app is healthy, only slow, but the probe fails three times in a row, so the kubelet **kills it**. It restarts, loads again, is killed again, and the loop never ends. The status turns to `CrashLoopBackOff` and the restarts pile up.',
        'The clue is in the logs and the events together. The logs show the app **starting normally** and then cut off, with no error. The events say `Liveness probe failed`, followed by `will be restarted`, again and again at fixed intervals. Nothing is wrong with the app. The probe is too impatient.',
        'The fix is the startup probe from earlier. Look at the right half: liveness waits, the app finishes loading, and nobody interrupts it. The alternative is a long `initialDelaySeconds`, but a startup probe adapts to the real boot time, so it is the better tool.',
      ],
      example: {
        who: 'a boot loop', at: AT, side: 'bottom', tab: 'events', tabs: {
          get: ['kubectl get pod web-1', `NAME    READY   STATUS             RESTARTS\nweb-1   0/1     ${bad('CrashLoopBackOff')}   9`],
          logs: ['kubectl logs web-1 --previous', `starting...\nloading 2.4 GB of reference data...\n${dim('# cut off: no error, no crash message')}`],
          events: ['kubectl describe pod web-1', `Events:\n  Warning  Unhealthy  ${bad('Liveness probe failed: connection refused')}   ${dim('# at 10s, 20s, 30s')}\n  Normal   Killing    Container web failed liveness probe, will be restarted`],
        },
      },
      tips: [{ kind: 'fun', text: 'Look at the time between restarts. If they are *exactly* the same every time, a probe is killing the app, not the app crashing.' }],
      scene: { life: last(problem), frames: problem, frameMs: 2700 },
    },
    {
      label: 'Thresholds', kind: 'CONCEPT', title: 'Tuning: how many misses make a verdict',
      body: [
        'Every probe has the same few settings. `periodSeconds` is how often it runs. `timeoutSeconds` is how long to wait for an answer. `failureThreshold` is how many **failures in a row** count as a failure, and `successThreshold` is how many successes to count as recovered. One miss is rarely a verdict, and the loop shows exactly that.',
        'There are also four ways to ask the question. `httpGet` calls a URL and accepts any 2xx or 3xx. `tcpSocket` only checks that a port accepts connections. `exec` runs a command in the container and looks at its exit code. `grpc` uses the standard gRPC health protocol. Pick the cheapest one that really tells you what you need.',
        'The trade-off is speed against noise. A short period with a threshold of 1 notices problems quickly, but a single slow answer can remove a healthy Pod. A long period with a high threshold is calm, but slow to react. The defaults are a safe place to start.',
      ],
      example: {
        who: 'probe settings', at: AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod web-1 -o yaml', `readinessProbe:\n  httpGet: {path: /ready, port: 8080}\n  ${mark('periodSeconds: 10')}      ${dim('# how often')}\n  ${mark('timeoutSeconds: 1')}      ${dim('# how long to wait')}\n  ${mark('failureThreshold: 3')}    ${dim('# misses in a row = failed')}\n  ${mark('successThreshold: 1')}    ${dim('# passes in a row = ok')}`],
          kinds: ['the four probe types', `httpGet    GET a URL, 2xx/3xx is a pass\ntcpSocket  the port accepts a connection\nexec       a command exits with 0\ngrpc       the gRPC health service says SERVING`],
        },
      },
      tips: [{ kind: 'tip', text: 'Defaults: period 10s, timeout 1s, failure threshold 3. The timeout of one second is the one that most often surprises people under load.' }],
      scene: { life: last(thresholds), frames: thresholds, frameMs: 3200 },
    },
    {
      label: 'Shutdown', kind: 'CONCEPT', title: 'How a Pod stops, gently',
      body: [
        'Stopping a Pod is also a sequence, and it is just as important as starting one. When a Pod is deleted, it first becomes **Terminating**. Two things then happen at about the same time: the Pod is **removed from the Service endpoints**, and the container receives **SIGTERM**, a polite request to finish up and exit.',
        'The app is then given a grace period to comply, 30 seconds by default (`terminationGracePeriodSeconds`). A good app stops accepting new connections, finishes its in-flight requests, closes its resources, and exits. If it is still running when the time is up, Kubernetes sends **SIGKILL**, which ends the process immediately and cannot be caught.',
        'There is also an optional **preStop hook**, a command or a pause that runs **before** SIGTERM is sent. It matters for the next step. Notice that the app does nothing special in the picture, and it is stopped cleanly only because the app handles SIGTERM.',
      ],
      example: {
        who: 'the stop sequence', at: AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod web-1 -o yaml', `spec:\n  ${mark('terminationGracePeriodSeconds: 30')}\n  containers:\n  - name: web\n    lifecycle:\n      ${mark('preStop:')}\n        exec: {command: ["sleep", "5"]}`],
          order: ['the order of events', `1. Pod marked Terminating (deletionTimestamp set)\n2. removed from endpoints   ${dim('# in parallel')}\n3. preStop hook runs\n4. SIGTERM to the container\n5. wait up to the grace period\n6. SIGKILL if still running`],
        },
      },
      tips: [{ kind: 'fun', text: 'A shell script as PID 1 often *ignores* SIGTERM. The app then runs until SIGKILL after 30 seconds, and every stop is slow. Use `exec` in the script, or a proper init.' }],
      scene: { life: last(graceful), frames: graceful, frameMs: 3200 },
    },
    {
      label: 'Dropped requests', kind: 'PROBLEM', title: 'Errors during every rollout',
      body: [
        'Many teams see a few failed requests, usually 502 or 503, at every deployment, even though the rollout is "rolling". The cause is a race. Removing a Pod from the endpoints takes a moment to reach every node and every proxy. Meanwhile SIGTERM has already arrived, and an app that exits immediately leaves some requests going to a Pod that is gone.',
        'You can see it in the left half of the time line: the container stops while traffic is still routed to it, and those requests fail. Nothing in the Pod looks wrong. The failures last a few seconds, and show up only when Pods are replaced.',
        'The fix is a short **preStop sleep**. The container keeps serving for a few seconds after the Pod is marked Terminating, long enough for the removal to spread. Only then does SIGTERM arrive and the app drains. The right half shows the same rollout with no failed requests. Make sure the grace period is longer than the sleep plus the drain time.',
      ],
      example: {
        who: 'errors during a rollout', at: AT, side: 'bottom', tab: 'errors', tabs: {
          errors: ['kubectl logs deploy/ingress-controller --since=2m | grep 502', `${bad('502')} upstream connect error to 10.1.0.4:8080\n${bad('502')} upstream connect error to 10.1.0.4:8080\n${dim('# the same Pod IP, seconds after the rollout started')}`],
          fix: ['kubectl get deploy web -o yaml', `lifecycle:\n  ${mark('preStop:')}\n    exec: {command: ["sleep", "5"]}\nterminationGracePeriodSeconds: 30`],
        },
      },
      tips: [{ kind: 'tip', text: 'Test it: run a steady stream of requests, do `kubectl rollout restart`, and count failures. Zero is the goal. The test is cheap, and it finds this bug every time.' }],
      scene: { life: last(dropped), frames: dropped, frameMs: 2900 },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Three probes, one stop sequence',
      body: [
        'The **startup probe** protects a slow boot, and passes once. The **readiness probe** decides who gets traffic, and never restarts anything. The **liveness probe** restarts a stuck container, so it must stay conservative and never check dependencies. All three share the same settings: period, timeout and thresholds.',
        'Stopping is a sequence too: the Pod leaves the endpoints, the **preStop hook** runs, **SIGTERM** arrives, the app gets its grace period, and then **SIGKILL**. A short preStop sleep closes the race that causes errors during rollouts.',
      ],
      tips: [{ kind: 'simple', text: 'Startup: *booted?* Readiness: *ready for traffic?* Liveness: *stuck?* And on the way out: *stop taking traffic, then finish up.*' }],
      scene: { life: last(normal), frames: normal, frameMs: 3200 },
    },
  ],

  practice: [
    {
      title: 'Killed while it boots', review: 4,
      prompt: 'A Pod restarts every 30 seconds in a `CrashLoopBackOff`. The logs show a normal start that is cut off, with no error. Read the events: what is the best fix?',
      scene: withTerm({ container: ['start', 'run', 'run', 'restart', 'start', 'run'], startup: [], readiness: [], liveness: ['', 'fail', 'fail', 'fail', '', 'fail'], traffic: ['off', 'off', 'off', 'off', 'off', 'off'], rows: ['liveness'] },
        AT, 'kubectl describe pod web-1', {
          events: ['kubectl describe pod web-1', `Events:\n  Warning  Unhealthy  ${bad('Liveness probe failed: connection refused')}\n  Normal   Killing    Container web failed liveness probe, will be restarted`],
          logs: ['kubectl logs web-1 --previous', `starting...\nloading 2.4 GB of reference data...\n${dim('# the app needs about 60 seconds to be ready')}`],
          yaml: ['kubectl get pod web-1 -o yaml', `livenessProbe:\n  httpGet: {path: /healthz, port: 8080}\n  initialDelaySeconds: 10\n  periodSeconds: 10\n  failureThreshold: 3`],
        }),
      options: [
        { t: 'Add a startup probe, so liveness waits until the app has booted', ok: true, why: 'Right. The app is healthy but slow. Liveness starts after 10 seconds, fails three times, and kills it, over and over. A startup probe holds liveness back until the boot has finished.' },
        { t: 'Raise the memory limit', why: 'There is no OOMKilled and no exit code 137 here. The events say the liveness probe killed the container.' },
        { t: 'Remove the readiness probe', why: 'The container is being restarted by the liveness probe. Readiness never restarts anything.' },
        { t: 'Add more replicas', why: 'More Pods would all be killed in the same way. The cause is the probe timing, not capacity.' },
      ],
    },
    {
      title: 'Errors at every deploy', review: 7,
      prompt: 'Every rollout produces a few seconds of 502 errors, and then everything is fine. The Pods are healthy before and after. What should you change?',
      scene: withTerm({ container: ['run', 'stop', 'gone', 'gone'], startup: [], readiness: ['ok', '', '', ''], liveness: [], traffic: ['on', 'drop', 'drop', 'off'], rows: ['readiness'] },
        AT, 'kubectl rollout restart', {
          errors: ['kubectl logs deploy/ingress-controller --since=2m | grep 502', `${bad('502')} upstream connect error to 10.1.0.4:8080\n${bad('502')} upstream connect error to 10.1.0.4:8080\n${dim('# only during the rollout')}`],
          spec: ['kubectl get deploy web -o yaml', `terminationGracePeriodSeconds: 30\ncontainers:\n- name: web\n  ${dim('# no lifecycle hook')}\n  ${dim('# the app exits immediately on SIGTERM')}`],
        }),
      options: [
        { t: 'Add a short preStop sleep, so the Pod keeps serving until it is removed from the endpoints', ok: true, why: 'Right. The endpoint removal takes a moment to spread, and the app exits at SIGTERM. Requests still arrive in that gap. A preStop sleep closes it.' },
        { t: 'Make the liveness probe stricter', why: 'Liveness decides restarts of a running Pod. These errors are about how a Pod is stopped.' },
        { t: 'Remove the readiness probe', why: 'That would send traffic to Pods before they are ready, and make things worse.' },
        { t: 'Set the termination grace period to 0', why: 'Zero means an immediate kill. It would cut every in-flight request short.' },
      ],
    },
    {
      title: 'The outage that spread', review: 3,
      prompt: 'The database was down for two minutes. Afterwards, **all five** web Pods had restarted at the same moment, and the outage lasted twice as long. What is the likely cause?',
      scene: withTerm({ container: ['run', 'run', 'run', 'restart', 'start', 'run'], startup: [], readiness: ['ok', 'fail', 'fail', 'fail', '', 'ok'], liveness: ['ok', 'fail', 'fail', 'fail', '', 'ok'], traffic: ['on', 'off', 'off', 'off', 'off', 'on'], rows: ['readiness', 'liveness'] },
        AT, 'kubectl describe pod web-1', {
          events: ['kubectl get events --sort-by=.lastTimestamp', `10:14:02  web-1  ${bad('Liveness probe failed')}: statuscode 503\n10:14:02  web-2  ${bad('Liveness probe failed')}: statuscode 503\n10:14:03  web-3  ${bad('Liveness probe failed')}: statuscode 503\n10:14:30  web-1..5  Killing: will be restarted`],
          yaml: ['kubectl get deploy web -o yaml', `livenessProbe:\n  httpGet:\n    path: ${mark('/health?deep=db')}   ${dim('# checks the database too')}\n    port: 8080`],
        }),
      options: [
        { t: 'The liveness probe checks the database, so an outage restarted every Pod', ok: true, why: 'Right. A liveness failure restarts the container, and restarting cannot fix a database. Dependencies belong in readiness, which only removes the Pod from traffic.' },
        { t: 'The Pods ran out of memory', why: 'An OOM kill shows OOMKilled and exit code 137. The events here name the liveness probe.' },
        { t: 'The startup probe was too short', why: 'The Pods had been running for a long time. The startup probe only matters while booting.' },
        { t: 'The Service selector changed', why: 'A selector change affects traffic, not container restarts. The events show the kubelet killing the containers.' },
      ],
    },
  ],
};
