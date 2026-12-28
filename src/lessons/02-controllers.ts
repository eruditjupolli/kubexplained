/* Lesson 02 — Controllers (explorer format).
   Sources: https://kubernetes.io/docs/concepts/architecture/controller/
            https://kubernetes.io/docs/concepts/overview/components/#kube-controller-manager */
import type { ExplorerLesson } from '../lib/types';

const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

export const controllers: ExplorerLesson = {
  format: 'explorer',
  id: 'controllers',
  title: 'Controllers',
  sub: 'The loops inside the controller manager that keep reality matching your request.',
  level: 'Beginner',
  minutes: 8,
  docs: { label: 'Kubernetes Controllers', url: 'https://kubernetes.io/docs/concepts/architecture/controller/' },
  frame: 'KUBE-CONTROLLER-MANAGER',

  intro: {
    title: 'Loops that fix drift',
    body: [
      'Think of a thermostat. You set a target temperature, and the thermostat keeps measuring the room: too cold, it turns the heating on, warm enough, it turns it off. It does not run once and stop. It never stops checking. A **controller** in Kubernetes works the same way. You set the desired state, and the controller keeps measuring reality and acts until the two match.',
      'Every controller follows the same loop: **watch** the objects it cares about, **compare** what you asked for with what exists, and **act** to close the difference. It acts only through the API server, by creating, changing or deleting objects. It does not reach into machines directly.',
      'The boxes in the diagram are not the objects themselves. Each box is the **controller** that looks after one kind of object, and the name tells you which. For example, the Deployment controller looks after Deployments. All of them are compiled into one program, `kube-controller-manager`, which is the frame around them.',
      'Controllers also hand work to each other. Click through them in order: the Deployment controller creates ReplicaSets, and the ReplicaSet controller creates Pods. Nobody coordinates the chain. Each one just reacts to the objects it watches.',
    ],
  },

  links: [{ from: 'deployment', to: 'replicaset', label: 'creates' }],

  items: [
    {
      id: 'deployment', label: 'Deployment Cont.', name: 'Deployment controller', icon: 'deploy', x: 135, y: 310,
      kicker: 'Controller 1',
      watches: 'Deployments', acts: 'ReplicaSets',
      body: [
        'A **Deployment** is the object you normally write. It says: run this container image, and keep this many copies of it. The Deployment controller reads that wish and makes sure the right **ReplicaSets** exist to carry it out. It does not create Pods itself. It creates ReplicaSets and leaves the Pods to the next controller.',
        'This design is what makes updates safe. When you change the image, the controller creates a **new ReplicaSet** for the new version and slowly scales it up while it scales the old one down. That is a rolling update, and users keep getting answers while it happens.',
        'The old ReplicaSets are kept around, 10 by default, which is controlled by `revisionHistoryLimit`. If the new version is broken, a rollback only needs to scale an old ReplicaSet back up, which is quick.',
      ],
      tips: [
        { kind: 'tip', text: 'To roll back a bad release, run `kubectl rollout undo deployment/web`. It simply scales an old ReplicaSet back up.' },
        { kind: 'simple', text: 'The Deployment controller is the project manager. It does not do the work, it hires ReplicaSets to do it.' },
      ],
      example: {
        who: 'Deployment controller', tab: 'replicasets', tabs: {
          replicasets: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY   AGE\nweb-6f9c7d8b5   4         4         4       3m`],
          rollout: ['kubectl rollout status deployment/web', good('deployment "web" successfully rolled out')],
          events: ['kubectl events --for deployment/web', `LAST SEEN  TYPE    REASON             OBJECT          MESSAGE\n3m         Normal  ScalingReplicaSet  Deployment/web  Scaled up replica set web-6f9c7d8b5 from 0 to 4`],
        },
      },
    },
    {
      id: 'replicaset', label: 'ReplicaSet Cont.', name: 'ReplicaSet controller', icon: 'replicaset', x: 275, y: 310,
      kicker: 'Controller 2',
      watches: 'ReplicaSets, Pods', acts: 'Pods',
      body: [
        'A **ReplicaSet** says: there must always be this many Pods that match this label. The ReplicaSet controller counts the matching Pods and compares the count to the number in the ReplicaSet. If there are too few, it creates a Pod. If there are too many, it deletes one. That is all it does, and it does it all day.',
        'This is the reason a deleted Pod comes back. When a Pod is removed, the count drops below the wanted number, and the controller creates a replacement. The replacement is a **new** Pod with a new name, not the old one revived.',
        'Pods are matched by **label**, not by name, so the controller manages any Pod that carries the right labels. You will rarely write a ReplicaSet by hand. The Deployment controller creates and updates them for you.',
      ],
      tips: [
        { kind: 'fun', text: 'Try it on a real cluster: delete a Pod that belongs to a Deployment and watch a replacement appear within seconds. That is this controller working.' },
        { kind: 'simple', text: 'It counts heads. Too few Pods, make one. Too many, remove one.' },
      ],
      example: {
        who: 'ReplicaSet controller', tab: 'pods', tabs: {
          pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     Running   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     Running   0          3m\n${dim('… 2 more')}`],
          events: ['kubectl describe rs web-6f9c7d8b5', `Events:\n  Normal  SuccessfulCreate  replicaset-controller  Created pod: web-6f9c7d8b5-4xk2p`],
          heal: ['kubectl delete pod web-6f9c7d8b5-4xk2p', `pod "web-6f9c7d8b5-4xk2p" deleted\n${dim('# seconds later, a replacement is Running')}`],
        },
      },
    },
    {
      id: 'job', label: 'Job Cont.', name: 'Job controller', icon: 'job', x: 415, y: 310,
      kicker: 'Controller 3',
      watches: 'Jobs', acts: 'Pods',
      body: [
        'Not everything should run forever. A **Job** describes a task that has an end: process a report, run a database migration, send a batch of emails. The Job controller creates Pods to do the work and then counts how many of them finished **successfully**.',
        'The Job is done when enough Pods have succeeded, not when they have started. If a Pod fails, the controller starts another one, until a limit called `backoffLimit` is reached (6 by default). After that, the Job is marked as failed.',
        'This is the main difference from a Deployment. A Deployment expects its Pods to keep running and replaces any that exit. A Job expects its Pods to exit, and exiting with success is the goal.',
      ],
      tips: [
        { kind: 'tip', text: 'Need a Job to run on a schedule? That is a **CronJob**, which creates a Job at each tick.' },
      ],
      example: {
        who: 'Job controller', tab: 'status', tabs: {
          status: ['kubectl get job report', `NAME     STATUS     COMPLETIONS   DURATION   AGE\nreport   ${good('Complete')}   1/1           8s         20s`],
          events: ['kubectl describe job report', `Events:\n  Normal  SuccessfulCreate  job-controller  Created pod: report-x7k2p\n  Normal  Completed         job-controller  Job completed`],
        },
      },
    },
    {
      id: 'node', label: 'Node Cont.', name: 'Node controller', icon: 'node', x: 555, y: 310,
      kicker: 'Controller 4',
      watches: 'Nodes', acts: 'Node status, Pods',
      body: [
        'Machines fail, and Kubernetes has to notice. Each kubelet sends a regular heartbeat to say its node is alive. The **Node controller** watches for those heartbeats. If a node goes silent, the controller changes its Ready condition to `Unknown` and adds a taint that marks the node as unreachable.',
        'It does not panic on the first missed beat. Pods tolerate an unreachable node for 300 seconds by default, so a short network problem does not move your workload around. Only when the node stays silent are its Pods evicted.',
        'That is where the earlier controllers take over. The Pods on the lost node are gone, so their ReplicaSet sees a gap and creates new ones, and the scheduler places them on healthy nodes. This chain is what people mean by self-healing.',
      ],
      tips: [
        { kind: 'fun', text: 'The 300-second wait is deliberate. Most node problems are short network blips, and moving every Pod each time would cause more harm than the blip.' },
      ],
      example: {
        who: 'Node controller', tab: 'nodes', tabs: {
          nodes: ['kubectl get nodes', `NAME       STATUS     ROLES    AGE   VERSION\nworker-1   Ready      <none>   12d   v1.34.0\nworker-2   ${bad('NotReady')}   <none>   12d   v1.34.0`],
          conditions: ['kubectl describe node worker-2', `Conditions:\n  Ready   ${bad('Unknown')}   Kubelet stopped posting node status.\nTaints:\n  node.kubernetes.io/unreachable:NoExecute`],
        },
      },
    },
    {
      id: 'endpointslice', label: 'EndpointSlice Cont.', name: 'EndpointSlice controller', icon: 'endpoints', x: 695, y: 310,
      kicker: 'Controller 5',
      watches: 'Services, Pods', acts: 'EndpointSlices',
      body: [
        'A **Service** gives a group of Pods one stable name, but a name alone does not say where to send traffic. The answer is a list of the Pods that currently stand behind the Service, and that list is stored in **EndpointSlice** objects. The EndpointSlice controller creates and updates them.',
        'It rebuilds the list as Pods come and go. A new Pod is added once it exists, and a Pod that fails its readiness check is marked **not ready**, so traffic stops going to it. A big Service is split into several slices of up to 100 endpoints each, which keeps updates small.',
        'The component that actually routes the traffic, `kube-proxy`, reads these slices on every node. So the chain is: Pods change, the EndpointSlice controller updates the slice, and kube-proxy changes where traffic goes.',
      ],
      tips: [
        { kind: 'simple', text: 'A Service is a phone number. The EndpointSlice is the list of people currently picking up that phone.' },
      ],
      example: {
        who: 'EndpointSlice controller', tab: 'slices', tabs: {
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ADDRESSTYPE   PORTS   ENDPOINTS                       AGE\nweb-x7k2p   IPv4          8080    10.1.0.4,10.1.1.7 + 2 more...   5m`],
          detail: ['kubectl describe endpointslice web-x7k2p', `Endpoints:\n  - Addresses:  10.1.0.4\n    Conditions:\n      Ready:    ${good('true')}\n    NodeName:   worker-1`],
        },
      },
    },
    {
      id: 'serviceaccount', label: 'ServiceAccount Cont.', name: 'ServiceAccount controller', icon: 'sa', x: 835, y: 310,
      kicker: 'Controller 6',
      watches: 'Namespaces', acts: 'ServiceAccounts',
      body: [
        'A program running in a Pod sometimes needs to talk to the Kubernetes API, for example to list other Pods. To do that it needs an identity, and in Kubernetes that identity is a **ServiceAccount**. It identifies Pods, not people.',
        'The ServiceAccount controller makes sure every namespace has a ServiceAccount called `default`. Create a new namespace, and a moment later the account is there. Pods use it automatically unless you name a different one.',
        'Having an identity does not mean having permissions. What an account is allowed to do is decided separately, with RBAC rules. Give each workload only what it needs, since anything running inside the Pod can use the account.',
      ],
      tips: [
        { kind: 'tip', text: 'Most apps never call the Kubernetes API. If yours does not, you can turn off the automatic token with `automountServiceAccountToken: false`.' },
      ],
      example: {
        who: 'ServiceAccount controller', tab: 'namespace', tabs: {
          namespace: ['kubectl create namespace team-a && kubectl get sa -n team-a', `namespace/team-a created\nNAME      SECRETS   AGE\ndefault   0         2s`],
          pod: ['kubectl get pod web-1 -o jsonpath={.spec.serviceAccountName}', 'default'],
        },
      },
    },
  ],
};
