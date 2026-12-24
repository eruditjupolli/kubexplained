/* Lesson 01 — Cluster anatomy.
   Source of truth: https://kubernetes.io/docs/concepts/overview/components/
   Text uses the inline markup from lib/markup.ts: **bold** *italic* `code` {good|..} {bad|..} {mark|..} {dim|..} */
import type { Bubble, StepsLesson } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const podPending = (): Bubble => ({
  at: 'np-pending', who: 'Pod web-3', side: 'right', tab: 'status', tabs: {
    status: ['kubectl describe pod web-3', `Status:  ${bad('Pending')}\nNode:    ${bad('<none>')}`],
    manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  containers:\n  - name: web\n  ${mark('nodeName: ""')}`],
    events: ['kubectl get events --field-selector involvedObject.name=web-3', dim('No resources found in default namespace.')],
  },
});

export const clusterAnatomy: StepsLesson = {
  format: 'steps',
  id: 'cluster-anatomy',
  title: 'Cluster anatomy',
  sub: 'The machines, the brain, and who does what when you ask for a Pod.',
  level: 'Beginner',
  minutes: 6,
  docs: { label: 'Kubernetes Components', url: 'https://kubernetes.io/docs/concepts/overview/components/' },

  steps: [
    {
      label: 'Machines', kind: 'CONCEPT', title: 'A cluster is a group of machines',
      text: 'Kubernetes runs your containers across several machines called **nodes**. The group that makes decisions is the **control plane**. The rest are **workers** that run your apps.',
      key: 'Control plane decides. Workers run.',
      facts: [
        "**A node is a machine.** Physical or virtual, it doesn't matter to Kubernetes.",
        '**Production clusters run several control plane nodes** so the brain survives a failure.',
        '**Learning clusters (kind, minikube)** often put the control plane and workers on one machine.',
      ],
      scene: { pods: [3, 0] },
    },
    {
      label: 'Control plane', kind: 'CONCEPT', title: 'The control plane is the brain',
      text: 'Four components live here: the `API server`, `etcd`, the `scheduler` and the `controller manager`. Together they decide what should run and where.',
      key: "Your own containers don't run here.",
      facts: [
        '**kube-apiserver** exposes the Kubernetes API. It is the front end of the control plane.',
        '**etcd** is a consistent, highly available key-value store holding all cluster data.',
        '**kube-scheduler** watches for new Pods with no node and picks one for each.',
        '**kube-controller-manager** runs the controllers, such as the node and job controllers, in one process.',
        '**cloud-controller-manager** is optional and only exists in clusters running on a cloud provider.',
      ],
      scene: { focus: ['api', 'etcd', 'sched', 'ctrl'], pods: [3, 0] },
    },
    {
      label: 'API server', kind: 'CONCEPT', title: 'Everything goes through the API server',
      text: 'You ask for a Deployment called *web* and the request lands on `kube-apiserver`. It checks who you are and validates what you sent.',
      key: 'One front door. Every other component talks through it too.',
      facts: [
        '**Everyone uses the same API.** kubectl, the scheduler and every kubelet are all API clients.',
        '**Three checks come first:** authentication (who are you), authorization (may you), then admission (is this valid).',
        '**It is stateless.** The state lives in etcd, so you can run several API servers behind a load balancer.',
      ],
      scene: {
        focus: ['user', 'api'], flows: [['user', 'api']], pods: [3, 0],
        bubbles: [{
          at: 'api', who: 'kube-apiserver', side: 'bottom', dy: 6, tab: 'logs', tabs: {
            logs: ['kubectl logs -n kube-system kube-apiserver', `POST /apis/apps/v1/deployments\n${good('201 Created')}  user=you`],
            status: ['kubectl get --raw=/readyz', good('ok')],
          },
        }],
      },
    },
    {
      label: 'etcd', kind: 'CONCEPT', title: 'etcd remembers what you asked for',
      text: 'The API server saves your request in `etcd`. This is the **desired state**: “4 copies of web should exist”. Nothing is running yet. It’s a promise written down.',
      key: "etcd is the cluster's memory.",
      facts: [
        '**It stores every object:** Deployments, Pods, Services, ConfigMaps and Secrets.',
        "**Keep a backup plan.** etcd data is the one thing Kubernetes can't recompute.",
        '**Restrict access.** It holds everything, including Secrets, so only the API server should reach it.',
      ],
      scene: {
        focus: ['user', 'api', 'etcd'], flows: [['user', 'api', 'etcd']], pods: [3, 0],
        bubbles: [{
          at: 'etcd', who: 'Deployment web', side: 'bottom', dy: 6, tab: 'manifest', tabs: {
            manifest: ['kubectl get deployment web -o yaml', `spec:\n  ${mark('replicas: 4')}\n  image: web:1.0`],
            status: ['etcdctl endpoint health', `127.0.0.1:2379 is ${good('healthy')}`],
          },
        }],
      },
    },
    {
      label: 'Controllers', kind: 'PROBLEM', title: 'A gap: wanted 4, have 3',
      text: 'The `controller manager` runs control loops. One of them compares **desired** (4 Pods) with **actual** (3) and creates the missing Pod object. It exists on paper but has **no node** yet.',
      key: 'Controllers create objects. They never start containers.',
      facts: [
        '**A control loop** watches the shared state and moves the current state toward the desired state.',
        '**Examples:** the Node controller, Job controller, EndpointSlice controller and ServiceAccount controller.',
        '**One process:** all built-in controllers are compiled into `kube-controller-manager`.',
      ],
      scene: { focus: ['ctrl', 'np'], flows: [['ctrl', 'np-pending']], newpod: 'pending', pods: [3, 1], bubbles: [podPending()] },
    },
    {
      label: 'Scheduler', kind: 'CONCEPT', title: 'The scheduler picks a node',
      text: "`kube-scheduler` looks for Pods with no node, filters out nodes that can't fit it, and picks the best one: **worker-2**. It writes that choice into the Pod and stops.",
      key: 'Scheduled is not running.',
      facts: [
        "**Filtering** removes nodes that can't run the Pod: not enough resources, taints, affinity rules.",
        '**Scoring** ranks the nodes that remain. The highest score wins, and ties are broken randomly.',
        '**No fit, no node.** The Pod stays Pending and a FailedScheduling event explains why.',
      ],
      scene: {
        focus: ['sched', 'np'], flows: [['sched', 'np-placed']], newpod: 'placed', pods: [3, 1],
        bubbles: [
          {
            at: 'sched', who: 'kube-scheduler', side: 'bottom', dy: 6, tab: 'logs', tabs: {
              logs: ['kubectl logs -n kube-system kube-scheduler', `Attempting to bind pod\n  pod="default/web-3"\n  node=${good('"worker-2"')}`],
            },
          },
          {
            at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'manifest', tabs: {
              manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  ${mark('nodeName: worker-2')}\n  containers:\n  - name: web`],
              status: ['kubectl describe pod web-3', `Status:  ${bad('Pending')}\nNode:    worker-2`],
            },
          },
        ],
      },
    },
    {
      label: 'kubelet', kind: 'CONCEPT', title: 'The kubelet makes it real',
      text: 'The `kubelet` on worker-2 sees a Pod assigned to its node. It asks the container runtime to pull the image and start the container, then reports the status back.',
      key: 'The kubelet turns a plan into a running container.',
      facts: [
        '**It only manages containers Kubernetes created.** Other containers on the machine are ignored.',
        '**It reports back.** Pod and node status flow to the API server, and it runs the health probes.',
        '**The runtime is pluggable.** containerd and CRI-O are common, and the kubelet talks to them through the CRI.',
      ],
      scene: {
        focus: ['api', 'k2', 'np'], flows: [['api', 'k2', 'np-placed']], newpod: 'running', pods: [4, 0],
        bubbles: [{
          at: 'k2', who: 'worker-2 · events', side: 'left', tab: 'events', tabs: {
            events: ['kubectl describe pod web-3', `Scheduled  assigned to worker-2\nPulling    image "web:1.0"\nCreated    container web\n${good('Started')}    container web`],
          },
        }],
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Desired state, actual state, repeat',
      text: 'You declared the state. A controller spotted the gap, the scheduler picked a node, the kubelet started the Pod. Each component does **one small job**.',
      key: 'API server = door · etcd = memory · controller = notices · scheduler = picks · kubelet = starts',
      facts: [
        '**The loop never stops.** Controllers keep comparing desired and actual state after creation too.',
        '**That is why deleted Pods come back** when a Deployment still wants them.',
      ],
      scene: { newpod: 'running', pods: [4, 0] },
    },
  ],

  practice: [
    {
      title: 'Pod stuck with no node', review: 4,
      prompt: 'A new Pod exists, but it is **Pending** and its node is `<none>`. Read the terminal: which component has **not** done its job yet?',
      scene: { newpod: 'pending', pods: [3, 1], bubbles: [podPending()] },
      options: [
        { t: 'kube-apiserver', why: 'The Pod object exists and can be read back, so the API server accepted it.' },
        { t: 'etcd', why: 'If etcd had not stored it, the Pod would not be listed at all.' },
        { t: 'kube-scheduler', ok: true, why: 'Right. A Pod with an empty `nodeName` is waiting for the scheduler to give it a node.' },
        { t: 'kubelet', why: 'A kubelet only acts on Pods assigned to its own node. This one has no node, so none has seen it.' },
      ],
    },
    {
      title: 'Assigned, but not running', review: 5,
      prompt: "The Pod has `nodeName: worker-2` but still isn't running. Scheduling is done. Where do you look next?",
      scene: {
        newpod: 'placed', pods: [3, 1],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'status', tabs: {
            status: ['kubectl describe pod web-3', `Status:  ${bad('Pending')}\nNode:    worker-2\nState:   ${bad('ContainerCreating')}`],
            manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  ${mark('nodeName: worker-2')}`],
          },
        }],
      },
      options: [
        { t: 'The scheduler again', why: 'Its output is already visible: `nodeName` is set. Scheduling is done.' },
        { t: 'The kubelet on worker-2', ok: true, why: 'Right. The kubelet on that node pulls the image and starts the containers.' },
        { t: 'etcd', why: 'The object is saved and readable. Storage is not the problem.' },
        { t: 'The kubelet on worker-1', why: "The Pod belongs to worker-2. Other nodes' kubelets ignore it." },
      ],
    },
    {
      title: 'Where does a request land?', review: 2,
      prompt: 'You create a new Deployment. Which component receives your request **first**?',
      scene: { pods: [3, 0] },
      options: [
        { t: 'etcd', why: 'Only the API server reads and writes etcd. Clients never talk to it directly.' },
        { t: 'kube-scheduler', why: 'The scheduler only deals with Pods that need a node, which come later.' },
        { t: 'kube-apiserver', ok: true, why: 'Right. It is the single front door for users and for every other component.' },
        { t: 'kubelet', why: 'Kubelets run on workers and react to Pods assigned to them. They are not the entry point.' },
      ],
    },
  ],
};
