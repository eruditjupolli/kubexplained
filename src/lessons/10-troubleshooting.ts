/* Lesson 10 — Troubleshooting capstone (steps format, triage stage).
   Sources: https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
            https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
            https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import { TRI_STAGES } from '../lib/types';
import type { Frame, Scene, StepsLesson, TriCard, TriView } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

/** The journey track: the first `ok` stages passed, and the next one failed when `fail` is set. */
const st = (ok: number, fail = false): TriView['stages'] => TRI_STAGES.map((_, i) => (i < ok ? 'ok' : i === ok && fail ? 'fail' : 'todo'));
const card = (kind: TriCard['kind'], title: string, ...lines: string[]): TriCard => ({ kind, title, lines });

/** One frame per card: the trail grows from the symptom to the fix. */
const trail = (stages: TriView['stages'], cards: TriCard[], captions: string[]): Frame[] =>
  cards.map((_, k) => ({ caption: captions[k], tri: { stages, cards: cards.slice(0, k + 1) } }));

/** Practice scene with a terminal bubble (the evidence). The trail is left empty: the learner fills it in. */
const withTerm = (at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>): Scene =>
  ({ tri: { stages: st(0), cards: [] }, bubbles: [{ at, who, side: 'bottom', tabs: tabs as Record<string, [string, string]> }] });

const AT = [480, 225] as const;

const last = (frames: Frame[]) => frames[frames.length - 1].tri!;

const pendingTrail = trail(st(0, true), [
  card('symptom', 'Pending', 'STATUS is Pending,', 'READY is 0/1. No node', 'has been assigned.'),
  card('check', 'describe pod', 'Read the Events at', 'the bottom. They say', 'why, in plain words.'),
  card('finding', 'Insufficient cpu', '0/3 nodes are available.', 'The request is bigger', 'than any node has free.'),
  card('fix', 'Make room', 'Lower the request, add', 'a node, or fix the', 'selector or taint.'),
], ['A new Pod sits at Pending: it never got a node.', 'Check: describe the Pod and read its Events.', 'Finding: every node said no, and the events say why.', 'Fix: make room, or relax the rule that blocks it.']);

const imageTrail = trail(st(1, true), [
  card('symptom', 'ImagePullBackOff', 'The Pod has a node,', 'but the container', 'cannot be created.'),
  card('check', 'describe pod', 'Events show the pull', 'attempt and the error', 'message from the registry.'),
  card('finding', 'Failed to pull', 'A typo in the name or', 'tag, or a private', 'registry with no login.'),
  card('fix', 'Fix the image', 'Correct name:tag, or add', 'imagePullSecrets with', 'the registry login.'),
], ['The Pod is scheduled, but the status says ImagePullBackOff.', 'Check: describe the Pod, and read the pull error.', 'Finding: the registry cannot give us that image.', 'Fix: correct the image, or give the Pod a registry login.']);

const configTrail = trail(st(2, true), [
  card('symptom', 'ConfigError', 'Status ends in', '...ConfigError. The', 'container never starts.'),
  card('check', 'describe pod', 'The Events name the', 'ConfigMap or Secret', 'and the key it wants.'),
  card('finding', 'Missing key', "couldn't find key", 'LOG_LEVEL in ConfigMap', 'app-config'),
  card('fix', 'Fix the name', 'Correct the key, or', 'create the missing', 'ConfigMap or Secret.'),
], ['The image pulled, but the container cannot be created.', 'Check: the Events say which config object is the problem.', 'Finding: the key the Pod asks for is not in the ConfigMap.', 'Fix: correct the key, or create the object. The Pod retries by itself.']);

const crashTrail = trail(st(3, true), [
  card('symptom', 'CrashLoopBackOff', 'The container starts,', 'dies, and is restarted', 'again and again.'),
  card('check', 'logs --previous', 'The output of the last', 'container that crashed.', 'Also: describe pod.'),
  card('finding', 'OOMKilled / error', 'Exit code 137 is over', 'the memory limit. An', 'app error is in the logs.'),
  card('fix', 'Fix the cause', 'Raise the limit or fix', 'the leak. Or fix the', 'app, config or Secret.'),
], ['The container runs for a moment, then crashes. Over and over.', 'Check: read the logs of the previous run, and describe the Pod.', 'Finding: killed for memory (137), or the app itself reported an error.', 'Fix: raise the limit, or correct whatever the app complained about.']);

const readyTrail = trail(st(4, true), [
  card('symptom', '0/1 Running', 'The Pod is Running,', 'but READY is 0/1, so it', 'gets no traffic.'),
  card('check', 'describe pod', 'Look for "Readiness', 'probe failed" in the', 'Events.'),
  card('finding', 'Probe failing', 'A wrong path or port, or', 'an app that is slow', 'to start.'),
  card('fix', 'Fix the probe', 'Correct the path and', 'port, or add a', 'startupProbe.'),
], ['Running is not the same as Ready: READY says 0/1.', 'Check: the readiness probe events.', 'Finding: the probe asks a question the app answers with an error.', 'Fix: correct the probe, or give a slow app more time to start.']);

const reachTrail = trail(st(5, true), [
  card('symptom', '503 / no answer', 'The Pods are Ready,', 'but requests to the', 'Service or Ingress fail.'),
  card('check', 'get endpointslices', 'Does the Service have', 'any Pods behind it?', '(Services lesson)'),
  card('finding', '<unset>', 'The selector matches no', 'Pod, or the port is wrong.', 'No Ingress rule: 404.'),
  card('fix', 'Match them up', 'Fix labels, selector,', 'ports, or the Ingress', 'rule. Then retry.'),
], ['Every Pod is Ready, yet a request does not get through.', 'Check: the Service endpoints, then the Ingress rules.', 'Finding: nothing connects the Service to the Pods.', 'Fix: line up the labels, the ports and the rules.']);

export const troubleshooting: StepsLesson = {
  format: 'steps',
  stage: 'triage',
  id: 'troubleshooting',
  title: 'Troubleshooting capstone',
  sub: 'Put it all together: find where a Pod got stuck, and what to do about it.',
  level: 'Beginner',
  minutes: 12,
  docs: { label: 'Debug Pods', url: 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/' },

  steps: [
    {
      label: 'The method', kind: 'CONCEPT', title: 'Ask: how far did it get?',
      body: [
        'When something is broken, do not guess. Ask one question first: **how far did the Pod get?** A working app has passed six stages in a fixed order. It was **scheduled** to a node, its **image** was pulled, its **config** was found, its container is **running**, it is **ready** for traffic, and it is **reachable** through a Service or Ingress.',
        'Watch the track light up from left to right. The **first stage that fails** is where to look, because everything after it cannot happen yet. A Pod stuck at stage 1 has nothing to do with Services, and a Pod that fails at stage 3 never needs its image looked at again.',
        'Each stage matches a lesson you have already done: scheduling, pods, ConfigMaps, readiness and Services, Ingress. This capstone is the map that ties them together.',
      ],
      tips: [{ kind: 'simple', text: 'It is like a delivery: ordered, packed, shipped, delivered. If the parcel never shipped, there is no point asking the neighbour whether it arrived.' }],
      scene: {
        tri: { stages: st(6), cards: [] },
        frames: [
          { caption: 'A working app passes six stages, in this order.', tri: { stages: st(0), cards: [] } },
          { caption: '1. Scheduled: the scheduler gave the Pod a node.', tri: { stages: st(1), cards: [] } },
          { caption: '2. Image pulled: the node fetched the container image.', tri: { stages: st(2), cards: [] } },
          { caption: '3. Config ready: the ConfigMaps and Secrets it needs were found.', tri: { stages: st(3), cards: [] } },
          { caption: '4. Running: the container started and stays up.', tri: { stages: st(4), cards: [] } },
          { caption: '5. Ready: the readiness probe passes, so it can take traffic.', tri: { stages: st(5), cards: [] } },
          { caption: '6. Reachable: a Service (and maybe an Ingress) leads to it.', tri: { stages: st(6), cards: [] } },
        ],
        frameMs: 2800,
      },
    },
    {
      label: 'The tools', kind: 'CONCEPT', title: 'Three commands solve most problems',
      body: [
        'You need very few commands. Start with `kubectl get pods` and read the **STATUS** and **READY** columns: they already name the stage. Then `kubectl describe pod` and read the **Events** at the very bottom. They are written in plain words and usually contain the answer.',
        'If the container started and then died, `kubectl logs` shows what the app printed. Add `--previous` to see the **last crashed run**, which is the one that explains the crash. For anything cluster-wide, `kubectl get events` lists recent events from every object.',
        'The order is always the same: **status, then events, then logs**. You move from the outside (what Kubernetes says) to the inside (what the app says). Most problems are solved before the third command.',
      ],
      example: {
        who: 'the first three commands', at: AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get pods', `NAME    READY   STATUS             RESTARTS   AGE\nweb-1   1/1     Running            0          2h\nweb-2   0/1     ${bad('ImagePullBackOff')}   0          3m`],
          describe: ['kubectl describe pod web-2', `Events:\n  Type     Reason   Message\n  Warning  Failed   ${bad('Failed to pull image "web:1.O"')}\n  Warning  Failed   Error: ErrImagePull`],
          logs: ['kubectl logs web-3 --previous', `${dim('# the last run that crashed')}\nError: cannot connect to database`],
        },
      },
      tips: [{ kind: 'tip', text: 'Add `-w` to `kubectl get pods -w` to **watch** a Pod change state live while you fix it.' }],
      scene: {
        tri: { stages: st(0), cards: [] },
        frames: [
          { caption: 'Step 1: kubectl get pods. The STATUS names the stage.', tri: { stages: st(0), cards: [card('check', 'get pods', 'STATUS and READY say', 'where the Pod is stuck.', 'Start here.')] } },
          { caption: 'Step 2: kubectl describe pod. The Events explain why.', tri: { stages: st(0), cards: [card('check', 'get pods', 'STATUS and READY say', 'where the Pod is stuck.', 'Start here.'), card('check', 'describe pod', 'Events at the bottom,', 'written in plain words.', 'Often the answer.')] } },
          { caption: 'Step 3: kubectl logs. What the app itself printed.', tri: { stages: st(0), cards: [card('check', 'get pods', 'STATUS and READY say', 'where the Pod is stuck.', 'Start here.'), card('check', 'describe pod', 'Events at the bottom,', 'written in plain words.', 'Often the answer.'), card('check', 'logs --previous', 'Output of the run that', 'crashed. For restarting', 'containers.')] } },
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Pending', kind: 'PROBLEM', title: 'Stage 1 fails: the Pod is Pending',
      body: [
        'The Pod stays **Pending** and has no node. This is the scheduling stage, so go straight to the Events of `kubectl describe pod`. The message lists every reason, and how many nodes each rejected: `0/3 nodes are available: 3 Insufficient cpu`.',
        'The common causes are the ones you studied: the Pod **requests more** than any node has free, a **nodeSelector or affinity** that no node satisfies, or a **taint** the Pod does not tolerate. Each one has its own wording in the event, so read it word by word.',
        'Fixes follow the cause. Lower the request, add a node, correct the selector, or add a toleration. Once the scheduler can place the Pod, the next stage starts by itself.',
      ],
      example: {
        who: 'a Pending Pod', at: AT, side: 'bottom', tab: 'events', tabs: {
          get: ['kubectl get pod big-1', `NAME    READY   STATUS\nbig-1   0/1     ${bad('Pending')}`],
          events: ['kubectl describe pod big-1', `Events:\n  Warning  FailedScheduling\n  ${bad('0/3 nodes are available: 3 Insufficient cpu.')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'No node assigned means the **kubelet has not even seen the Pod**. Nothing on a node can be wrong yet.' }],
      scene: { tri: last(pendingTrail), frames: pendingTrail, frameMs: 3400 },
    },
    {
      label: 'Image', kind: 'PROBLEM', title: 'Stage 2 fails: the image cannot be pulled',
      body: [
        'The Pod got a node, but its status is **ErrImagePull**, then **ImagePullBackOff**. The kubelet tried to download the image and the registry said no, so it waits longer between each new try. That waiting is the *BackOff*.',
        'Open the Events. The message is blunt: `Failed to pull image "web:1.O": not found`. The two usual causes are a **typo** in the image name or tag (here, the letter O instead of the number 0), or a **private registry** that needs a login.',
        'For a private registry, the login lives in a **Secret** of type `kubernetes.io/dockerconfigjson`, and the Pod lists it under `imagePullSecrets`. This is the Secret idea from the ConfigMaps lesson again, with its rules about who may read it.',
      ],
      example: {
        who: 'a pull failure', at: AT, side: 'bottom', tab: 'events', tabs: {
          get: ['kubectl get pod web-2', `NAME    READY   STATUS\nweb-2   0/1     ${bad('ImagePullBackOff')}`],
          events: ['kubectl describe pod web-2', `Events:\n  Normal   Pulling  Pulling image "web:1.O"\n  Warning  Failed   ${bad('manifest for web:1.O not found')}\n  Warning  Failed   Error: ErrImagePull`],
          secret: ['kubectl create secret docker-registry regcred --docker-server=registry.example.com', good('secret/regcred created')],
        },
      },
      tips: [{ kind: 'fun', text: 'Avoid the tag `latest` in real clusters. It can change under you, so two nodes may run different code under the same name.' }],
      scene: { tri: last(imageTrail), frames: imageTrail, frameMs: 3400 },
    },
    {
      label: 'Config', kind: 'PROBLEM', title: 'Stage 3 fails: the config is missing',
      body: [
        'The image is there, but the status is **CreateContainerConfigError**. The kubelet could not build the container\'s environment, because a ConfigMap or Secret the Pod points at, or one **key** inside it, does not exist.',
        'The Events name it exactly: `couldn\'t find key LOG_LEVEL in ConfigMap default/app-config`. Check three things in order: does the object exist in **this namespace**, is the **name** spelled the same, and does the **key** match, including capital letters?',
        'Fix the name or create the object, and the Pod starts on its next retry. You do not need to delete it. This is the problem from the ConfigMaps lesson, now seen as one of several stages.',
      ],
      example: {
        who: 'a missing config key', at: AT, side: 'bottom', tab: 'events', tabs: {
          get: ['kubectl get pod web-1', `NAME    READY   STATUS\nweb-1   0/1     ${bad('CreateContainerConfigError')}`],
          events: ['kubectl describe pod web-1', `Events:\n  Warning  Failed  Error: couldn't find key ${bad('LOG_LEVEL')}\n           in ConfigMap default/app-config`],
          keys: ['kubectl get configmap app-config -o jsonpath={.data}', `{"${bad('LOG_LEVL')}":"info"}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Same word, different error: a **missing** key stops the Pod from starting. A **wrong value** lets it start, and breaks later.' }],
      scene: { tri: last(configTrail), frames: configTrail, frameMs: 3400 },
    },
    {
      label: 'Crash', kind: 'PROBLEM', title: 'Stage 4 fails: the container keeps crashing',
      body: [
        'Now the container does start, but it does not stay up. The status flips between **Running**, **Error** and **CrashLoopBackOff**, and the **RESTARTS** column keeps growing. Kubernetes restarts the container each time, with longer waits in between.',
        'This is where the logs matter. Run `kubectl logs --previous` to read the output of the run that **just died**, because the current run has barely started. Then `kubectl describe pod` and look at **Last State**. If it says `OOMKilled` with exit code **137**, the container went over its memory limit.',
        'If instead the logs show an error from the app itself, such as a failed database login, the cause is the app\'s own settings, for example a wrong value in a ConfigMap or Secret. Remember: changed environment variables need a **restart** to take effect.',
      ],
      example: {
        who: 'a crash loop', at: AT, side: 'bottom', tab: 'logs', tabs: {
          get: ['kubectl get pod worker-1', `NAME       READY   STATUS             RESTARTS\nworker-1   0/1     ${bad('CrashLoopBackOff')}   7`],
          logs: ['kubectl logs worker-1 --previous', `${dim('# the run that crashed')}\nstarting worker...\n${bad('FATAL: password authentication failed')}`],
          oom: ['kubectl describe pod worker-1', `Last State:  Terminated\n  Reason:    ${bad('OOMKilled')}\n  Exit Code: ${bad('137')}`],
        },
      },
      tips: [{ kind: 'simple', text: 'Two kinds of crash: **killed from outside** (OOMKilled, code 137) and **quit from inside** (the app logged an error and exited). The logs tell them apart.' }],
      scene: { tri: last(crashTrail), frames: crashTrail, frameMs: 3400 },
    },
    {
      label: 'Ready', kind: 'PROBLEM', title: 'Stage 5 fails: Running, but not Ready',
      body: [
        'The Pod is **Running**, with no restarts, and yet `READY` shows `0/1`. A Pod can be alive without being ready for traffic. The **readiness probe** decides that, and while it fails, the Pod is kept out of every Service\'s list of endpoints.',
        'Describe the Pod and look for `Readiness probe failed` in the Events, with the reason: a wrong path (HTTP 404), a wrong port, or an app that simply needs longer to start than the probe allows. The container itself is fine, which is why there are no restarts.',
        'Fix the probe so that it asks something the app really answers, or add a **startupProbe** to give a slow app time. The Pod turns Ready, and traffic can finally reach it.',
      ],
      example: {
        who: 'running, but not ready', at: AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get pod web-3', `NAME    READY   STATUS    RESTARTS\nweb-3   ${bad('0/1')}     Running   0`],
          events: ['kubectl describe pod web-3', `Events:\n  Warning  Unhealthy\n  ${bad('Readiness probe failed: HTTP probe failed')}\n  ${bad('with statuscode: 404')}`],
          yaml: ['kubectl get pod web-3 -o yaml', `readinessProbe:\n  httpGet:\n    path: ${mark('/healthz')}\n    port: 8080`],
        },
      },
      tips: [{ kind: 'tip', text: 'Zero restarts plus `0/1 Running` almost always points at the **readiness probe**, not at the app crashing.' }],
      scene: { tri: last(readyTrail), frames: readyTrail, frameMs: 3400 },
    },
    {
      label: 'Reachable', kind: 'PROBLEM', title: 'Stage 6 fails: Ready, but unreachable',
      body: [
        'Every Pod is Ready, and still the app does not answer. The problem is in the **wiring** between the Pods and the outside. Start at the Service: `kubectl get endpointslices` for that Service. If the endpoints are `<unset>`, the Service found no Pods.',
        'Then compare the Service\'s **selector** with the Pods\' **labels**, and its **port** with the container\'s port. If the Service is fine, move one layer out to the Ingress. A **404** from the Ingress means no rule matched the host or path. A **503** means a rule matched, but the Service behind it had no ready Pods.',
        'Work from the Pod outwards: Pod, Service, Ingress. At each layer ask one question: *does this layer find the one below it?* The first layer that says no is the one to fix.',
      ],
      example: {
        who: 'no one behind the Service', at: AT, side: 'bottom', tab: 'slices', tabs: {
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ENDPOINTS\nweb-x7k2p   ${bad('<unset>')}`],
          labels: ['kubectl get pods --show-labels', `NAME    READY   LABELS\nweb-1   1/1     ${bad('app=wbe')}\nweb-2   1/1     ${bad('app=wbe')}`],
          svc: ['kubectl get service web -o jsonpath={.spec.selector}', `{"app":"${good('web')}"}`],
        },
      },
      tips: [{ kind: 'tip', text: '`kubectl port-forward pod/web-1 8080:80` talks to a Pod directly. If that works but the Service does not, the problem is in the wiring.' }],
      scene: { tri: last(reachTrail), frames: reachTrail, frameMs: 3400 },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Find the stage, then the cause',
      body: [
        'Ask **how far the Pod got**: scheduled, image pulled, config ready, running, ready, reachable. The first stage that fails tells you the lesson to use. **Pending** is scheduling, **ImagePullBackOff** is the image, **CreateContainerConfigError** is config, **CrashLoopBackOff** is the container, **0/1 Running** is readiness, and a failing request is the Service or Ingress.',
        'The method never changes: read the **status**, then the **events**, then the **logs**. When you can name the stage, the cause is usually one event away. That is the skill that makes Kubernetes feel calm instead of mysterious.',
      ],
      tips: [{ kind: 'simple', text: 'Status, events, logs. Outside in. And always: *where did it stop?*' }],
      scene: { tri: { stages: st(6), cards: [card('check', 'get pods', 'Read STATUS and READY.', 'They name the stage.'), card('check', 'describe pod', 'Read the Events. They', 'say why, in words.'), card('check', 'logs --previous', 'Read what the app', 'itself reported.'), card('fix', 'Fix and watch', 'Fix the cause, then', 'watch it with -w.')] } },
    },
  ],

  practice: [
    {
      title: 'Where is it stuck?', review: 2,
      prompt: 'A new Pod has been **Pending** for ten minutes. Read the event in the terminal. What is the cause?',
      scene: withTerm(AT, 'kubectl describe pod api-1', {
        events: ['kubectl describe pod api-1', `Events:\n  Warning  FailedScheduling\n  ${bad("0/2 nodes are available: 2 node(s) didn't match Pod's node selector.")}`],
        spec: ['kubectl get pod api-1 -o yaml', `spec:\n  nodeSelector:\n    ${mark('disk: nvme')}`],
      }),
      options: [
        { t: 'The Pod\'s nodeSelector asks for a label that no node has', ok: true, why: 'Right. This is stage 1, scheduling. The selector wants `disk=nvme`, and both nodes were filtered out. Label a node, or correct the selector.' },
        { t: 'The image tag is wrong', why: 'An image problem shows up after the Pod has a node, as ImagePullBackOff. This Pod has no node yet.' },
        { t: 'The readiness probe is failing', why: 'Probes run on a started container. This Pod has not been placed, let alone started.' },
        { t: 'The Service selector does not match', why: 'A Service only matters once Pods exist and are Ready. This Pod has not been scheduled.' },
      ],
    },
    {
      title: 'A tag with a typo', review: 3,
      prompt: 'The Pod was scheduled to a node, but the container never starts. What is wrong?',
      scene: withTerm(AT, 'kubectl describe pod web-2', {
        get: ['kubectl get pod web-2', `NAME    READY   STATUS\nweb-2   0/1     ${bad('ErrImagePull')}`],
        events: ['kubectl describe pod web-2', `Events:\n  Normal   Scheduled  Successfully assigned default/web-2 to node-2\n  Warning  Failed     ${bad('manifest for web:1.O not found')}`],
      }),
      options: [
        { t: 'The image name or tag is wrong, or does not exist in the registry', ok: true, why: 'Right. The Pod was assigned to node-2, so scheduling is fine. The pull failed with "not found", and the tag has the letter O where the number 0 belongs.' },
        { t: 'No node has enough CPU', why: 'The first event shows the Pod was successfully assigned to node-2, so scheduling succeeded.' },
        { t: 'The ConfigMap key is missing', why: 'That would give CreateContainerConfigError, after the image has been pulled.' },
        { t: 'The container went over its memory limit', why: 'That needs a container that has started. This one never got its image.' },
      ],
    },
    {
      title: 'Alive, but no traffic', review: 6,
      prompt: 'The Pod has run for an hour with **0 restarts**, yet the Service sends it no traffic and `READY` is `0/1`. What do you do?',
      scene: withTerm(AT, 'kubectl describe pod web-3', {
        get: ['kubectl get pod web-3', `NAME    READY   STATUS    RESTARTS\nweb-3   ${bad('0/1')}     Running   0`],
        events: ['kubectl describe pod web-3', `Events:\n  Warning  Unhealthy\n  ${bad('Readiness probe failed: HTTP probe failed with statuscode: 404')}`],
        yaml: ['kubectl get pod web-3 -o yaml', `readinessProbe:\n  httpGet:\n    path: ${mark('/ready')}\n    port: 8080`],
      }),
      options: [
        { t: 'Fix the readiness probe: the app does not answer on the path it checks', ok: true, why: 'Right. Running with no restarts but 0/1 Ready is stage 5. The probe gets a 404 on `/ready`, so the Pod is kept out of the Service until the probe path is corrected.' },
        { t: 'Increase the memory limit', why: 'There is no OOMKill and no restart. The container is healthy, and the probe is what keeps it out.' },
        { t: 'Add an Ingress rule', why: 'An Ingress sends traffic to a Service, which only uses Ready Pods. The Pod has to be Ready first.' },
        { t: 'Delete the node', why: 'The node is fine. The problem is one Pod\'s probe, and deleting a node would only move the problem.' },
      ],
    },
    {
      title: 'The crash with a clue', review: 5,
      prompt: 'A Pod is in **CrashLoopBackOff**. Read the logs and the last state. What is the cause, and what is the fix?',
      scene: withTerm(AT, 'kubectl logs worker-1 --previous', {
        logs: ['kubectl logs worker-1 --previous', `starting worker...\n${bad('FATAL: password authentication failed for user "app"')}`],
        state: ['kubectl describe pod worker-1', `Last State:  Terminated\n  Reason:    ${bad('Error')}\n  Exit Code: ${bad('1')}`],
      }),
      options: [
        { t: 'The app has a wrong database password: correct the Secret, then restart the Pod', ok: true, why: 'Right. The reason is `Error` with exit code 1, so the app quit by itself, and its own log says the login failed. Fix the Secret and restart, because environment variables are only read at container start.' },
        { t: 'The container ran out of memory: raise the limit', why: 'An OOM kill shows Reason `OOMKilled` and exit code 137. This one is `Error` with code 1, and the logs name the real problem.' },
        { t: 'No node has room for the Pod', why: 'The Pod has been running and restarting on a node, so scheduling succeeded.' },
        { t: 'The Service has no endpoints', why: 'That affects traffic. This container cannot even stay up.' },
      ],
    },
  ],
};
