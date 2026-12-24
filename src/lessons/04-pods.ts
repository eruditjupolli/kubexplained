/* Lesson 04 — Pods.
   Source of truth: https://kubernetes.io/docs/concepts/workloads/pods/
   Text uses the inline markup from lib/markup.ts: **bold** *italic* `code` {good|..} {bad|..} {mark|..} {dim|..} */
import type { Bubble, StepsLesson } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const crashing = (): Bubble => ({
  at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'status', tabs: {
    status: ['kubectl get pod web-3', `NAME    READY  STATUS\nweb-3   0/1    ${bad('CrashLoopBackOff')}\nRESTARTS: 5`],
    logs: ['kubectl logs web-3 --previous', `${bad('Error: cannot read /etc/app/config.json')}\nexit code 1`],
    events: ['kubectl describe pod web-3', `${bad('BackOff')}  Back-off restarting failed container web`],
  },
});

export const pods: StepsLesson = {
  format: 'steps',
  id: 'pods',
  title: 'Pods',
  sub: 'The smallest thing Kubernetes runs, how it lives, and how it fails.',
  level: 'Beginner',
  minutes: 7,
  docs: { label: 'Pods', url: 'https://kubernetes.io/docs/concepts/workloads/pods/' },

  steps: [
    {
      label: 'What a Pod is', kind: 'CONCEPT', title: 'A Pod wraps one or more containers',
      text: 'Kubernetes never runs a bare container. It runs a **Pod**: a small wrapper around one or more containers that always run together on the same node. Most Pods hold just one container.',
      key: 'Pod = the smallest deployable unit.',
      facts: [
        '**Containers in a Pod share a network.** They have one IP address and reach each other on `localhost`.',
        '**They can share storage** through volumes mounted into each container.',
        '**A second container is a helper,** called a sidecar: a log shipper or proxy that lives and dies with the app.',
      ],
      scene: { focus: ['p2'], pods: [3, 0] },
    },
    {
      label: 'Pending', kind: 'CONCEPT', title: 'Phase 1: Pending',
      text: 'A new Pod starts as **Pending**. The cluster has accepted it, but it is not running yet. It may be waiting for a node, or for the image to download.',
      key: 'Pending = accepted, not started.',
      facts: [
        '**No node yet:** the scheduler has not found room for it. Look at the events for `FailedScheduling`.',
        '**Node chosen:** the kubelet is pulling the image. The state reads `ContainerCreating`.',
        '**Pending forever** usually means not enough resources, or an image that cannot be pulled.',
      ],
      scene: {
        focus: ['np'], newpod: 'pending', pods: [3, 1],
        bubbles: [{
          at: 'np-pending', who: 'Pod web-3', side: 'right', tab: 'status', tabs: {
            status: ['kubectl get pod web-3', `NAME    READY  STATUS\nweb-3   0/1    ${bad('Pending')}`],
            events: ['kubectl describe pod web-3', `${bad('FailedScheduling')}  0/3 nodes are available:\n  Insufficient memory`],
          },
        }],
      },
    },
    {
      label: 'Running', kind: 'CONCEPT', title: 'Phase 2: Running',
      text: 'Once the kubelet has started the containers, the Pod is **Running**. At least one container is up, so it can serve traffic.',
      key: 'Running = at least one container is up.',
      facts: [
        '**READY 1/1** means every container passed its readiness check. Running alone does not mean healthy.',
        '**The Pod gets its own IP** when it starts. That IP is only valid for this Pod.',
        '**A Pod never moves to another node.** If its node dies, the Pod is gone.',
      ],
      scene: {
        focus: ['np'], newpod: 'running', pods: [4, 0],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'status', tabs: {
            status: ['kubectl get pod web-3 -o wide', `NAME   READY  STATUS   IP\nweb-3  1/1    ${good('Running')}  10.244.2.7`],
            manifest: ['kubectl get pod web-3 -o yaml', `status:\n  ${mark('phase: Running')}\n  podIP: 10.244.2.7`],
          },
        }],
      },
    },
    {
      label: 'Container states', kind: 'CONCEPT', title: 'Each container has its own state',
      text: 'The Pod has a phase, but every container inside it also has a state: **Waiting**, **Running** or **Terminated**. The reason attached to each state is the clue you read when something is wrong.',
      key: 'Phase is the summary. The container state is the detail.',
      facts: [
        '**Waiting** means something is still needed first, such as an image pull. The reason says what.',
        '**Running** means the process started and has not exited.',
        '**Terminated** means the process exited. The exit code shows success (`0`) or failure.',
      ],
      scene: {
        focus: ['np'], newpod: 'running', pods: [4, 0],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'status', tabs: {
            status: ['kubectl describe pod web-3', `Containers:\n  web:\n    State:  ${good('Running')}\n    Ready:  True`],
          },
        }],
      },
    },
    {
      label: 'Restarts', kind: 'PROBLEM', title: 'A container keeps crashing',
      text: 'If a container exits with an error, the kubelet restarts it, waiting longer each time: 10s, 20s, 40s, up to 5 minutes. While it waits, the Pod shows **CrashLoopBackOff**.',
      key: 'CrashLoopBackOff = it starts, crashes, and Kubernetes keeps retrying.',
      facts: [
        '**It is a status, not the cause.** The cause is in the logs of the crashed run: `kubectl logs --previous`.',
        '**The restart policy decides.** The default `Always` restarts any exit. `OnFailure` and `Never` are used for batch work.',
        '**Common causes:** a missing config file or environment variable, a wrong command, or running out of memory.',
      ],
      scene: { focus: ['np'], newpod: 'placed', pods: [3, 1], bubbles: [crashing()] },
    },
    {
      label: 'Probes', kind: 'CONCEPT', title: 'Probes let Kubernetes check health',
      text: 'A running process is not always a working app. **Probes** are small checks the kubelet runs: *liveness* (restart me if this fails), *readiness* (only send traffic when this passes) and *startup* (give me time to boot).',
      key: 'Liveness restarts. Readiness gates traffic.',
      facts: [
        '**A failing liveness probe** makes the kubelet restart the container.',
        '**A failing readiness probe** keeps the Pod running but removes it from Service traffic.',
        '**A startup probe** pauses the other two while a slow app boots, so it is not killed too early.',
      ],
      scene: {
        focus: ['np'], newpod: 'running', pods: [4, 0],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'manifest', tabs: {
            manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  containers:\n  - name: web\n    ${mark('readinessProbe:')}\n      httpGet:\n        path: /healthz\n        port: 8080`],
            events: ['kubectl describe pod web-3', `${bad('Unhealthy')}  Readiness probe failed:\n  HTTP probe failed with 503`],
          },
        }],
      },
    },
    {
      label: 'Disposable', kind: 'CONCEPT', title: 'Pods are disposable',
      text: 'Pods are not repaired or moved. If one is deleted or its node fails, it is gone for good. Something else must create a **new** Pod with a new name and a new IP.',
      key: 'Treat Pods as cattle, not pets.',
      facts: [
        '**You rarely create Pods directly.** A bare Pod has nobody to replace it when it dies.',
        '**A Deployment owns the Pods.** It keeps the count right, which the next lessons cover.',
        '**Never rely on a Pod IP.** It changes with every replacement, which is why Services exist.',
      ],
      scene: { focus: ['p1', 'p2', 'p3'], pods: [3, 0] },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Phase for the summary, state for the detail',
      text: 'A Pod is Pending until it is placed and its image pulled, then Running. Containers inside can wait, run or terminate, and the kubelet restarts failures. Probes decide health and traffic.',
      key: 'Pending → Running → (Succeeded | Failed). Read events and logs for why.',
      facts: [
        '**Events first:** `kubectl describe pod` shows what the cluster did.',
        '**Logs next:** `kubectl logs` shows what your app said.',
      ],
      scene: { newpod: 'running', pods: [4, 0] },
    },
  ],

  practice: [
    {
      title: 'Restarting over and over', review: 4,
      prompt: 'A Pod shows `CrashLoopBackOff` with 5 restarts. The logs of the previous run say a config file is missing. What is the right conclusion?',
      scene: { newpod: 'placed', pods: [3, 1], bubbles: [crashing()] },
      options: [
        { t: 'The scheduler picked a bad node', why: 'The Pod was placed and the container started. It crashes after starting.' },
        { t: 'The app exits on startup, so the kubelet keeps restarting it', ok: true, why: 'Right. The container starts, fails because of the missing file, exits, and the kubelet retries with growing delays.' },
        { t: 'etcd lost the Pod', why: 'The Pod is listed with a restart count, so it is stored.' },
        { t: 'The image cannot be pulled', why: 'A pull failure shows `ErrImagePull`. Here the container did start.' },
      ],
    },
    {
      title: 'Running but not receiving traffic', review: 5,
      prompt: 'The Pod is **Running** but is not getting requests. Events show `Readiness probe failed`. What is happening?',
      scene: {
        newpod: 'running', pods: [4, 0],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'events', tabs: {
            events: ['kubectl describe pod web-3', `${bad('Unhealthy')}  Readiness probe failed:\n  HTTP probe failed with 503`],
            status: ['kubectl get pod web-3', `NAME   READY  STATUS\nweb-3  0/1    ${good('Running')}`],
          },
        }],
      },
      options: [
        { t: 'It was restarted by the kubelet', why: 'A failed readiness probe never restarts anything. That is the liveness probe.' },
        { t: 'It is kept out of Service traffic until the probe passes', ok: true, why: 'Right. Readiness gates traffic. The Pod keeps running, but READY is `0/1`.' },
        { t: 'It was deleted', why: 'It is still listed as Running.' },
        { t: 'It is Pending', why: 'Pending is before the containers start. This one already started.' },
      ],
    },
    {
      title: 'A Pod that died', review: 6,
      prompt: 'You delete `web-3` and the node it ran on. What happens to that exact Pod?',
      scene: { pods: [3, 0] },
      options: [
        { t: 'It moves to another node and keeps its IP', why: 'Pods never move. They are replaced, not relocated.' },
        { t: 'It is gone. A controller can create a new one with a new name and IP', ok: true, why: 'Right. Pods are disposable, and replacement is the job of a controller such as a Deployment.' },
        { t: 'The kubelet recreates it on the same node', why: 'The node is gone, and a kubelet does not recreate deleted Pods.' },
        { t: 'It stays Running without a node', why: 'A Pod cannot run without a node.' },
      ],
    },
  ],
};
