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
      body: [
        'Kubernetes never runs a bare container. It runs a **Pod**, which is a small wrapper around one or more containers that always run together on the same node. The Pod is the smallest thing you can deploy. Whenever you ask for an application to run, Pods are what actually get created.',
        'Most Pods contain a single container. When a Pod has several, they are very closely tied: they share one network address and can reach each other on `localhost`, and they can share storage volumes. A second container is usually a helper for the first one, called a **sidecar**, such as a log shipper or a proxy.',
        'Because everything in a Pod lives and dies together, you put things in the same Pod only when they must be on the same machine and work as one unit. Everything else belongs in separate Pods.',
      ],
      tips: [
        { kind: 'fun', text: 'The name is a joke. Docker\'s logo is a whale, and a group of whales is called a **pod**. A Kubernetes Pod is a group of containers.' },
        { kind: 'simple', text: 'A Pod is a small apartment that one or more containers share: same address, same shared closet.' },
      ],
      scene: { focus: ['p2'], pods: [3, 0] },
    },
    {
      label: 'Pending', kind: 'CONCEPT', title: 'Phase 1: Pending',
      body: [
        'A new Pod always starts as **Pending**. That word means the cluster has accepted the Pod, but its containers are not running yet. Two things can still be missing: a node for it, or its container image on that node.',
        'If no node has been chosen, the scheduler has not found room for the Pod, and the events show `FailedScheduling` with a reason such as not enough memory. If a node was chosen, the kubelet is downloading the image, and the container state reads `ContainerCreating`.',
        'A Pod that stays Pending for a long time almost always has one of two causes: no node has enough free resources, or the image cannot be downloaded. The events of the Pod tell you which.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-pending', side: 'right', tab: 'status', tabs: {
          status: ['kubectl get pod web-3', `NAME    READY  STATUS\nweb-3   0/1    ${bad('Pending')}`],
          events: ['kubectl describe pod web-3', `${bad('FailedScheduling')}  0/3 nodes are available:\n  Insufficient memory`],
        },
      },
      tips: [
        { kind: 'tip', text: 'Pending is not an error. A fresh Pod is Pending for a few seconds every time. Only worry when it stays that way.' },
      ],
      scene: { focus: ['np'], newpod: 'pending', pods: [3, 1] },
    },
    {
      label: 'Running', kind: 'CONCEPT', title: 'Phase 2: Running',
      body: [
        'Once the kubelet has started the containers, the Pod becomes **Running**. At least one container is up. The Pod has now been given its own IP address, and other Pods can reach it on that address.',
        'Running does not necessarily mean healthy. Look at the `READY` column: `1/1` means every container has passed its readiness check, while `0/1` means the process is up but not ready for traffic. You will see how readiness works two steps from now.',
        'A Pod never moves to another node. It stays on the node it was started on until it ends, and if that node dies, the Pod is lost with it.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-placed', side: 'right', tab: 'status', tabs: {
          status: ['kubectl get pod web-3 -o wide', `NAME   READY  STATUS   IP\nweb-3  1/1    ${good('Running')}  10.244.2.7`],
          manifest: ['kubectl get pod web-3 -o yaml', `status:\n  ${mark('phase: Running')}\n  podIP: 10.244.2.7`],
        },
      },
      tips: [
        { kind: 'tip', text: '`kubectl get pod -o wide` also shows the node and IP of a Pod in one line.' },
      ],
      scene: { focus: ['np'], newpod: 'running', pods: [4, 0] },
    },
    {
      label: 'Container states', kind: 'CONCEPT', title: 'Each container has its own state',
      body: [
        'The phase describes the Pod as a whole, but every container inside it also has its own **state**. There are three: **Waiting**, **Running** and **Terminated**. The phase is the summary, and the container state is the detail you read when you need to know what is going on.',
        '**Waiting** means the container is not running because something is still needed first, such as an image pull. A reason is attached, for example `ContainerCreating` or `ImagePullBackOff`. **Running** means the process started and has not exited. **Terminated** means the process exited, and the exit code says how: `0` is success, and anything else is a failure.',
        'When a Pod misbehaves, `kubectl describe pod` shows the state of each container together with its reason. That single field often tells you the whole story.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-placed', side: 'right', tab: 'status', tabs: {
          status: ['kubectl describe pod web-3', `Containers:\n  web:\n    State:  ${good('Running')}\n    Ready:  True`],
        },
      },
      tips: [
        { kind: 'simple', text: 'Phase answers *how is the Pod doing overall?* The container state answers *what exactly is each container doing right now?*' },
      ],
      scene: { focus: ['np'], newpod: 'running', pods: [4, 0] },
    },
    {
      label: 'Restarts', kind: 'PROBLEM', title: 'A container keeps crashing',
      body: [
        'Sometimes the container starts and then exits with an error. By default the kubelet restarts it, and each time it waits longer before trying again: 10 seconds, then 20, then 40, up to 5 minutes. While it is waiting, the Pod shows the status **CrashLoopBackOff**.',
        'That word is a symptom, not the cause. It only says that the container keeps starting and crashing. The cause is in the output of the run that crashed, which you read with `kubectl logs --previous`. Typical causes are a missing config file or environment variable, a wrong start command, or running out of memory.',
        'How restarts behave is controlled by the **restart policy**. The default, `Always`, restarts any container that exits. `OnFailure` and `Never` are used for batch work, where a clean exit should be the end.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-placed', side: 'right', tab: 'status', tabs: {
          status: ['kubectl get pod web-3', `NAME    READY  STATUS\nweb-3   0/1    ${bad('CrashLoopBackOff')}\nRESTARTS: 5`],
          logs: ['kubectl logs web-3 --previous', `${bad('Error: cannot read /etc/app/config.json')}\nexit code 1`],
          events: ['kubectl describe pod web-3', `${bad('BackOff')}  Back-off restarting failed container web`],
        },
      },
      tips: [
        { kind: 'fun', text: 'The back-off doubles each time and is capped at **5 minutes**. A container that has been healthy for 10 minutes gets its counter reset.' },
      ],
      scene: { focus: ['np'], newpod: 'placed', pods: [3, 1] },
    },
    {
      label: 'Probes', kind: 'CONCEPT', title: 'Probes let Kubernetes check health',
      body: [
        'A process that is running is not always a process that works. An app can be stuck, or still loading, while its process is alive. **Probes** are small checks that the kubelet runs against a container to find out. There are three kinds, and each one triggers a different action.',
        'A **liveness** probe asks *are you still alive?* If it keeps failing, the kubelet restarts the container. A **readiness** probe asks *are you ready for traffic?* If it fails, the Pod keeps running but is taken out of the Service, so no requests reach it until it recovers. A **startup** probe gives a slow app time to boot, and holds the other two back until it passes.',
        'The difference between liveness and readiness matters. Restarting a Pod that is only temporarily busy usually makes things worse, so use readiness for *not now* and liveness for *this is broken*.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-placed', side: 'right', tab: 'manifest', tabs: {
          manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  containers:\n  - name: web\n    ${mark('readinessProbe:')}\n      httpGet:\n        path: /healthz\n        port: 8080`],
          events: ['kubectl describe pod web-3', `${bad('Unhealthy')}  Readiness probe failed:\n  HTTP probe failed with 503`],
        },
      },
      tips: [
        { kind: 'tip', text: 'If an app takes a while to boot, add a **startup** probe. Otherwise the liveness probe can kill it before it ever finishes starting.' },
      ],
      scene: { focus: ['np'], newpod: 'running', pods: [4, 0] },
    },
    {
      label: 'Disposable', kind: 'CONCEPT', title: 'Pods are disposable',
      body: [
        'Pods are not repaired and not moved. If a Pod is deleted, or the node under it fails, that Pod is gone for good. Something else has to create a **new** Pod, with a new name and a new IP address. This is a deliberate design, and it is the most important thing to remember about Pods.',
        'It is also why you rarely create a Pod directly. A Pod created on its own has nobody to replace it when it dies. Instead you describe the Pods you want in a Deployment, and the controllers you met earlier keep the right number running. The next lessons cover that.',
        'And because the IP address changes with every replacement, you should never connect to a Pod by its IP. Services exist to give a group of Pods one stable address that survives replacements.',
      ],
      tips: [
        { kind: 'fun', text: 'The saying is *cattle, not pets*. A pet has a name and you nurse it back to health. Cattle are numbered, and you replace them. Pods are cattle.' },
        { kind: 'tip', text: 'Never put important data only inside a Pod. When the Pod goes away, so does its filesystem.' },
      ],
      scene: { focus: ['p1', 'p2', 'p3'], pods: [3, 0] },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Phase for the summary, state for the detail',
      body: [
        'A Pod is Pending until it has a node and its image, then Running. Inside it, each container is Waiting, Running or Terminated, and the kubelet restarts the ones that fail. Probes decide whether a container is restarted and whether the Pod receives traffic.',
        'When something is wrong, read in this order: the events from `kubectl describe pod` tell you what the cluster did, and the logs from `kubectl logs` tell you what the app said. Then remember that Pods are disposable, so the fix is usually in the thing that creates them.',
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
