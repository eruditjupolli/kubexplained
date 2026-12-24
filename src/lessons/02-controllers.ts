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
  minutes: 7,
  docs: { label: 'Kubernetes Controllers', url: 'https://kubernetes.io/docs/concepts/architecture/controller/' },
  frame: 'KUBE-CONTROLLER-MANAGER',

  intro: {
    title: 'Loops that fix drift',
    text: '`kube-controller-manager` runs many controllers in one process. Each one watches a kind of object through the API server, then acts until reality matches what you asked for.',
    key: 'Watch → compare → act. Forever.',
    facts: [
      '**Each controller has one job** and talks to the cluster only through the API server.',
      '**Click a controller** to see what it watches, what it acts on, and what that looks like in a terminal.',
      '**Chains form naturally:** the Deployment controller creates ReplicaSets, and the ReplicaSet controller creates Pods.',
    ],
  },

  links: [{ from: 'deployment', to: 'replicaset', label: 'creates' }],

  items: [
    {
      id: 'deployment', label: 'Deployment', icon: 'deploy', x: 135, y: 240,
      kicker: 'Controller 1',
      watches: 'Deployments', acts: 'ReplicaSets',
      summary: "Makes sure the right ReplicaSets exist to match each Deployment's Pod template and replica count.",
      key: 'You edit a Deployment. This controller creates and scales ReplicaSets to match.',
      facts: [
        '**Rolling updates** work by creating a new ReplicaSet and scaling it up while the old one scales down.',
        '**Rollbacks are cheap.** Old ReplicaSets are kept (10 by default, set by `revisionHistoryLimit`) so one can be scaled back up.',
        '**It never creates Pods itself.** That is the ReplicaSet controller\'s job.',
      ],
      terminal: {
        who: 'Deployment controller', tab: 'replicasets', tabs: {
          replicasets: ['kubectl get rs', `NAME            DESIRED   CURRENT   READY   AGE\nweb-6f9c7d8b5   4         4         4       3m`],
          rollout: ['kubectl rollout status deployment/web', good('deployment "web" successfully rolled out')],
          events: ['kubectl events --for deployment/web', `LAST SEEN  TYPE    REASON             OBJECT          MESSAGE\n3m         Normal  ScalingReplicaSet  Deployment/web  Scaled up replica set web-6f9c7d8b5 from 0 to 4`],
        },
      },
    },
    {
      id: 'replicaset', label: 'ReplicaSet', icon: 'replicaset', x: 275, y: 240,
      kicker: 'Controller 2',
      watches: 'ReplicaSets, Pods', acts: 'Pods',
      summary: "Makes sure the number of Pods matching a ReplicaSet's selector equals its replica count, creating or deleting Pods as needed.",
      key: 'Too few Pods? Create one. Too many? Delete one.',
      facts: [
        '**This is why deleted Pods come back.** The count dropped, so a replacement is created.',
        '**Pods are matched by label selector**, not by name.',
        "**You rarely create ReplicaSets yourself.** A Deployment manages them for you.",
      ],
      terminal: {
        who: 'ReplicaSet controller', tab: 'pods', tabs: {
          pods: ['kubectl get pods -l app=web', `NAME                  READY   STATUS    RESTARTS   AGE\nweb-6f9c7d8b5-4xk2p   1/1     Running   0          3m\nweb-6f9c7d8b5-9tq7m   1/1     Running   0          3m\n${dim('… 2 more')}`],
          events: ['kubectl describe rs web-6f9c7d8b5', `Events:\n  Normal  SuccessfulCreate  replicaset-controller  Created pod: web-6f9c7d8b5-4xk2p`],
          heal: ['kubectl delete pod web-6f9c7d8b5-4xk2p', `pod "web-6f9c7d8b5-4xk2p" deleted\n${dim('# seconds later, a replacement is Running')}`],
        },
      },
    },
    {
      id: 'job', label: 'Job', icon: 'job', x: 415, y: 240,
      kicker: 'Controller 3',
      watches: 'Jobs', acts: 'Pods',
      summary: 'Creates Pods to do a piece of work and counts how many finished successfully.',
      key: 'A Job is done when enough Pods succeed, not when they start.',
      facts: [
        '**Run to completion.** Unlike a Deployment, a Job\'s Pods are expected to exit.',
        '**Failed Pods are retried** until `backoffLimit` is reached (6 by default).',
        '**Parallelism and completions** let a Job run many Pods at once or one after another.',
      ],
      terminal: {
        who: 'Job controller', tab: 'status', tabs: {
          status: ['kubectl get job report', `NAME     STATUS     COMPLETIONS   DURATION   AGE\nreport   ${good('Complete')}   1/1           8s         20s`],
          events: ['kubectl describe job report', `Events:\n  Normal  SuccessfulCreate  job-controller  Created pod: report-x7k2p\n  Normal  Completed         job-controller  Job completed`],
        },
      },
    },
    {
      id: 'node', label: 'Node', icon: 'node', x: 555, y: 240,
      kicker: 'Controller 4',
      watches: 'Nodes', acts: 'Node status, Pods',
      summary: 'Notices when a node stops reporting in, updates its status, and gets Pods moving off nodes that stay unreachable.',
      key: 'A silent node is marked Unknown, tainted, and its Pods are evicted.',
      facts: [
        '**Kubelets send heartbeats.** When they stop, the node\'s Ready condition becomes `Unknown`.',
        '**A delay is built in.** Pods tolerate an unreachable node for 300 seconds by default, so a brief blip is not an eviction.',
        '**Evicted Pods are recreated elsewhere** by their ReplicaSet. That is the self-healing from the first lesson.',
      ],
      terminal: {
        who: 'Node controller', tab: 'nodes', tabs: {
          nodes: ['kubectl get nodes', `NAME       STATUS     ROLES    AGE   VERSION\nworker-1   Ready      <none>   12d   v1.34.0\nworker-2   ${bad('NotReady')}   <none>   12d   v1.34.0`],
          conditions: ['kubectl describe node worker-2', `Conditions:\n  Ready   ${bad('Unknown')}   Kubelet stopped posting node status.\nTaints:\n  node.kubernetes.io/unreachable:NoExecute`],
        },
      },
    },
    {
      id: 'endpointslice', label: 'EndpointSlice', icon: 'endpoints', x: 695, y: 240,
      kicker: 'Controller 5',
      watches: 'Services, Pods', acts: 'EndpointSlices',
      summary: 'Keeps EndpointSlice objects up to date so every Service knows which Pods currently stand behind it.',
      key: 'A Service is only a name. EndpointSlices say which Pods answer to it.',
      facts: [
        '**Only ready Pods receive traffic.** A Pod failing its readiness check is marked not ready in the slice.',
        '**It replaces the older Endpoints API** and splits big Services into slices of up to 100 endpoints.',
        '**kube-proxy reads these slices** to decide where to send traffic.',
      ],
      terminal: {
        who: 'EndpointSlice controller', tab: 'slices', tabs: {
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ADDRESSTYPE   PORTS   ENDPOINTS                       AGE\nweb-x7k2p   IPv4          8080    10.1.0.4,10.1.1.7 + 2 more...   5m`],
          detail: ['kubectl describe endpointslice web-x7k2p', `Endpoints:\n  - Addresses:  10.1.0.4\n    Conditions:\n      Ready:    ${good('true')}\n    NodeName:   worker-1`],
        },
      },
    },
    {
      id: 'serviceaccount', label: 'ServiceAccount', icon: 'sa', x: 835, y: 240,
      kicker: 'Controller 6',
      watches: 'Namespaces', acts: 'ServiceAccounts',
      summary: 'Creates a `default` ServiceAccount in every new namespace, so Pods always have an identity to run as.',
      key: 'Create a namespace and a default ServiceAccount appears.',
      facts: [
        '**Pods use it automatically** unless you name a different ServiceAccount.',
        '**It is an identity for Pods** talking to the API server, not for people.',
        '**Grant it only what it needs** with RBAC, since anything running in the Pod can use it.',
      ],
      terminal: {
        who: 'ServiceAccount controller', tab: 'namespace', tabs: {
          namespace: ['kubectl create namespace team-a && kubectl get sa -n team-a', `namespace/team-a created\nNAME      SECRETS   AGE\ndefault   0         2s`],
          pod: ['kubectl get pod web-1 -o jsonpath={.spec.serviceAccountName}', 'default'],
        },
      },
    },
  ],
};
