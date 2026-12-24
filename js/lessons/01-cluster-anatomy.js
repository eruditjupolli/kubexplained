/* Lesson 01 — Cluster anatomy.
   Source of truth: https://kubernetes.io/docs/concepts/overview/components/
   A lesson is plain data: steps (Learn) + questions (Practice).
   Bubble tab value = [command, output]. Output may use <mark>, .good, .bad, .k */
const MARK = t => `<mark>${t}</mark>`;
const BAD = t => `<span class="bad">${t}</span>`;
const GOOD = t => `<span class="good">${t}</span>`;
const DIM = t => `<span class="k">${t}</span>`;

const podPending = (at) => ({
  at, who: 'Pod web-3', side: 'right', tab: 'status', tabs: {
    status: ['kubectl describe pod web-3', `Status:  ${BAD('Pending')}\nNode:    ${BAD('&lt;none&gt;')}`],
    manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  containers:\n  - name: web\n  ${MARK('nodeName: ""')}`],
    events: ['kubectl get events --field-selector involvedObject.name=web-3', DIM('No resources found in default namespace.')],
  },
});

(window.LESSONS = window.LESSONS || []).push({
  id: 'cluster-anatomy',
  title: 'Cluster anatomy',
  sub: 'The machines, the brain, and who does what when you ask for a Pod.',
  level: 'Beginner', minutes: 6,
  docs: { label: 'Kubernetes Components', url: 'https://kubernetes.io/docs/concepts/overview/components/' },

  steps: [
    {
      label: 'Machines', kind: 'CONCEPT', title: 'A cluster is a group of machines',
      text: 'Kubernetes runs your containers across several machines called <b>nodes</b>. The group that makes decisions is the <b>control plane</b>. The rest are <b>workers</b> that run your apps.',
      key: 'Control plane decides. Workers run.',
      facts: [
        "<b>A node is a machine.</b> Physical or virtual, it doesn't matter to Kubernetes.",
        "<b>Production clusters run several control plane nodes</b> so the brain survives a failure.",
        "<b>Learning clusters (kind, minikube)</b> often put the control plane and workers on one machine.",
      ],
      scene: { pods: [3, 0] },
    },
    {
      label: 'Control plane', kind: 'CONCEPT', title: 'The control plane is the brain',
      text: 'Four components live here: the <code>API server</code>, <code>etcd</code>, the <code>scheduler</code> and the <code>controller manager</code>. Together they decide what should run and where.',
      key: 'Your own containers don\'t run here.',
      facts: [
        "<b>kube-apiserver</b> exposes the Kubernetes API. It is the front end of the control plane.",
        "<b>etcd</b> is a consistent, highly available key-value store holding all cluster data.",
        "<b>kube-scheduler</b> watches for new Pods with no node and picks one for each.",
        "<b>kube-controller-manager</b> runs the controllers, such as the node and job controllers, in one process.",
        "<b>cloud-controller-manager</b> is optional and only exists in clusters running on a cloud provider.",
      ],
      scene: { focus: ['api', 'etcd', 'sched', 'ctrl'], pods: [3, 0] },
    },
    {
      label: 'API server', kind: 'CONCEPT', title: 'Everything goes through the API server',
      text: 'You ask for a Deployment called <i>web</i> and the request lands on <code>kube-apiserver</code>. It checks who you are and validates what you sent.',
      key: 'One front door. Every other component talks through it too.',
      facts: [
        "<b>Everyone uses the same API.</b> kubectl, the scheduler and every kubelet are all API clients.",
        "<b>Three checks come first:</b> authentication (who are you), authorization (may you), then admission (is this valid).",
        "<b>It is stateless.</b> The state lives in etcd, so you can run several API servers behind a load balancer.",
      ],
      scene: {
        focus: ['user', 'api'], flows: [['user', 'api']], pods: [3, 0],
        bubbles: [{
          at: 'api', who: 'kube-apiserver', side: 'bottom', dy: 6, tab: 'logs', tabs: {
            logs: ['kubectl logs -n kube-system kube-apiserver', `POST /apis/apps/v1/deployments\n${GOOD('201 Created')}  user=you`],
            status: ['kubectl get --raw=/readyz', GOOD('ok')],
          },
        }],
      },
    },
    {
      label: 'etcd', kind: 'CONCEPT', title: 'etcd remembers what you asked for',
      text: 'The API server saves your request in <code>etcd</code>. This is the <b>desired state</b>: "4 copies of web should exist". Nothing is running yet. It\'s a promise written down.',
      key: 'etcd is the cluster\'s memory.',
      facts: [
        "<b>It stores every object:</b> Deployments, Pods, Services, ConfigMaps and Secrets.",
        "<b>Keep a backup plan.</b> etcd data is the one thing Kubernetes can't recompute.",
        "<b>Restrict access.</b> It holds everything, including Secrets, so only the API server should reach it.",
      ],
      scene: {
        focus: ['user', 'api', 'etcd'], flows: [['user', 'api', 'etcd']], pods: [3, 0],
        bubbles: [{
          at: 'etcd', who: 'Deployment web', side: 'bottom', dy: 6, tab: 'manifest', tabs: {
            manifest: ['kubectl get deployment web -o yaml', `spec:\n  ${MARK('replicas: 4')}\n  image: web:1.0`],
            status: ['etcdctl endpoint health', `127.0.0.1:2379 is ${GOOD('healthy')}`],
          },
        }],
      },
    },
    {
      label: 'Controllers', kind: 'PROBLEM', title: 'A gap: wanted 4, have 3',
      text: 'The <code>controller manager</code> runs control loops. One of them compares <b>desired</b> (4 Pods) with <b>actual</b> (3) and creates the missing Pod object. It exists on paper but has <b>no node</b> yet.',
      key: 'Controllers create objects. They never start containers.',
      facts: [
        "<b>A control loop</b> watches the shared state and moves the current state toward the desired state.",
        "<b>Examples:</b> the Node controller, Job controller, EndpointSlice controller and ServiceAccount controller.",
        "<b>One process:</b> all built-in controllers are compiled into <code>kube-controller-manager</code>.",
      ],
      scene: { focus: ['ctrl', 'np'], flows: [['ctrl', 'np-pending']], newpod: 'pending', pods: [3, 1], bubbles: [podPending('np-pending')] },
    },
    {
      label: 'Scheduler', kind: 'CONCEPT', title: 'The scheduler picks a node',
      text: '<code>kube-scheduler</code> looks for Pods with no node, filters out nodes that can\'t fit it, and picks the best one: <b>worker-2</b>. It writes that choice into the Pod and stops.',
      key: 'Scheduled is not running.',
      facts: [
        "<b>Filtering</b> removes nodes that can't run the Pod: not enough resources, taints, affinity rules.",
        "<b>Scoring</b> ranks the nodes that remain. The highest score wins, and ties are broken randomly.",
        "<b>No fit, no node.</b> The Pod stays Pending and a FailedScheduling event explains why.",
      ],
      scene: {
        focus: ['sched', 'np'], flows: [['sched', 'np-placed']], newpod: 'placed', pods: [3, 1],
        bubbles: [
          {
            at: 'sched', who: 'kube-scheduler', side: 'bottom', dy: 6, tab: 'logs', tabs: {
              logs: ['kubectl logs -n kube-system kube-scheduler', `Attempting to bind pod\n  pod="default/web-3"\n  node=${GOOD('"worker-2"')}`],
            },
          },
          {
            at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'manifest', tabs: {
              manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  ${MARK('nodeName: worker-2')}\n  containers:\n  - name: web`],
              status: ['kubectl describe pod web-3', `Status:  ${BAD('Pending')}\nNode:    worker-2`],
            },
          },
        ],
      },
    },
    {
      label: 'kubelet', kind: 'CONCEPT', title: 'The kubelet makes it real',
      text: 'The <code>kubelet</code> on worker-2 sees a Pod assigned to its node. It asks the container runtime to pull the image and start the container, then reports the status back.',
      key: 'The kubelet turns a plan into a running container.',
      facts: [
        "<b>It only manages containers Kubernetes created.</b> Other containers on the machine are ignored.",
        "<b>It reports back.</b> Pod and node status flow to the API server, and it runs the health probes.",
        "<b>The runtime is pluggable.</b> containerd and CRI-O are common, and the kubelet talks to them through the CRI.",
      ],
      scene: {
        focus: ['api', 'k2', 'np'], flows: [['api', 'k2', 'np-placed']], newpod: 'running', pods: [4, 0],
        bubbles: [
          {
            at: 'k2', who: 'worker-2 · events', side: 'left', dy: 0, tab: 'events', tabs: {
              events: ['kubectl describe pod web-3', `Scheduled  assigned to worker-2\nPulling    image "web:1.0"\nCreated    container web\n${GOOD('Started')}    container web`],
            },
          },
        ],
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Desired state, actual state, repeat',
      text: 'You declared the state. A controller spotted the gap, the scheduler picked a node, the kubelet started the Pod. Each component does <b>one small job</b>.',
      key: 'API server = door · etcd = memory · controller = notices · scheduler = picks · kubelet = starts',
      facts: [
        "<b>The loop never stops.</b> Controllers keep comparing desired and actual state after creation too.",
        "<b>That is why deleted Pods come back</b> when a Deployment still wants them.",
      ],
      scene: { newpod: 'running', pods: [4, 0] },
    },
  ],

  practice: [
    {
      title: 'Pod stuck with no node', review: 4,
      prompt: 'A new Pod exists, but it is <b>Pending</b> and its node is <code>&lt;none&gt;</code>. Read the terminal: which component has <b>not</b> done its job yet?',
      scene: { newpod: 'pending', pods: [3, 1], bubbles: [podPending('np-pending')] },
      options: [
        { t: 'kube-apiserver', why: 'The Pod object exists and can be read back, so the API server accepted it.' },
        { t: 'etcd', why: 'If etcd had not stored it, the Pod would not be listed at all.' },
        { t: 'kube-scheduler', ok: true, why: 'Right. A Pod with an empty <code>nodeName</code> is waiting for the scheduler to give it a node.' },
        { t: 'kubelet', why: 'A kubelet only acts on Pods assigned to its own node. This one has no node, so none has seen it.' },
      ],
    },
    {
      title: 'Assigned, but not running', review: 5,
      prompt: 'The Pod has <code>nodeName: worker-2</code> but still isn\'t running. Scheduling is done. Where do you look next?',
      scene: {
        newpod: 'placed', pods: [3, 1],
        bubbles: [{
          at: 'np-placed', who: 'Pod web-3', side: 'right', dy: 10, tab: 'status', tabs: {
            status: ['kubectl describe pod web-3', `Status:  ${BAD('Pending')}\nNode:    worker-2\nState:   ${BAD('ContainerCreating')}`],
            manifest: ['kubectl get pod web-3 -o yaml', `spec:\n  ${MARK('nodeName: worker-2')}`],
          },
        }],
      },
      options: [
        { t: 'The scheduler again', why: 'Its output is already visible: <code>nodeName</code> is set. Scheduling is done.' },
        { t: 'The kubelet on worker-2', ok: true, why: 'Right. The kubelet on that node pulls the image and starts the containers.' },
        { t: 'etcd', why: 'The object is saved and readable. Storage is not the problem.' },
        { t: 'The kubelet on worker-1', why: 'The Pod belongs to worker-2. Other nodes\' kubelets ignore it.' },
      ],
    },
    {
      title: 'Where does a request land?', review: 2,
      prompt: 'You create a new Deployment. Which component receives your request <b>first</b>?',
      scene: { pods: [3, 0] },
      options: [
        { t: 'etcd', why: 'Only the API server reads and writes etcd. Clients never talk to it directly.' },
        { t: 'kube-scheduler', why: 'The scheduler only deals with Pods that need a node, which come later.' },
        { t: 'kube-apiserver', ok: true, why: 'Right. It is the single front door for users and for every other component.' },
        { t: 'kubelet', why: 'Kubelets run on workers and react to Pods assigned to them. They are not the entry point.' },
      ],
    },
  ],
});
