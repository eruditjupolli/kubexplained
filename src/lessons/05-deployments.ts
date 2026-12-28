/* Lesson 05 — ReplicaSets & Deployments (steps format, workload stage).
   Sources: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
            https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { DeployInfo, Frame, RsRow, Scene, StepsLesson } from '../lib/types';
import { simulate } from '../lib/rollout';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const dep = (image: string, replicas = 3): DeployInfo => ({ name: 'web', image, replicas });
const v1 = (pods: RsRow['pods'], want = 3): RsRow => ({ id: 'old', name: 'web-6f9c7d8b5', image: 'web:1.0', want, pods });
const v2 = (pods: RsRow['pods'], want = 3, image = 'web:1.1'): RsRow => ({ id: 'new', name: 'web-5d7b9c6f4', image, want, pods });
const run = (n: number): RsRow['pods'] => Array.from({ length: n }, () => 'running' as const);

// The default rolling update (3 replicas, maxSurge 1, maxUnavailable 0), cut into the three steps that tell it.
const rollout = simulate({ replicas: 3, maxSurge: 1, maxUnavailable: 0, startTicks: 2, broken: false }).frames;
const last = rollout[rollout.length - 1];
const HOLD = 1;

const heal = (caption: string, pods: RsRow['pods']): Frame => ({ rows: [v1(pods)], hl: ['old'], caption });
const scale = (n: number, pods: RsRow['pods'], caption: string): Frame => ({ deploy: dep('web:1.1', n), rows: [v2(pods, n)], hl: ['deploy', 'new'], caption });

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (s: Scene, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>, side: 'left' | 'right' | 'top' | 'bottom' = 'right'): Scene =>
  ({ ...s, bubbles: [{ at, who, side, tabs: tabs as Record<string, [string, string]> }] });

export const deployments: StepsLesson = {
  format: 'steps',
  stage: 'workload',
  id: 'deployments',
  title: 'ReplicaSets & Deployments',
  sub: 'How Kubernetes keeps the right number of Pods running, and updates them without downtime.',
  level: 'Beginner',
  minutes: 9,
  docs: { label: 'Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },

  steps: [
    {
      label: 'Bare Pods', kind: 'PROBLEM', title: 'A Pod on its own is fragile',
      body: [
        'In the last lesson you saw that a Pod is disposable. If you create a Pod by hand and it dies, or its node fails, nothing brings it back. The diagram shows a group of Pods with **no owner**: you wanted three, one is gone, and nobody has noticed.',
        'What you want instead is something that holds a number in its head. *There must always be three of these*, and it keeps checking, even at 3 a.m. when nobody is watching. That job belongs to a **ReplicaSet**, which is the next step.',
      ],
      tips: [
        { kind: 'simple', text: 'A bare Pod is a lone employee with no manager. If they do not turn up, nobody notices and nobody hires a replacement.' },
      ],
      scene: { rows: [{ id: 'old', kind: 'bare', name: '', image: 'web:1.0', want: 3, pods: ['running', 'running'] }] },
    },
    {
      label: 'ReplicaSet', kind: 'CONCEPT', title: 'A ReplicaSet keeps a number of Pods alive',
      body: [
        'A **ReplicaSet** has a very small job. You give it three pieces of information: how many Pods you want (`replicas`), a **label selector** that says which Pods count as its own, and a **Pod template** that says how to build a new one. Then it counts the matching Pods, over and over.',
        'Too few Pods, and it creates one from the template. Too many, and it deletes one. That is all it does. The panel on the diagram is one ReplicaSet, and its Pods are inside it. The counter at the bottom reads *3 of 3 ready*, which is the state it is trying to hold.',
        'The ReplicaSet recognizes its Pods by **label**, not by name. Any Pod carrying the right labels is counted, which is why the selector in the manifest has to match the template labels, as you saw in the manifest lesson.',
      ],
      example: {
        who: 'ReplicaSet web-6f9c7d8b5', at: [480, 300], side: 'top', tab: 'rs', tabs: {
          rs: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY   AGE\nweb-6f9c7d8b5   3         3         3       4m`],
          pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    AGE\nweb-6f9c7d8b5-4xk2p   1/1     ${good('Running')}   4m\nweb-6f9c7d8b5-9tq7m   1/1     ${good('Running')}   4m\nweb-6f9c7d8b5-b2n8c   1/1     ${good('Running')}   4m`],
        },
      },
      tips: [
        { kind: 'fun', text: 'Every Pod name starts with its ReplicaSet name, then a random suffix. `web-6f9c7d8b5-4xk2p` is *the Pod 4xk2p of ReplicaSet web-6f9c7d8b5*.' },
      ],
      scene: { rows: [v1(run(3))] },
    },
    {
      label: 'Self-healing', kind: 'PROBLEM', title: 'A Pod disappears and comes back',
      body: [
        'Now one Pod is deleted, by you or because its node failed. The count drops from 3 to 2, and the ReplicaSet controller sees the gap on its next look. It creates a **new** Pod from the template. The old one is shown stopping, and the new one is pending on its way to Running.',
        'The replacement is a brand new Pod: a new name, a new IP address and a fresh filesystem. This is the self-healing people talk about. Nothing was repaired. A new Pod was created, and the number is right again.',
        'If you try this on a real cluster, the whole thing takes a few seconds. Delete a Pod that belongs to a Deployment and run `kubectl get pods` straight away to watch it happen.',
      ],
      example: {
        who: 'delete one, watch it return', at: [480, 300], side: 'top', tab: 'watch', tabs: {
          watch: ['kubectl delete pod web-6f9c7d8b5-4xk2p && kubectl get pods', `pod "web-6f9c7d8b5-4xk2p" deleted\nNAME                  READY   STATUS\nweb-6f9c7d8b5-4xk2p   1/1     ${bad('Terminating')}\nweb-6f9c7d8b5-9tq7m   1/1     Running\nweb-6f9c7d8b5-b2n8c   1/1     Running\nweb-6f9c7d8b5-h3v6j   0/1     ${mark('ContainerCreating')}`],
        },
      },
      tips: [
        { kind: 'tip', text: 'Do not delete Pods to *restart* an app unless you mean it. The replacement starts from scratch, so any data inside the old Pod is lost.' },
      ],
      scene: {
        rows: [v1(['running', 'terminating', 'running', 'pending'])],
        frames: [
          heal('Three Pods run. The ReplicaSet wants 3.', run(3)),
          heal('One Pod is deleted. Only 2 are ready.', ['running', 'terminating', 'running']),
          heal('The ReplicaSet controller creates a replacement.', ['running', 'terminating', 'running', 'pending']),
          heal('The new Pod is ready. Back to 3 of 3.', run(3)),
          heal('Three Pods run. The ReplicaSet wants 3.', run(3)),
        ],
        frameMs: 3200,
      },
    },
    {
      label: 'Deployment', kind: 'CONCEPT', title: 'A Deployment manages ReplicaSets',
      body: [
        'A ReplicaSet can hold a number, but it cannot change its Pods. If you edit its template, the Pods that already exist stay as they are. To update an application you need something one level higher, and that is a **Deployment**.',
        'The Deployment is the object you normally write. You say which image to run and how many copies, and it creates a ReplicaSet for you, which in turn creates the Pods. The chain is Deployment, then ReplicaSet, then Pods. On the diagram, the Deployment is the hexagon at the top, and it **owns** the ReplicaSet below it.',
        'You will almost never create a ReplicaSet by hand. You work with the Deployment, and the Deployment controller, which you met earlier, looks after the ReplicaSets.',
      ],
      example: {
        who: 'what a Deployment owns', at: [480, 80], side: 'right', tab: 'tree', tabs: {
          tree: ['kubectl get deploy,rs,pods -l app=web', `NAME                  READY   UP-TO-DATE   AVAILABLE\ndeployment.apps/web   3/3     3            3\n\nNAME                            DESIRED   CURRENT   READY\nreplicaset.apps/web-6f9c7d8b5   3         3         3\n\nNAME                      READY   STATUS\npod/web-6f9c7d8b5-4xk2p   1/1     Running`],
        },
      },
      tips: [
        { kind: 'simple', text: 'Deployment is the manager, ReplicaSet is the team lead, Pods are the workers. You talk to the manager.' },
      ],
      scene: { deploy: dep('web:1.0'), rows: [v1(run(3))], hl: ['deploy', 'old'] },
    },
    {
      label: 'Rollout begins', kind: 'CONCEPT', title: 'A new version starts a rolling update',
      body: [
        'You change the image from `web:1.0` to `web:1.1`. Because the Pod template changed, the Deployment does not touch the existing Pods. It creates a **second ReplicaSet** for the new version, and the two now sit side by side on the diagram.',
        'The new ReplicaSet starts with just one Pod, shown pending. The old one still has all three, so users keep getting answers. Kubernetes does not stop the old version until the new one has proven it works. That is what makes a rolling update safe.',
      ],
      example: {
        who: 'two ReplicaSets, side by side', at: [710, 300], side: 'left', tab: 'rs', tabs: {
          rs: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY   AGE\nweb-6f9c7d8b5   3         3         3       12m\nweb-5d7b9c6f4   1         1         0       3s`],
          status: ['kubectl rollout status deployment/web', `Waiting for deployment "web" rollout to finish:\n1 out of 3 new replicas have been updated...`],
        },
      },
      tips: [
        { kind: 'tip', text: 'Start a rollout from the command line with `kubectl set image deployment/web web=web:1.1`, or edit the manifest and apply it again.' },
      ],
      scene: {
        deploy: dep('web:1.1'), rows: [v1(run(3)), v2(['pending'], 1)], hl: ['deploy', 'old', 'new'],
        frames: rollout.slice(0, 3), frameMs: 3200,
      },
    },
    {
      label: 'Rolling', kind: 'CONCEPT', title: 'Old Pods give way, one step at a time',
      body: [
        'Once the first new Pod is ready, the Deployment lets the old ReplicaSet shrink by one and lets the new one grow by one. Then it waits again. The old panel on the left loses a Pod while the new panel on the right gains one, and the total never drops far below what you asked for.',
        'How fast it moves is controlled by two settings. **maxSurge** says how many extra Pods may exist above the wanted number during the update. **maxUnavailable** says how many may be missing. Both default to 25%, rounded in a way that, with three replicas, adds one extra Pod and never takes one away before its replacement is ready.',
        'This is why a rolling update causes no downtime: at every moment there are enough ready Pods to answer requests.',
      ],
      example: {
        who: 'rollout in progress', at: [710, 300], side: 'left', tab: 'pods', tabs: {
          pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS\nweb-6f9c7d8b5-9tq7m   1/1     Running\nweb-6f9c7d8b5-b2n8c   1/1     Running\nweb-6f9c7d8b5-4xk2p   1/1     ${bad('Terminating')}\nweb-5d7b9c6f4-m2x9q   1/1     ${good('Running')}\nweb-5d7b9c6f4-t8w5z   0/1     ${mark('ContainerCreating')}`],
        },
      },
      tips: [
        { kind: 'fun', text: 'With 3 replicas the defaults allow **at most 4 Pods** at the same time (3 + 25% rounded up) and **at least 3 ready**. Count the Pods on the diagram.' },
      ],
      scene: {
        deploy: dep('web:1.1'), rows: [v1(['running', 'running', 'terminating']), v2(['running', 'pending'], 2)], hl: ['old', 'new'],
        frames: rollout.slice(2, 9), frameMs: 2800,
      },
    },
    {
      label: 'Rollout done', kind: 'CONCEPT', title: 'The old ReplicaSet is kept, at zero',
      body: [
        'When every new Pod is ready, the old ReplicaSet has been scaled down to **zero** Pods and the new one holds all three. Users never saw an interruption. The old ReplicaSet looks empty on the diagram, but it has not been deleted.',
        'Kubernetes keeps the old ReplicaSets on purpose, 10 by default (`revisionHistoryLimit`). They are the history of your Deployment, and they are what makes a **rollback** fast: to go back to `web:1.0`, the Deployment only needs to scale the old ReplicaSet up again and the new one down.',
      ],
      example: {
        who: 'rollout complete', at: [710, 300], side: 'left', tab: 'history', tabs: {
          history: ['kubectl rollout history deployment/web', `REVISION  CHANGE-CAUSE\n1         <none>\n2         <none>`],
          rs: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY\nweb-6f9c7d8b5   ${dim('0')}         ${dim('0')}         ${dim('0')}\nweb-5d7b9c6f4   3         3         3`],
        },
      },
      tips: [
        { kind: 'tip', text: 'Add `--record`-style notes with an annotation such as `kubernetes.io/change-cause` so the history column says *why* each revision exists.' },
      ],
      scene: {
        deploy: dep('web:1.1'), rows: [v1([], 0), v2(run(3))], hl: ['old', 'new'],
        frames: [...rollout.slice(8), ...Array<Frame>(HOLD + 2).fill(last)], frameMs: 3000,
      },
    },
    {
      label: 'Bad release', kind: 'PROBLEM', title: 'A broken version stalls safely',
      body: [
        'Now the new version has a bug, and its Pod crashes as soon as it starts. The red badge on the Pod marks it as crashing. Look at the old panel: all three of its Pods are still running and ready. **Nothing is lost.**',
        'The rolling update only removes an old Pod after a new one becomes ready. A crashing Pod never becomes ready, so the rollout simply **stops**. Users keep being served by the old version, and the Deployment waits. You will see `kubectl rollout status` hang, and the new ReplicaSet at `0` ready.',
        'The fix is one command: `kubectl rollout undo deployment/web`. It scales the old ReplicaSet back to the full count and removes the broken one. Alternatively you can push a fixed image, which starts a new rollout.',
      ],
      example: {
        who: 'a rollout that cannot finish', at: [710, 300], side: 'left', tab: 'status', tabs: {
          status: ['kubectl rollout status deployment/web', `Waiting for deployment "web" rollout to finish:\n1 out of 3 new replicas have been updated...\n${bad('error: deployment "web" exceeded its progress deadline')}`],
          pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS\nweb-6f9c7d8b5-4xk2p   1/1     Running\nweb-6f9c7d8b5-9tq7m   1/1     Running\nweb-6f9c7d8b5-b2n8c   1/1     Running\nweb-5d7b9c6f4-m2x9q   0/1     ${bad('CrashLoopBackOff')}`],
          undo: ['kubectl rollout undo deployment/web', good('deployment.apps/web rolled back')],
        },
      },
      tips: [
        { kind: 'fun', text: 'The Deployment gives up after **600 seconds** by default (`progressDeadlineSeconds`) and marks the rollout as failed. It does not undo it for you. That decision stays with you.' },
      ],
      scene: { deploy: dep('web:1.2'), rows: [v1(run(3)), v2(['crashing'], 1, 'web:1.2')], hl: ['old', 'new'] },
    },
    {
      label: 'Scaling', kind: 'CONCEPT', title: 'Scaling only changes the number',
      body: [
        'Changing `replicas` from 3 to 5 is not an update. The Pod template stays the same, so the Deployment does not create a new ReplicaSet. It simply tells the **existing** one to hold five Pods instead of three, and the ReplicaSet adds two.',
        'This gives you a simple rule to remember. **Change the template** (the image, the environment, the resources) and you get a new ReplicaSet and a rolling update. **Change only the count** and you get the same ReplicaSet with more or fewer Pods.',
      ],
      example: {
        who: 'scale to five', at: [480, 300], side: 'top', tab: 'scale', tabs: {
          scale: ['kubectl scale deployment/web --replicas=5', `deployment.apps/web scaled`],
          rs: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY\nweb-5d7b9c6f4   ${mark('5')}         5         5`],
        },
      },
      tips: [
        { kind: 'tip', text: 'Scaling by hand is fine for learning. For real traffic, a **HorizontalPodAutoscaler** changes the replica count for you based on load.' },
      ],
      scene: {
        deploy: dep('web:1.1', 5), rows: [v2(run(5), 5)], hl: ['new'],
        frames: [
          scale(3, run(3), 'replicas: 3. The ReplicaSet holds 3 Pods.'),
          scale(4, [...run(3), 'pending'], 'replicas: 4. The same ReplicaSet adds a Pod.'),
          scale(4, run(4), 'replicas: 4. Ready.'),
          scale(5, [...run(4), 'pending'], 'replicas: 5. One more.'),
          scale(5, run(5), 'replicas: 5. Ready.'),
          scale(5, run(5), 'replicas: 5. Ready.'),
          scale(3, [...run(3), 'terminating', 'terminating'], 'replicas: 3. The ReplicaSet removes two Pods.'),
          scale(3, run(3), 'Back to 3. No new ReplicaSet was ever created.'),
        ],
        frameMs: 2800,
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Deployment, ReplicaSet, Pods',
      body: [
        'A **ReplicaSet** holds a number of identical Pods and replaces any that disappear. A **Deployment** sits above it and manages ReplicaSets: a new Pod template means a new ReplicaSet and a rolling update, while only a new replica count means scaling the same one.',
        'During an update the old ReplicaSet shrinks as the new one grows, and Kubernetes only removes old Pods once new ones are ready. If the new version is broken, the rollout stops by itself and the old Pods keep serving until you roll back.',
        'Now try it yourself. Use the playground below to change the replica count, **maxSurge** and **maxUnavailable**, and watch how the update changes. Try making the new version broken, or set both limits to zero.',
      ],
      tips: [
        { kind: 'tip', text: 'When a release goes wrong, start with `kubectl rollout status`, then `kubectl get rs` to see which version is holding the Pods, then `kubectl logs` on the new Pod.' },
      ],
      playground: true,
      scene: { deploy: dep('web:1.1'), rows: [v1([], 0), v2(run(3))], hl: ['deploy', 'new'] },
    },
  ],

  practice: [
    {
      title: 'The rollout that stopped', review: 7,
      prompt: 'You pushed `web:1.2`. `kubectl rollout status` has been waiting for a long time. Read the terminal: what is happening for your **users** right now?',
      scene: withTerm(
        { deploy: dep('web:1.2'), rows: [v1(run(3)), v2(['crashing'], 1, 'web:1.2')], hl: ['old', 'new'] },
        [710, 345], 'kubectl get pods -l app=web',
        { pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS\nweb-6f9c7d8b5-4xk2p   1/1     Running\nweb-6f9c7d8b5-9tq7m   1/1     Running\nweb-6f9c7d8b5-b2n8c   1/1     Running\nweb-5d7b9c6f4-m2x9q   0/1     ${bad('CrashLoopBackOff')}`] }, 'left'),
      options: [
        { t: 'They get errors, because the new version replaced the old one', why: 'The old Pods were not removed. They are all still ready, as the terminal shows.' },
        { t: 'They are still served by the three old Pods while the rollout waits', ok: true, why: 'Right. An old Pod is only removed once a new one is ready. The crashing Pod never becomes ready, so the old version keeps serving.' },
        { t: 'The Deployment has already rolled back by itself', why: 'It does not. It marks the rollout as failed after the deadline, and rolling back is your decision.' },
        { t: 'The ReplicaSet deleted all the Pods to restart them', why: 'A ReplicaSet never does that. It only creates or deletes Pods to match the count.' },
      ],
    },
    {
      title: 'Five instead of three', review: 8,
      prompt: 'You only change `replicas` from 3 to 5 and apply the manifest. How many ReplicaSets does the Deployment own afterwards?',
      scene: withTerm(
        { deploy: dep('web:1.1', 5), rows: [v2(run(3), 5)], hl: ['new'] },
        [480, 345], 'kubectl get rs',
        { rs: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY\nweb-5d7b9c6f4   3         3         3`] }, 'top'),
      options: [
        { t: 'Two: a new one for the extra Pods', why: 'A new ReplicaSet only appears when the Pod template changes. The template did not change.' },
        { t: 'One: the same ReplicaSet now holds five Pods', ok: true, why: 'Right. Only the count changed, so the existing ReplicaSet is told to hold five Pods and adds two.' },
        { t: 'Five: one per Pod', why: 'A ReplicaSet holds many Pods. It is not one per Pod.' },
        { t: 'None: the Deployment manages the Pods directly', why: 'The Deployment never creates Pods itself. It always goes through a ReplicaSet.' },
      ],
    },
    {
      title: 'Who replaces the Pod?', review: 2,
      prompt: 'You delete one Pod of a Deployment. Seconds later a new one exists. Which controller **created** the replacement Pod?',
      scene: withTerm(
        { deploy: dep('web:1.0'), rows: [v1(['running', 'terminating', 'running', 'pending'])], hl: ['old'] },
        [480, 345], 'kubectl describe rs web-6f9c7d8b5',
        { events: ['kubectl describe rs web-6f9c7d8b5', `Events:\n  Normal  SuccessfulCreate  replicaset-controller\n          Created pod: web-6f9c7d8b5-h3v6j`] }, 'top'),
      options: [
        { t: 'The ReplicaSet controller', ok: true, why: 'Right. The event says `replicaset-controller` created the Pod. The count dropped below the wanted number, so it made a new one.' },
        { t: 'The Deployment controller', why: 'The Deployment controller manages ReplicaSets, never Pods.' },
        { t: 'The kubelet', why: 'The kubelet starts containers for Pods that exist. It does not create Pod objects.' },
        { t: 'The scheduler', why: 'The scheduler only picks a node for the new Pod afterwards. It does not create it.' },
      ],
    },
  ],
};
