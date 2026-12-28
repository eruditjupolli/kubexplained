/* Lesson 09 — Scheduling & resources (steps format, sched stage).
   Sources: https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/
            https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
            https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { Frame, SchedMeter, SchedNode, SchedPod, SchedView, Scene, StepsLesson } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;

const P = (name: string, cpu: number, mem: number, extra: Partial<SchedPod> = {}): SchedPod => ({ name, cpu, mem, ...extra });
const node = (name: string, pods: SchedPod[], extra: Partial<SchedNode> = {}): SchedNode => ({ name, cpu: 2000, mem: 4096, pods, ...extra });
const ok = (text: string) => ({ ok: true, text });
const no = (text: string) => ({ ok: false, text });
const meter = (label: string, use: number, limit: number, unit: string, over = false): SchedMeter => ({ label, use, limit, unit, over });
const frame = (caption: string, sched: SchedView): Frame => ({ caption, sched });

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (s: Scene, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>, side: 'left' | 'right' | 'top' | 'bottom' = 'bottom'): Scene =>
  ({ ...s, bubbles: [{ at, who, side, tabs: tabs as Record<string, [string, string]> }] });

const AT = [480, 230] as const;
/** Scenes with a single, centred node: the terminal opens to the right of it, not on top of it. */
const SIDE_AT = [576, 400] as const;

// A small cluster used through the lesson: three nodes with 2 CPUs (2000m) and 4 GiB (4096Mi) each.
const busy1 = () => [P('api', 700, 1024), P('db', 500, 1024)];
const busy2 = () => [P('db', 500, 3000), P('cache', 300, 900)];
const busy3 = () => [P('web', 600, 1024)];
const cluster = (n1: Partial<SchedNode> = {}, n2: Partial<SchedNode> = {}, n3: Partial<SchedNode> = {}): SchedNode[] =>
  [node('node-1', busy1(), n1), node('node-2', busy2(), n2), node('node-3', busy3(), n3)];
const REQ = 'requests  cpu 500m · mem 256Mi';

export const scheduling: StepsLesson = {
  format: 'steps',
  stage: 'sched',
  id: 'scheduling',
  title: 'Scheduling & resources',
  sub: 'How Kubernetes decides which node runs a Pod, and what happens when it asks for too much.',
  level: 'Beginner',
  minutes: 10,
  docs: { label: 'kube-scheduler', url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/' },

  steps: [
    {
      label: 'Scheduler', kind: 'CONCEPT', title: 'The scheduler picks a node',
      body: [
        'When you create a Pod, it first has no node to run on and shows as **Pending**. The **scheduler**, one of the control plane parts from the first lesson, watches for such Pods and chooses a node for each one. It does not start anything itself. It only writes the chosen node into the Pod, and the kubelet on that node does the rest.',
        'It chooses in two rounds. First it **filters**: every node that cannot run the Pod is removed. Maybe it has no room, or it is missing a required label. Then it **scores** the nodes that are left and picks the best one. Watch the loop: node-2 is crossed out because it has no memory left, and the better of the other two wins.',
        'The scheduler decides **once**, at the start. If a node later fills up, a running Pod is not moved to another node.',
      ],
      tips: [{ kind: 'simple', text: 'Think of seats on a train. The scheduler first removes the full carriages, then picks the best of the rest.' }],
      scene: {
        sched: { nodes: cluster(), pod: { name: 'web-1', req: REQ, state: 'pending' } },
        frames: [
          frame('A new Pod is Pending. The scheduler looks at every node.', { nodes: cluster(), pod: { name: 'web-1', req: REQ, state: 'pending' } }),
          frame('Round 1, filter: node-2 has no memory left, so it is out.', { nodes: cluster({ verdict: ok('fits') }, { verdict: no('not enough memory') }, { verdict: ok('fits') }), pod: { name: 'web-1', req: REQ, state: 'pending' } }),
          frame('Round 2, score: node-3 is emptier, so it scores higher.', { nodes: cluster({ verdict: ok('fits · score 61') }, { verdict: no('not enough memory') }, { verdict: ok('fits · score 88') }), pod: { name: 'web-1', req: REQ, state: 'pending' } }),
          frame('The Pod is assigned to node-3, and its kubelet starts it.', { nodes: cluster({}, {}, { pods: [...busy3(), P('web-1', 500, 256, { new: true })], verdict: ok('picked') }), pod: { name: 'web-1', req: REQ, state: 'placed' }, to: 2 }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Requests', kind: 'CONCEPT', title: 'Requests: what a Pod reserves',
      body: [
        'How does the scheduler know if a node has room? Each container can declare **requests**: the amount of CPU and memory it needs. CPU is counted in **millicores**, where 1000m is one full core, and memory in **MiB**. A request is a **reservation**: the scheduler sets that amount aside on the node.',
        'The bars on each node show this. Every Pod is a block, as wide as its request. A node is full when its reservations reach its capacity, **even if the Pods are using much less right now**. The scheduler adds up requests, not real usage, because it must be sure every Pod can get what it was promised.',
        'A Pod with **no requests** reserves nothing, so the scheduler may pack many of them onto one node. That works until they all get busy at once. Setting requests is how you keep your Pod safe from noisy neighbours.',
      ],
      example: {
        who: 'requests in the Pod spec', at: AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod web-1 -o yaml', `spec:\n  containers:\n  - name: web\n    ${mark('resources:')}\n      ${mark('requests:')}\n        cpu: 500m\n        memory: 256Mi`],
          node: ['kubectl describe node node-3', `Allocated resources:\n  Resource  Requests\n  cpu       ${mark('1100m (55%)')}\n  memory    ${mark('1280Mi (31%)')}`],
        },
      },
      tips: [{ kind: 'fun', text: 'The "m" in 500m means *milli*. 500m is half a CPU core, and 1000m is one whole core.' }],
      scene: {
        sched: { nodes: cluster(), pod: { name: 'web-1', req: REQ, state: 'pending' } },
        frames: [
          frame('web-1 asks for 500m of CPU and 256Mi of memory.', { nodes: cluster(), pod: { name: 'web-1', req: REQ, state: 'pending' } }),
          frame('node-1 has 800m of CPU and 2048Mi of memory still free.', { nodes: cluster({ verdict: ok('room for it') }), pod: { name: 'web-1', req: REQ, state: 'pending' } }),
          frame('The Pod lands there and reserves its share. The bars grow.', { nodes: cluster({ pods: [...busy1(), P('web-1', 500, 256, { new: true })], verdict: ok('reserved') }), pod: { name: 'web-1', req: REQ, state: 'placed' }, to: 0 }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Limits', kind: 'CONCEPT', title: 'Limits: the ceiling at runtime',
      body: [
        'A **limit** is different from a request. A request is used for **placing** the Pod. A limit is a ceiling that is enforced **while it runs**. The two meters at the top show a container\'s real usage against its limit, and what happens at the ceiling depends on the kind of resource.',
        '**CPU** can be shared out over time, so a container that wants more than its limit is simply **throttled**: it is slowed down, and keeps running. **Memory** cannot be shared that way. A container that goes over its memory limit is **killed** by the system, and the Pod shows `OOMKilled`.',
        'So the two limits are not equal in risk. Too low a CPU limit makes your app slow. Too low a memory limit makes it crash. Kubernetes then restarts the container, and it may crash again.',
      ],
      example: {
        who: 'requests and limits together', at: SIDE_AT, side: 'right', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod web-1 -o yaml', `resources:\n  requests: {cpu: 250m, memory: 128Mi}\n  ${mark('limits:  {cpu: 500m, memory: 256Mi}')}`],
          top: ['kubectl top pod web-1', `NAME    CPU(cores)   MEMORY(bytes)\nweb-1   ${mark('500m')}         ${mark('240Mi')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'A common pattern is to set the memory request **equal** to its limit, so the Pod gets exactly what it was promised and nothing more.' }],
      scene: {
        sched: { nodes: [node('node-1', [P('web-1', 250, 128)])], pod: { name: 'web-1', state: 'running', meters: [meter('cpu', 200, 500, 'm'), meter('memory', 120, 256, 'Mi')] } },
        frames: [
          frame('web-1 runs well inside both limits.', { nodes: [node('node-1', [P('web-1', 250, 128)])], pod: { name: 'web-1', state: 'running', meters: [meter('cpu', 200, 500, 'm'), meter('memory', 120, 256, 'Mi')] } }),
          frame('CPU hits its limit: the container is throttled, but keeps running.', { nodes: [node('node-1', [P('web-1', 250, 128)])], pod: { name: 'web-1', state: 'throttled', meters: [meter('cpu', 500, 500, 'm', true), meter('memory', 130, 256, 'Mi')] } }),
          frame('Memory climbs towards its limit…', { nodes: [node('node-1', [P('web-1', 250, 128)])], pod: { name: 'web-1', state: 'running', meters: [meter('cpu', 220, 500, 'm'), meter('memory', 245, 256, 'Mi')] } }),
          frame('…and crosses it: memory cannot be throttled, so the container is killed.', { nodes: [node('node-1', [P('web-1', 250, 128, { state: 'oom' })])], pod: { name: 'web-1', state: 'oom', meters: [meter('cpu', 0, 500, 'm'), meter('memory', 256, 256, 'Mi', true)] } }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Pending', kind: 'PROBLEM', title: 'Pending: no node has room',
      body: [
        'A Pod stays **Pending** when the scheduler finds no node that passes the filter. The most common reason is that the Pod **requests more than any node has free**. Here the Pod asks for 1500m of CPU. Every node has less than that left, so all three are crossed out.',
        'The proof is in the Pod\'s events, which say how many nodes failed and why: `0/3 nodes are available: 3 Insufficient cpu`. Look at the bars too. Even if the nodes are nearly idle in real life, what counts is what the other Pods have **reserved**.',
        'You have three fixes. **Lower** the Pod\'s request to what it really needs. **Free up room** by removing or shrinking other Pods. Or **add a node**. The loop shows the first one: with a request of 500m, node-3 fits it.',
      ],
      example: {
        who: 'why is it Pending?', at: AT, side: 'bottom', tab: 'events', tabs: {
          get: ['kubectl get pod big-1', `NAME    READY   STATUS\nbig-1   0/1     ${bad('Pending')}`],
          events: ['kubectl describe pod big-1', `Events:\n  Warning  FailedScheduling  default-scheduler\n  ${bad('0/3 nodes are available: 3 Insufficient cpu.')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Read `FailedScheduling` events word by word. They list **every reason** and how many nodes each one rejected.' }],
      scene: {
        sched: { nodes: cluster(), pod: { name: 'big-1', req: 'requests  cpu 1500m · mem 256Mi', state: 'pending' } },
        frames: [
          frame('big-1 asks for 1500m of CPU.', { nodes: cluster(), pod: { name: 'big-1', req: 'requests  cpu 1500m · mem 256Mi', state: 'pending' } }),
          frame('No node has 1500m free, so every node is filtered out.', { nodes: cluster({ verdict: no('Insufficient cpu') }, { verdict: no('Insufficient cpu') }, { verdict: no('Insufficient cpu') }), pod: { name: 'big-1', req: 'requests  cpu 1500m · mem 256Mi', state: 'pending' }, fail: true }),
          frame('Fix: lower the request to 500m. Now node-3 has room.', { nodes: cluster({ verdict: ok('fits') }, { verdict: no('not enough memory') }, { verdict: ok('fits') }), pod: { name: 'big-1', req: 'requests  cpu 500m · mem 256Mi', state: 'pending' } }),
          frame('The Pod is scheduled and starts.', { nodes: cluster({}, {}, { pods: [...busy3(), P('big-1', 500, 256, { new: true })], verdict: ok('picked') }), pod: { name: 'big-1', req: 'requests  cpu 500m · mem 256Mi', state: 'placed' }, to: 2 }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'OOMKilled', kind: 'PROBLEM', title: 'OOMKilled: over the memory limit',
      body: [
        'The other classic failure is a Pod that starts, runs for a while, and then **restarts** again and again. When you look, `kubectl describe pod` shows the last state: `Terminated`, reason **OOMKilled**, exit code **137**. OOM stands for *out of memory*, and 137 is the code for a process killed from outside.',
        'The meter shows the story. Memory use grows until it reaches the limit, and the container is killed. Kubernetes restarts it, the memory grows again, and the cycle repeats. After a few rounds the status becomes `CrashLoopBackOff`, with longer waits between restarts.',
        'There are two causes. The limit may simply be **too low** for what the app really needs, so raise it. Or the app has a **memory leak**, and a higher limit only delays the crash. Compare the usage over time to tell which one it is.',
      ],
      example: {
        who: 'why does it keep restarting?', at: SIDE_AT, side: 'right', tab: 'describe', tabs: {
          get: ['kubectl get pod worker-1', `NAME       READY   STATUS             RESTARTS\nworker-1   0/1     ${bad('CrashLoopBackOff')}   6`],
          describe: ['kubectl describe pod worker-1', `Last State:  Terminated\n  Reason:    ${bad('OOMKilled')}\n  Exit Code: ${bad('137')}\nLimits:\n  memory:    ${mark('256Mi')}`],
        },
      },
      tips: [{ kind: 'fun', text: 'Exit code 137 is 128 + 9. Signal 9 is `SIGKILL`, the one a process cannot ignore.' }],
      scene: {
        sched: { nodes: [node('node-1', [P('worker-1', 250, 128, { state: 'oom' })])], pod: { name: 'worker-1', state: 'oom', meters: [meter('memory', 256, 256, 'Mi', true)] } },
        frames: [
          frame('worker-1 starts with a 256Mi memory limit.', { nodes: [node('node-1', [P('worker-1', 250, 128)])], pod: { name: 'worker-1', state: 'running', meters: [meter('memory', 120, 256, 'Mi')] } }),
          frame('Its memory use grows with the load.', { nodes: [node('node-1', [P('worker-1', 250, 128)])], pod: { name: 'worker-1', state: 'running', meters: [meter('memory', 248, 256, 'Mi')] } }),
          frame('It reaches the limit and is killed: OOMKilled, exit code 137.', { nodes: [node('node-1', [P('worker-1', 250, 128, { state: 'oom' })])], pod: { name: 'worker-1', state: 'oom', meters: [meter('memory', 256, 256, 'Mi', true)] }, fail: true }),
          frame('Fix: raise the limit to 512Mi. The same load now fits.', { nodes: [node('node-1', [P('worker-1', 250, 256)])], pod: { name: 'worker-1', state: 'running', meters: [meter('memory', 260, 512, 'Mi')] } }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Labels', kind: 'CONCEPT', title: 'Steering a Pod with node labels',
      body: [
        'Sometimes room is not enough: the Pod must run on a **particular kind** of node, for example one with fast SSD disks. Nodes carry **labels**, like Pods do. Here node-2 is labelled `disk=ssd`. The Pod\'s `nodeSelector` says: *only nodes with this label*.',
        'The scheduler treats this as part of the filter. Nodes without the label are removed, however empty they are. Only node-2 is left, so that is where the Pod goes. This is the same label idea you met with Services, now used to pick nodes.',
        'Be careful with a selector nobody satisfies. In the last frame the Pod asks for `disk=nvme`, no node has it, and the Pod waits **Pending** forever. The event says the nodes *didn\'t match Pod\'s node selector*.',
      ],
      example: {
        who: 'node labels and the selector', at: AT, side: 'bottom', tab: 'nodes', tabs: {
          nodes: ['kubectl get nodes --show-labels', `NAME     LABELS\nnode-1   disk=hdd\nnode-2   ${mark('disk=ssd')}\nnode-3   disk=hdd`],
          yaml: ['kubectl get pod db-1 -o yaml', `spec:\n  ${mark('nodeSelector:')}\n    disk: ssd`],
          label: ['kubectl label node node-1 disk=ssd', good('node/node-1 labeled')],
        },
      },
      tips: [{ kind: 'tip', text: 'For softer rules, such as *prefer* SSD but accept anything, use **node affinity**, which is explained in the next step.' }],
      scene: {
        sched: { nodes: cluster({ labels: 'disk=hdd' }, { labels: 'disk=ssd' }, { labels: 'disk=hdd' }), pod: { name: 'db-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'nodeSelector: disk=ssd', state: 'pending' } },
        frames: [
          frame('db-1 must run on a node labelled disk=ssd.', { nodes: cluster({ labels: 'disk=hdd' }, { labels: 'disk=ssd' }, { labels: 'disk=hdd' }), pod: { name: 'db-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'nodeSelector: disk=ssd', state: 'pending' } }),
          frame('node-1 and node-3 are filtered out, whatever room they have.', { nodes: cluster({ labels: 'disk=hdd', verdict: no('label disk=ssd missing') }, { labels: 'disk=ssd', verdict: ok('label matches') }, { labels: 'disk=hdd', verdict: no('label disk=ssd missing') }), pod: { name: 'db-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'nodeSelector: disk=ssd', state: 'pending' } }),
          frame('Only node-2 is left, so db-1 goes there.', { nodes: cluster({ labels: 'disk=hdd' }, { labels: 'disk=ssd', pods: [...busy2(), P('db-1', 200, 128, { new: true })], verdict: ok('picked') }, { labels: 'disk=hdd' }), pod: { name: 'db-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'nodeSelector: disk=ssd', state: 'placed' }, to: 1 }),
          frame('A selector no node satisfies, like disk=nvme, leaves the Pod Pending.', { nodes: cluster({ labels: 'disk=hdd', verdict: no('label missing') }, { labels: 'disk=ssd', verdict: no('label missing') }, { labels: 'disk=hdd', verdict: no('label missing') }), pod: { name: 'db-2', req: 'requests  cpu 200m · mem 128Mi', extra: 'nodeSelector: disk=nvme', state: 'pending' }, fail: true }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Affinity', kind: 'CONCEPT', title: 'Node affinity: required and preferred rules',
      body: [
        '`nodeSelector` is all or nothing: the node has the label, or it is out. **Node affinity** is the same idea with more power. It can use operators such as `In`, `NotIn` and `Exists`, so a rule can say *disk is ssd or nvme*, and it comes in two strengths: a **required** rule and a **preferred** rule.',
        'A **required** rule (`requiredDuringSchedulingIgnoredDuringExecution`) is a hard filter, just like a selector. A **preferred** rule (`preferredDuringSchedulingIgnoredDuringExecution`) is only a **score bonus**. In the loop, node-1 fails the required rule and is out. Of the two nodes left, node-3 also has the preferred label `zone=a`, so it scores higher and wins.',
        'If no node had the preferred label, the Pod would still be placed on one that passes the required rule. Preferences never leave a Pod Pending. The long word **IgnoredDuringExecution** says the rules are only checked when the Pod is placed: changing a label later does not move a running Pod.',
      ],
      example: {
        who: 'node affinity in the Pod spec', at: AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get pod api-1 -o yaml', `spec:\n  affinity:\n    nodeAffinity:\n      ${mark('requiredDuringSchedulingIgnoredDuringExecution:')}\n        nodeSelectorTerms:\n        - matchExpressions:\n          - {key: disk, operator: In, values: [ssd]}\n      ${mark('preferredDuringSchedulingIgnoredDuringExecution:')}\n      - weight: 80\n        preference:\n          matchExpressions:\n          - {key: zone, operator: In, values: [a]}`],
        },
      },
      tips: [
        { kind: 'simple', text: '**Required** is a must: *only ssd*. **Preferred** is a wish: *zone a if you can*.' },
        { kind: 'fun', text: 'There is also **Pod affinity and anti-affinity**: *run next to* or *keep away from* other Pods. Anti-affinity is how replicas are spread over different nodes.' },
      ],
      scene: {
        sched: { nodes: cluster({ labels: 'disk=hdd · zone=a' }, { labels: 'disk=ssd · zone=b' }, { labels: 'disk=ssd · zone=a' }), pod: { name: 'api-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'required disk=ssd · preferred zone=a', state: 'pending' } },
        frames: [
          frame('api-1 requires disk=ssd and would like zone=a.', { nodes: cluster({ labels: 'disk=hdd · zone=a' }, { labels: 'disk=ssd · zone=b' }, { labels: 'disk=ssd · zone=a' }), pod: { name: 'api-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'required disk=ssd · preferred zone=a', state: 'pending' } }),
          frame('The required rule filters: node-1 has disk=hdd, so it is out.', { nodes: cluster({ labels: 'disk=hdd · zone=a', verdict: no('required disk=ssd fails') }, { labels: 'disk=ssd · zone=b', verdict: ok('required rule met') }, { labels: 'disk=ssd · zone=a', verdict: ok('required rule met') }), pod: { name: 'api-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'required disk=ssd · preferred zone=a', state: 'pending' } }),
          frame('The preferred rule only adds score: node-3 is in zone=a.', { nodes: cluster({ labels: 'disk=hdd · zone=a', verdict: no('required disk=ssd fails') }, { labels: 'disk=ssd · zone=b', verdict: ok('score 60') }, { labels: 'disk=ssd · zone=a', verdict: ok('score 90 · zone=a bonus') }), pod: { name: 'api-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'required disk=ssd · preferred zone=a', state: 'pending' } }),
          frame('node-3 wins and api-1 is placed there.', { nodes: cluster({ labels: 'disk=hdd · zone=a' }, { labels: 'disk=ssd · zone=b' }, { labels: 'disk=ssd · zone=a', pods: [...busy3(), P('api-1', 200, 128, { new: true })], verdict: ok('picked') }), pod: { name: 'api-1', req: 'requests  cpu 200m · mem 128Mi', extra: 'required disk=ssd · preferred zone=a', state: 'placed' }, to: 2 }),
        ],
        frameMs: 3800,
      },
    },
    {
      label: 'Taints', kind: 'CONCEPT', title: 'Taints keep Pods away, tolerations let them in',
      body: [
        'Labels attract Pods to a node. A **taint** does the opposite: it **repels** them. A node with the taint `gpu=true:NoSchedule` accepts no Pod unless that Pod carries a matching **toleration**. This keeps ordinary Pods off expensive or special nodes, such as ones with a GPU.',
        'In the first frames the Pod has no toleration, so node-3 is filtered out even though it has the most room. Then the Pod gets a toleration for `gpu=true`, and the node accepts it. The toleration only **permits**. It does not force the Pod onto that node, so the scheduler can still choose another one.',
        'To really dedicate a node, use both tools: a **taint** on the node to keep others out, and a **nodeSelector** on your Pods to bring them in. The control plane nodes use the same mechanism, which is why normal Pods do not run on them.',
      ],
      example: {
        who: 'taint and toleration', at: AT, side: 'bottom', tab: 'taint', tabs: {
          taint: ['kubectl taint nodes node-3 gpu=true:NoSchedule', good('node/node-3 tainted')],
          yaml: ['kubectl get pod train-1 -o yaml', `spec:\n  ${mark('tolerations:')}\n  - key: gpu\n    operator: Equal\n    value: "true"\n    effect: NoSchedule`],
          ev: ['kubectl describe pod web-2', `  ${bad('1 node(s) had untolerated taint {gpu: true}')}`],
        },
      },
      tips: [{ kind: 'simple', text: 'A taint is a *keep out* sign on the door. A toleration is a pass that says the sign does not apply to you.' }],
      scene: {
        sched: { nodes: cluster({}, {}, { taint: 'gpu=true:NoSchedule' }), pod: { name: 'web-2', req: 'requests  cpu 300m · mem 256Mi', state: 'pending' } },
        frames: [
          frame('node-3 carries the taint gpu=true:NoSchedule.', { nodes: cluster({}, {}, { taint: 'gpu=true:NoSchedule' }), pod: { name: 'web-2', req: 'requests  cpu 300m · mem 256Mi', state: 'pending' } }),
          frame('web-2 has no toleration, so node-3 turns it away.', { nodes: cluster({ verdict: ok('fits') }, { verdict: no('not enough memory') }, { taint: 'gpu=true:NoSchedule', verdict: no('untolerated taint') }), pod: { name: 'web-2', req: 'requests  cpu 300m · mem 256Mi', state: 'pending' } }),
          frame('train-1 tolerates gpu=true, so node-3 accepts it.', { nodes: cluster({ verdict: ok('fits') }, { verdict: no('not enough memory') }, { taint: 'gpu=true:NoSchedule', verdict: ok('taint tolerated') }), pod: { name: 'train-1', req: 'requests  cpu 300m · mem 256Mi', extra: 'tolerates gpu=true', state: 'pending' } }),
          frame('It lands on node-3, a node that ordinary Pods cannot use.', { nodes: cluster({}, {}, { taint: 'gpu=true:NoSchedule', pods: [...busy3(), P('train-1', 300, 256, { new: true })], verdict: ok('picked') }), pod: { name: 'train-1', req: 'requests  cpu 300m · mem 256Mi', extra: 'tolerates gpu=true', state: 'placed' }, to: 2 }),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Room, rules and ceilings',
      body: [
        'The **scheduler** picks a node for every Pending Pod: it **filters** out nodes that cannot take it, then **scores** the rest. It counts what Pods **request**, not what they use. **Limits** are enforced at runtime: too much CPU is throttled, too much memory is `OOMKilled`.',
        '**Labels** with `nodeSelector` or **node affinity** steer a Pod toward nodes, and **taints** with **tolerations** keep Pods away from nodes. When a Pod stays Pending, read the `FailedScheduling` event, which lists why each node said no.',
      ],
      tips: [{ kind: 'simple', text: 'Requests decide **where** a Pod goes. Limits decide **what happens** when it takes too much.' }],
      scene: { sched: { nodes: cluster(), pod: { name: 'web-1', req: REQ, state: 'pending' } } },
    },
  ],

  practice: [
    {
      title: 'Pending for an hour', review: 3,
      prompt: 'A Pod has been **Pending** for an hour. Read the event in the terminal. What is the problem, and what can you do?',
      scene: withTerm(
        { sched: { nodes: cluster({ verdict: no('Insufficient cpu') }, { verdict: no('Insufficient cpu') }, { verdict: no('Insufficient cpu') }), pod: { name: 'big-1', req: 'requests  cpu 1500m · mem 256Mi', state: 'pending' }, fail: true } },
        AT, 'kubectl describe pod big-1',
        { events: ['kubectl describe pod big-1', `Warning  FailedScheduling  default-scheduler\n${bad('0/3 nodes are available: 3 Insufficient cpu.')}`] }, 'bottom'),
      options: [
        { t: 'No node has 1500m of CPU unreserved: lower the request, free up room, or add a node', ok: true, why: 'Right. The scheduler adds up what Pods have requested. All three nodes have less than 1500m left, so none passes the filter.' },
        { t: 'The container image cannot be pulled', why: 'A pull problem shows after scheduling, as `ErrImagePull`. This Pod has not even been given a node yet.' },
        { t: 'The Pod exceeded its memory limit', why: 'Limits apply while a container runs. This one never started.' },
        { t: 'The nodes are too busy right now, so it will start by itself soon', why: 'The nodes are not slow: what counts is the CPU other Pods have reserved. Nothing will change until room is made.' },
      ],
    },
    {
      title: 'The restarting worker', review: 4,
      prompt: 'A Pod keeps restarting and the status flips to `CrashLoopBackOff`. The terminal shows its last state. What is happening?',
      scene: withTerm(
        { sched: { nodes: [node('node-1', [P('worker-1', 250, 128, { state: 'oom' })])], pod: { name: 'worker-1', state: 'oom', meters: [meter('memory', 256, 256, 'Mi', true)] }, fail: true } },
        SIDE_AT, 'kubectl describe pod worker-1',
        { describe: ['kubectl describe pod worker-1', `Last State:  Terminated\n  Reason:    ${bad('OOMKilled')}\n  Exit Code: ${bad('137')}\nLimits:\n  memory:    256Mi`] }, 'right'),
      options: [
        { t: 'The container reaches its memory limit and is killed, so raise the limit or fix a leak', ok: true, why: 'Right. OOMKilled with exit code 137 means the container went over its memory limit. Memory cannot be throttled, so it is killed and restarted.' },
        { t: 'The scheduler cannot find a node', why: 'The Pod has a node and ran. A scheduling problem would leave it Pending, with no restarts.' },
        { t: 'The CPU limit is too low, and the container is being throttled', why: 'Throttling slows a container down but never kills it. A kill with exit code 137 comes from the memory limit.' },
        { t: 'The Service selector does not match the Pod', why: 'That affects traffic, not whether the container stays alive.' },
      ],
    },
    {
      title: 'The tainted node', review: 7,
      prompt: 'node-3 is the only node with room for this Pod, but the Pod stays Pending. Read the event: what does it need?',
      scene: withTerm(
        { sched: { nodes: cluster({ verdict: no('Insufficient cpu') }, { verdict: no('Insufficient cpu') }, { taint: 'gpu=true:NoSchedule', verdict: no('untolerated taint') }), pod: { name: 'job-1', req: 'requests  cpu 1300m · mem 256Mi', state: 'pending' }, fail: true } },
        AT, 'kubectl describe pod job-1',
        { events: ['kubectl describe pod job-1', `Warning  FailedScheduling\n${bad('0/3 nodes are available:')}\n  ${bad('2 Insufficient cpu,')}\n  ${bad('1 node(s) had untolerated taint {gpu: true}.')}`] }, 'bottom'),
      options: [
        { t: 'A toleration for gpu=true on the Pod, so that node-3 will accept it', ok: true, why: 'Right. node-3 is tainted, and the Pod has no matching toleration. With the toleration the node passes the filter, and it has the room the others lack.' },
        { t: 'A nodeSelector for disk=ssd', why: 'A selector only filters nodes further. It does not lift a taint, so node-3 would still turn the Pod away.' },
        { t: 'A higher memory limit', why: 'Limits are for runtime. They have no effect on where the Pod can be placed.' },
        { t: 'Nothing: the scheduler ignores taints for important Pods', why: 'There is no such exception. A NoSchedule taint is always respected unless the Pod tolerates it.' },
      ],
    },
  ],
};
