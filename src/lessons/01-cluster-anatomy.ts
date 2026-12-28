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
      body: [
        'Kubernetes does not run your application on one computer. It spreads it across a group of machines that work as a single system, and that group is called a **cluster**. Each machine in the cluster is called a **node**. A node can be a physical server or a virtual machine, and Kubernetes treats both the same way.',
        'Nodes come in two roles. The **control plane** is the part that makes decisions: what should be running, and where. The **worker nodes** are the part that does the actual work, which means running your containers. On the diagram, the top group is the control plane and the three machines below it are workers.',
        'Real production clusters usually run several control plane nodes, so the cluster survives if one fails. On a learning setup such as kind or minikube, the control plane and the workers often share a single machine. The roles are the same either way.',
      ],
      tips: [
        { kind: 'fun', text: 'The name Kubernetes comes from the Greek word for *helmsman*, the person who steers a ship. That is why the logo is a ship\'s wheel, and why you will see it shortened to **K8s**: K, then 8 letters, then s.' },
        { kind: 'simple', text: 'A node is just a computer. A cluster is a team of computers that Kubernetes treats as one big computer.' },
      ],
      scene: { pods: [3, 0] },
    },
    {
      label: 'Control plane', kind: 'CONCEPT', title: 'The control plane is the brain',
      body: [
        'The control plane is made of a few small programs, each with one job: the **API server**, **etcd**, the **scheduler** and the **controller manager**. They are highlighted on the diagram. Together they decide what the cluster should look like and push it in that direction. Your own containers do not run here.',
        'You will meet each of them in the next steps, so here is only the short version. The API server is the front door that everything goes through. etcd is the database where the cluster remembers things. The scheduler chooses which node a new Pod goes to. The controller manager runs the loops that notice when something is missing.',
        'On clusters that run in a cloud provider there is one more, the cloud controller manager. It lets Kubernetes ask the cloud for things like load balancers and disks. A cluster on your own laptop does not have it.',
      ],
      tips: [
        { kind: 'tip', text: 'Click the highlighted boxes on the diagram in your head as you read: API server, etcd, scheduler, controller manager. You will meet each one on its own in the next steps.' },
      ],
      scene: { focus: ['api', 'etcd', 'sched', 'ctrl'], pods: [3, 0] },
    },
    {
      label: 'API server', kind: 'CONCEPT', title: 'Everything goes through the API server',
      body: [
        'Suppose you ask for a Deployment called *web*. Your request does not go to a worker node, and it does not go to the scheduler. It goes to the **API server** (`kube-apiserver`), which is the single front door of the cluster. kubectl talks to it, and so does every other component, including the scheduler and the kubelets.',
        'Before it accepts anything, the API server runs three checks in order. **Authentication** asks who you are. **Authorization** asks whether you are allowed to do this. **Admission** asks whether the request is valid and follows the cluster rules. Only a request that passes all three moves on.',
        'The API server does not keep anything for itself. It stores nothing between requests, which means you can run several of them behind a load balancer and lose one without losing data. The data lives in etcd, which is the next step.',
      ],
      example: {
        who: 'kube-apiserver', at: 'api', side: 'bottom', tab: 'logs', tabs: {
          logs: ['kubectl logs -n kube-system kube-apiserver', `POST /apis/apps/v1/deployments\n${good('201 Created')}  user=you`],
          status: ['kubectl get --raw=/readyz', good('ok')],
        },
      },
      tips: [
        { kind: 'simple', text: 'The API server is the receptionist. You never walk into the back office. You hand every request to the receptionist, who checks your badge and files it.' },
        { kind: 'tip', text: 'Press the **inspect** chip on the diagram to see what the API server logs when it accepts a request. Try the keyboard shortcut **T** as well.' },
      ],
      scene: { focus: ['user', 'api'], flows: [['user', 'api']], pods: [3, 0] },
    },
    {
      label: 'etcd', kind: 'CONCEPT', title: 'etcd remembers what you asked for',
      body: [
        'Once your request is accepted, the API server writes it into **etcd**, a small, consistent key-value database. What it stores is the **desired state**: for example, *4 copies of web should exist*. At this moment nothing is running yet. The request is a promise written down, and the rest of the cluster will work to keep it.',
        'etcd holds every object in the cluster: Deployments, Pods, Services, ConfigMaps and Secrets. It is the one part Kubernetes cannot rebuild by itself. If you lose etcd with no backup, you lose the cluster\'s memory of what it was supposed to run, so real clusters back it up regularly.',
        'Only the API server should be able to reach etcd. It contains everything, Secrets included, so access to etcd is effectively access to the whole cluster.',
      ],
      example: {
        who: 'Deployment web, as stored', at: 'etcd', side: 'bottom', tab: 'manifest', tabs: {
          manifest: ['kubectl get deployment web -o yaml', `spec:\n  ${mark('replicas: 4')}\n  image: web:1.0`],
          status: ['etcdctl endpoint health', `127.0.0.1:2379 is ${good('healthy')}`],
        },
      },
      tips: [
        { kind: 'fun', text: 'The name comes from the Unix folder `/etc`, where config files live, plus the letter *d* for *distributed*. It is a database for configuration that many machines agree on.' },
        { kind: 'tip', text: 'Back up etcd. It is the one thing in the cluster you cannot recreate from the other components.' },
      ],
      scene: { focus: ['user', 'api', 'etcd'], flows: [['user', 'api', 'etcd']], pods: [3, 0] },
    },
    {
      label: 'Controllers', kind: 'PROBLEM', title: 'A gap: wanted 4, have 3',
      body: [
        'Now the cluster has a wish, but it does not yet match reality: the desired state says 4 Pods, and only 3 are running. A **controller** inside the controller manager spots that difference. A controller is a loop that keeps comparing what you want with what exists, and acts whenever they differ.',
        'Here the controller does one small thing: it creates the missing Pod **object**. It does not start any container, and it does not choose a machine. The new Pod exists only as a record, and it is shown on the diagram as pending, because it does not belong to a node yet.',
        'The controller manager bundles many such loops in one process. Some you will see later in the course: the Deployment, ReplicaSet, Job and Node controllers. Each one watches one kind of object and keeps it in the shape you asked for.',
      ],
      example: {
        who: 'Pod web-3', at: 'np-pending', side: 'right', tab: 'status', tabs: {
          status: ['kubectl describe pod web-3', `Status:  ${bad('Pending')}\nNode:    ${bad('<none>')}`],
          manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  containers:\n  - name: web\n  ${mark('nodeName: ""')}`],
        },
      },
      tips: [
        { kind: 'simple', text: 'A controller is a thermostat for your cluster. You set the temperature once, and it keeps checking and correcting, forever.' },
      ],
      scene: { focus: ['ctrl', 'np'], flows: [['ctrl', 'np-pending']], newpod: 'pending', pods: [3, 1] },
    },
    {
      label: 'Scheduler', kind: 'CONCEPT', title: 'The scheduler picks a node',
      body: [
        'The new Pod has no node, so the **scheduler** (`kube-scheduler`) picks it up. It works in two phases. First it **filters**: it removes every node that cannot run the Pod, for example because it lacks free memory or has a rule that repels this Pod. Then it **scores** the nodes that are left and chooses the best one. Here that is *worker-2*.',
        'The scheduler\'s whole output is one value: it writes the chosen node name into the Pod and stops. It does not talk to the node and does not start anything. That is why *scheduled* and *running* are different things, and the Pod on the diagram is still not running.',
        'If no node passes the filter, the Pod stays **Pending** and an event called `FailedScheduling` explains why. Reading that event is the first thing to do when a Pod never starts.',
      ],
      example: {
        who: 'kube-scheduler', at: 'np-placed', side: 'right', tab: 'logs', tabs: {
          logs: ['kubectl logs -n kube-system kube-scheduler', `Attempting to bind pod\n  pod="default/web-3"\n  node=${good('"worker-2"')}`],
          pod: ['kubectl get pod web-3 -o yaml', `spec:\n  ${mark('nodeName: worker-2')}\n  containers:\n  - name: web`],
        },
      },
      tips: [
        { kind: 'tip', text: 'A Pod that stays **Pending** with no node usually means the scheduler found no node that fits. Check the `FailedScheduling` event first.' },
      ],
      scene: { focus: ['sched', 'np'], flows: [['sched', 'np-placed']], newpod: 'placed', pods: [3, 1] },
    },
    {
      label: 'kubelet', kind: 'CONCEPT', title: 'The kubelet makes it real',
      body: [
        'Every worker node runs a small agent called the **kubelet**. It watches the API server for Pods assigned to its own node. When it sees one, it asks the **container runtime**, such as containerd, to download the image and start the containers. This is the first moment anything actually runs.',
        'The kubelet then keeps reporting back. It sends the Pod\'s status to the API server and runs health checks on the containers. It only manages containers that Kubernetes started, and it ignores anything else on the machine.',
        'Notice what each component did to get here: one wrote the wish, one noticed the gap, one chose a node, and one started the container. None of them needed to know how the others work. They only read and write objects through the API server.',
      ],
      example: {
        who: 'worker-2 events', at: 'k2', side: 'left', tab: 'events', tabs: {
          events: ['kubectl describe pod web-3', `Scheduled  assigned to worker-2\nPulling    image "web:1.0"\nCreated    container web\n${good('Started')}    container web`],
        },
      },
      tips: [
        { kind: 'fun', text: 'The kubelet does not need Docker. It talks to any runtime that speaks the Container Runtime Interface, such as containerd or CRI-O. Kubernetes dropped its built-in Docker support in version 1.24.' },
      ],
      scene: { focus: ['api', 'k2', 'np'], flows: [['api', 'k2', 'np-placed']], newpod: 'running', pods: [4, 0] },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Desired state, actual state, repeat',
      body: [
        'You declared what you wanted. The API server accepted it and etcd stored it. A controller found the gap between wanted and actual, the scheduler assigned a node, and the kubelet started the container. Each component did one small job.',
        'The loop does not stop when the Pod starts. Controllers keep comparing the desired state with reality, and that is why a deleted Pod comes back when a Deployment still wants it. Remember the chain when something is wrong: no Pod object, no node, or no running container each point to a different component.',
      ],
      tips: [
        { kind: 'tip', text: 'When something is wrong, ask *which of the five jobs did not happen?* No Pod object points to the controllers. A Pod with no node points to the scheduler. A Pod with a node that is not running points to the kubelet.' },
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
