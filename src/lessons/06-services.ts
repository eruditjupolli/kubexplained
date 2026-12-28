/* Lesson 06 — Services (steps format, service stage).
   Sources: https://kubernetes.io/docs/concepts/services-networking/service/
            https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { Frame, Scene, StepsLesson, SvcPod, SvcView } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const IP = ['10.1.0.4', '10.1.1.7', '10.1.2.3', '10.1.0.9'];
const SVC = { name: 'web', type: 'ClusterIP', addr: '10.96.12.5:80', selector: 'app=web' } as const;

const pod = (i: number, state: SvcPod['state'] = 'running', sub: string = IP[i], match?: boolean): SvcPod => ({ name: `web-${i + 1}`, sub, state, match });
const pods = (n: number, sub?: (i: number) => string): SvcPod[] => Array.from({ length: n }, (_, i) => pod(i, 'running', sub ? sub(i) : IP[i]));
const view = (v: SvcView): SvcView => v;
const chk = (p: SvcPod, ok: boolean, text: string): SvcPod => ({ ...p, check: { ok, text } });
const frame = (caption: string, v: SvcView): Frame => ({ caption, svc: v });

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (s: Scene, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>, side: 'left' | 'right' | 'top' | 'bottom' = 'bottom'): Scene =>
  ({ ...s, bubbles: [{ at, who, side, tabs: tabs as Record<string, [string, string]> }] });

const client = { label: 'client Pod' };
const base = (extra: Partial<SvcView> = {}): SvcView => ({ client, svc: SVC, pods: pods(3), calls: 'GET http://web', ...extra });

export const services: StepsLesson = {
  format: 'steps',
  stage: 'service',
  id: 'services',
  title: 'Services',
  sub: 'One stable address in front of Pods that come and go.',
  level: 'Beginner',
  minutes: 9,
  docs: { label: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' },

  steps: [
    {
      label: 'The problem', kind: 'PROBLEM', title: 'Pod addresses keep changing',
      body: [
        'Every Pod gets its own IP address, and other Pods could use it to connect. But you learned that Pods are disposable. When a Pod is replaced, the new Pod gets a **new** IP address, and the old one is gone for good.',
        'Watch the loop on the diagram. The client talks to the Pod at `10.1.0.4`. That Pod is replaced, the new one has a different address, and the client is still calling the old one. The request fails. If an app had to track every Pod address itself, it would be breaking all day.',
        'What the client needs is **one address that never changes**, and something behind it that always knows which Pods are alive. That something is a **Service**.',
      ],
      tips: [{ kind: 'simple', text: 'A Pod IP is like a hotel room number: it is only yours for this stay. A Service is the hotel phone number.' }],
      scene: {
        svc: view({ client, pods: pods(3), calls: 'GET http://10.1.0.4', hit: 0, dim: [] }),
        frames: [
          frame('The client calls a Pod directly, by its IP.', view({ client, pods: pods(3), calls: 'GET 10.1.0.4', hit: 0 })),
          frame('The Pod is replaced. Its IP address disappears.', view({ client, pods: [pod(0, 'terminating'), pod(1), pod(2)], calls: 'GET 10.1.0.4', hit: 0, fail: true })),
          frame('The new Pod has a new IP, but the client still calls the old one.', view({ client, pods: [pod(0, 'running', IP[3]), pod(1), pod(2)], calls: 'GET 10.1.0.4', hit: 0, fail: true })),
          frame('The request fails.', view({ client, pods: [pod(0, 'running', IP[3]), pod(1), pod(2)], calls: 'GET 10.1.0.4', hit: 0, fail: true })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'The Service', kind: 'CONCEPT', title: 'A Service is a stable front door',
      body: [
        'A **Service** is an object that gives a group of Pods **one stable address**. It gets a virtual IP, called the ClusterIP, and that address does not change for as long as the Service exists, however often the Pods behind it are replaced.',
        'The client now calls the Service, and the Service passes each request on to one of its healthy Pods. Over time the requests are spread across the Pods, so a Service also works as a simple **load balancer**. Follow the dot on the diagram: client, then Service, then a different Pod each time.',
        'The Service does not run anywhere as a process that you could log into. Its address is simply a rule that every node knows, which `kube-proxy` keeps up to date. You will see where the list of Pods comes from in a moment.',
      ],
      example: {
        who: 'the Service object', at: [395, 315], side: 'bottom', tab: 'svc', tabs: {
          svc: ['kubectl get service web', `NAME   TYPE        CLUSTER-IP    PORT(S)   AGE\nweb    ClusterIP   ${mark('10.96.12.5')}   80/TCP    2d`],
          yaml: ['kubectl get service web -o yaml', `spec:\n  type: ClusterIP\n  selector:\n    app: web\n  ports:\n  - port: 80`],
        },
      },
      tips: [{ kind: 'fun', text: 'The ClusterIP is not attached to any machine. No network card owns it. It only exists as a forwarding rule on every node.' }],
      scene: {
        svc: base({ hit: 0 }),
        frames: [
          frame('The client calls the Service address, not a Pod.', base({ calls: 'GET 10.96.12.5' })),
          frame('Request 1: the Service passes it to web-1.', base({ hit: 0, calls: 'GET 10.96.12.5' })),
          frame('Request 2: the Service passes it to web-2.', base({ hit: 1, calls: 'GET 10.96.12.5' })),
          frame('Request 3: the Service passes it to web-3.', base({ hit: 2, calls: 'GET 10.96.12.5' })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'DNS names', kind: 'CONCEPT', title: 'Apps call a Service by name',
      body: [
        'Nobody wants to type `10.96.12.5` into a config file. Kubernetes runs a small DNS server inside the cluster, and every Service gets a **name** in it. A Pod in the same namespace can simply call `http://web`, and DNS turns that name into the Service address.',
        'The full name is `web.default.svc.cluster.local`: the Service name, the **namespace** it lives in, then a fixed suffix. From a different namespace you use `web.default`, so the namespace is part of the address.',
        'This is why you rarely write an IP address in an app\'s configuration. You write the Service name, and the cluster takes care of the rest.',
      ],
      example: {
        who: 'name lookup from a Pod', at: [215, 315], side: 'bottom', tab: 'dns', tabs: {
          dns: ['kubectl exec client -- nslookup web', `Name:    web.default.svc.cluster.local\nAddress: ${mark('10.96.12.5')}`],
          curl: ['kubectl exec client -- curl -s http://web', good('<h1>It works</h1>')],
        },
      },
      tips: [{ kind: 'tip', text: 'Service names follow the same rules as the Pod names: lowercase letters, numbers and dashes. `web-api` works, `Web_API` does not.' }],
      scene: {
        svc: base({ hit: 1 }),
        frames: [
          frame('The client calls the name http://web.', base({ hit: 1, calls: 'GET http://web' })),
          frame('Cluster DNS answers: web means 10.96.12.5.', base({ hit: 2, calls: 'web → 10.96.12.5' })),
          frame('The request goes to the Service, then to a Pod.', base({ hit: 0, calls: 'GET http://web' })),
        ],
        frameMs: 3200,
      },
    },
    {
      label: 'Selector', kind: 'CONCEPT', title: 'Labels decide which Pods belong',
      body: [
        'How does the Service know which Pods to send traffic to? You give it a **selector**: a label to look for. This Service says `app=web`, and any Pod that carries the label `app=web` is part of it. The Pods are matched by **label**, never by name or by IP.',
        'That has a useful side effect. A Pod with different labels, like `web-4` below with `app=api`, is simply ignored. Change its label to `app=web`, and it joins the Service immediately, with no restart and no config change. Watch the loop to see it happen.',
        'This is the same idea you met in the manifest and Deployment lessons: Deployments find their Pods by label, and Services do too. Labels are the glue that holds the objects together.',
      ],
      example: {
        who: 'which Pods match?', at: [640, 176], side: 'left', tab: 'labels', tabs: {
          labels: ['kubectl get pods --show-labels', `NAME    READY   STATUS    LABELS\nweb-1   1/1     Running   app=web\nweb-2   1/1     Running   app=web\nweb-3   1/1     Running   app=web\nweb-4   1/1     Running   ${bad('app=api')}`],
          match: ['kubectl get pods -l app=web', `NAME    READY   STATUS\nweb-1   1/1     Running\nweb-2   1/1     Running\nweb-3   1/1     Running`],
        },
      },
      tips: [{ kind: 'simple', text: 'The selector is a sticker colour. The Service collects every Pod wearing a blue sticker.' }],
      scene: {
        svc: base({ pods: [...pods(3, () => 'app=web'), pod(3, 'running', 'app=api', false)], calls: undefined }),
        frames: [
          frame('A request arrives at the Service.', base({ pods: [...pods(3, () => 'app=web'), pod(3, 'running', 'app=api', false)], calls: 'GET http://web' })),
          frame('The Service compares each Pod label with its selector, app=web.', base({
            pods: [...pods(3, () => 'app=web').map(p => chk(p, true, 'matches')), chk(pod(3, 'running', 'app=api', false), false, 'no match')], calls: 'GET http://web',
          })),
          frame('The request goes to a matching Pod: web-2.', base({
            pods: [...pods(3, () => 'app=web').map(p => chk(p, true, 'matches')), chk(pod(3, 'running', 'app=api', false), false, 'no match')], hit: 1, calls: 'GET http://web',
          })),
          frame('The next request also skips web-4, because its label is app=api.', base({
            pods: [...pods(3, () => 'app=web').map(p => chk(p, true, 'matches')), chk(pod(3, 'running', 'app=api', false), false, 'no match')], hit: 0, calls: 'GET http://web',
          })),
          frame('Now someone changes the label of web-4 to app=web.', base({ pods: pods(4, () => 'app=web'), calls: undefined })),
          frame('The Service checks again: web-4 matches now.', base({ pods: pods(4, () => 'app=web').map(p => chk(p, true, 'matches')), calls: undefined })),
          frame('The next request can reach web-4. No restart was needed.', base({ pods: pods(4, () => 'app=web').map(p => chk(p, true, 'matches')), hit: 3, calls: 'GET http://web' })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Readiness', kind: 'CONCEPT', title: 'Only ready Pods receive traffic',
      body: [
        'Matching the label is not enough. A Pod must also be **ready**. The Service keeps its list of Pod addresses in **EndpointSlice** objects, which the EndpointSlice controller from lesson 2 maintains. A Pod that fails its readiness probe is marked not ready, and it is taken out of the list.',
        'On the diagram, web-3 fails its readiness check and gets a red badge. From that moment no request is sent to it, and the Service spreads the traffic over the two healthy Pods. When the probe passes again, the Pod is added back. Nobody has to do anything.',
        'This is what makes a rolling update smooth. A new Pod gets traffic only when it is ready to handle it, and an old Pod is removed from the list before it stops.',
      ],
      example: {
        who: 'the Service\'s list of Pods', at: [395, 315], side: 'bottom', tab: 'slices', tabs: {
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ADDRESSTYPE   PORTS   ENDPOINTS\nweb-x7k2p   IPv4          8080    10.1.0.4,10.1.1.7`],
          pods: ['kubectl get pods', `NAME    READY   STATUS\nweb-1   1/1     Running\nweb-2   1/1     Running\nweb-3   ${bad('0/1')}     Running`],
        },
      },
      tips: [{ kind: 'fun', text: 'A Pod can be **Running** and still **not ready**. These are two different questions: *is the process alive?* and *can it take requests right now?*' }],
      scene: {
        svc: base({ hit: 0 }),
        frames: [
          frame('All three Pods are ready. Request 1 goes to web-1.', base({ hit: 0 })),
          frame('Request 2 goes to web-2.', base({ hit: 1 })),
          frame('Request 3 goes to web-3.', base({ hit: 2 })),
          frame('Now web-3 starts failing its readiness check.', base({ pods: [pod(0), pod(1), pod(2, 'notready')] })),
          frame('The Service takes web-3 out of its list of Pods.', base({ pods: [chk(pod(0), true, 'ready'), chk(pod(1), true, 'ready'), chk(pod(2, 'notready'), false, 'not ready')] })),
          frame('Request 4 goes to web-1. web-3 is skipped.', base({ pods: [chk(pod(0), true, 'ready'), chk(pod(1), true, 'ready'), chk(pod(2, 'notready'), false, 'not ready')], hit: 0 })),
          frame('Request 5 goes to web-2. web-3 is still skipped.', base({ pods: [chk(pod(0), true, 'ready'), chk(pod(1), true, 'ready'), chk(pod(2, 'notready'), false, 'not ready')], hit: 1 })),
          frame('web-3 passes its readiness check again.', base({ pods: [chk(pod(0), true, 'ready'), chk(pod(1), true, 'ready'), chk(pod(2), true, 'ready')] })),
          frame('The Service adds it back. Request 6 can reach web-3.', base({ pods: [chk(pod(0), true, 'ready'), chk(pod(1), true, 'ready'), chk(pod(2), true, 'ready')], hit: 2 })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Ports', kind: 'CONCEPT', title: 'Port and targetPort',
      body: [
        'A Service has its own **port**, the one clients call. Your app inside the Pod may listen on a different one. The **targetPort** says where the Service should send the traffic inside the Pod. Here clients call the Service on port `80`, and the Pods listen on `8080`.',
        'This lets you keep a nice, standard port for clients, such as 80 for HTTP, whatever the app uses internally. It also means you can change the port of the app later without touching any client.',
        'If you leave `targetPort` out, it defaults to the same number as `port`. A very common mistake is a targetPort that does not match the port the app really listens on. The Service looks healthy, and every request fails.',
      ],
      example: {
        who: 'port and targetPort', at: [395, 315], side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get service web -o yaml', `spec:\n  ports:\n  - ${mark('port: 80')}\n    ${mark('targetPort: 8080')}\n    protocol: TCP`],
        },
      },
      tips: [{ kind: 'tip', text: 'Give the container port a **name** in the Pod (`name: http`) and use that name as the `targetPort`. Then the Service keeps working if the number changes.' }],
      scene: {
        svc: base({ pods: pods(3, () => 'listens on :8080'), hit: 1, portNote: 'port 80 → targetPort 8080' }),
        frames: [
          frame('Clients call the Service on port 80.', base({ pods: pods(3, () => 'listens on :8080'), hit: 0, portNote: 'port 80 → targetPort 8080' })),
          frame('The Service forwards to port 8080 inside the Pod.', base({ pods: pods(3, () => 'listens on :8080'), hit: 2, portNote: 'port 80 → targetPort 8080' })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Three ways in', kind: 'CONCEPT', title: 'ClusterIP, NodePort and LoadBalancer',
      body: [
        'So far the client was another Pod inside the cluster. That is the default type, **ClusterIP**: reachable only from inside. It is the right choice for most Services, such as a backend that only other apps call.',
        'To reach a Service from **outside**, there are two more types. **NodePort** opens the same port number, here `30080`, on every node, so anyone who can reach a node can reach the Service. **LoadBalancer** goes one step further: on a cloud provider it asks the cloud to create a real load balancer with a public address, and sends its traffic to the Service.',
        'Each type includes the one before it. A LoadBalancer Service also has a NodePort and a ClusterIP underneath. The loop on the diagram shows all three in turn.',
      ],
      example: {
        who: 'Service types side by side', at: [395, 315], side: 'bottom', tab: 'types', tabs: {
          types: ['kubectl get services', `NAME     TYPE           CLUSTER-IP    EXTERNAL-IP    PORT(S)\nweb      ClusterIP      10.96.12.5    <none>         80/TCP\nweb-np   NodePort       10.96.20.8    <none>         80:30080/TCP\nweb-lb   LoadBalancer   10.96.31.2    ${mark('203.0.113.10')}  80:31511/TCP`],
        },
      },
      tips: [{ kind: 'fun', text: 'NodePorts live in a fixed range, **30000 to 32767**, by default. You cannot pick port 80 for a NodePort.' }, { kind: 'tip', text: 'For many HTTP apps, one **Ingress** in front of several ClusterIP Services is cheaper than one LoadBalancer each. That is a later lesson.' }],
      scene: {
        svc: base({ hit: 0 }),
        frames: [
          frame('ClusterIP: only clients inside the cluster can call it.', base({ hit: 0 })),
          frame('ClusterIP: the default, and the right choice for most Services.', base({ hit: 1 })),
          frame('NodePort: a browser outside connects to any node on port 30080.', base({ client: { label: 'browser', outside: true }, entry: 'nodeport', svc: { ...SVC, type: 'NodePort' }, calls: 'node:30080', hit: 1 })),
          frame('NodePort: the node passes the request to the Service.', base({ client: { label: 'browser', outside: true }, entry: 'nodeport', svc: { ...SVC, type: 'NodePort' }, calls: 'node:30080', hit: 2 })),
          frame('LoadBalancer: the cloud creates a public load balancer.', base({ client: { label: 'browser', outside: true }, entry: 'loadbalancer', svc: { ...SVC, type: 'LoadBalancer', addr: '203.0.113.10:80' }, calls: '203.0.113.10', hit: 2 })),
          frame('LoadBalancer: one public address for everyone.', base({ client: { label: 'browser', outside: true }, entry: 'loadbalancer', svc: { ...SVC, type: 'LoadBalancer', addr: '203.0.113.10:80' }, calls: '203.0.113.10', hit: 0 })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'No endpoints', kind: 'PROBLEM', title: 'The Service that sends nowhere',
      body: [
        'Here is the most common Service problem. The Pods are Running, the Service exists, and every request fails. Look at the Pods on the diagram: their label is `app=wbe`, a typo, while the Service looks for `app=web`. **No Pod matches**, so the Service has nothing to send traffic to.',
        'The giveaway is the list of endpoints. `kubectl get endpointslices` shows `<unset>` for the Service, which means *no Pods found*. Always compare the two sides of the match: the selector in `kubectl get service -o yaml`, and the labels in `kubectl get pods --show-labels`.',
        'Once you correct the label, the Pods are added to the Service within a second, and traffic flows. The loop shows the failing request first and then the fix.',
      ],
      example: {
        who: 'no Pods behind the Service', at: [395, 315], side: 'bottom', tab: 'slices', tabs: {
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ADDRESSTYPE   PORTS   ENDPOINTS\nweb-x7k2p   IPv4          8080    ${bad('<unset>')}`],
          labels: ['kubectl get pods --show-labels', `NAME    READY   STATUS    LABELS\nweb-1   1/1     Running   ${bad('app=wbe')}\nweb-2   1/1     Running   ${bad('app=wbe')}`],
          svc: ['kubectl get service web -o jsonpath={.spec.selector}', `{"app":"web"}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Debug order for a Service that does not answer: 1) are there endpoints? 2) do the selector and the labels match? 3) does the targetPort match what the app listens on?' }],
      scene: {
        svc: base({ pods: pods(2, () => 'app=wbe').map(p => ({ ...p, match: false })), hit: 0, fail: true }),
        frames: [
          frame('The Service looks for app=web, but the Pods say app=wbe.', base({ pods: pods(2, () => 'app=wbe').map(p => ({ ...p, match: false })), hit: 0, fail: true })),
          frame('No Pod matches, so the request has nowhere to go.', base({ pods: pods(2, () => 'app=wbe').map(p => ({ ...p, match: false })), hit: 0, fail: true })),
          frame('The label is fixed to app=web…', base({ pods: pods(2, () => 'app=web'), hit: 0 })),
          frame('…and the Service finds its Pods again.', base({ pods: pods(2, () => 'app=web'), hit: 1 })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'A name, a list, and a rule',
      body: [
        'A **Service** gives a group of Pods one stable address and DNS name. It finds its Pods by **label selector**, and only Pods that are **ready** receive traffic. The list of Pods is kept up to date by the EndpointSlice controller, and `kube-proxy` turns it into forwarding rules on every node.',
        'The **type** decides who can reach it: ClusterIP from inside the cluster, NodePort through every node, LoadBalancer through a public address from your cloud. And when a Service does not answer, check the endpoints, the labels and the targetPort, in that order.',
      ],
      tips: [{ kind: 'simple', text: 'Remember the chain: **Deployment** keeps Pods alive, **Service** gives them one address. They work together through the same labels.' }],
      scene: { svc: base({ hit: 0 }) },
    },
  ],

  practice: [
    {
      title: 'The silent Service', review: 7,
      prompt: 'Requests to the `web` Service all fail, but both Pods show **Running**. Read the terminal: what is wrong?',
      scene: withTerm(
        { svc: base({ pods: pods(2, () => 'app=wbe').map(p => ({ ...p, match: false })), fail: true, hit: 0 }) },
        [730, 315], 'compare selector and labels',
        {
          labels: ['kubectl get pods --show-labels', `NAME    READY   STATUS    LABELS\nweb-1   1/1     Running   ${bad('app=wbe')}\nweb-2   1/1     Running   ${bad('app=wbe')}`],
          svc: ['kubectl get service web -o jsonpath={.spec.selector}', `{"app":"web"}`],
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ENDPOINTS\nweb-x7k2p   ${bad('<unset>')}`],
        }, 'left'),
      options: [
        { t: 'The Pod labels do not match the Service selector', ok: true, why: 'Right. The Service looks for `app=web`, the Pods carry `app=wbe`, and the endpoints are `<unset>`. Nothing matches, so nothing receives traffic.' },
        { t: 'kube-proxy has crashed on every node', why: 'That would be a cluster-wide problem. Here the endpoints list is empty, which points at the selector, not at kube-proxy.' },
        { t: 'The Pods are not running', why: 'They show Running. A Service can only send to ready Pods, but these do not even match the selector yet.' },
        { t: 'The Service type should be LoadBalancer', why: 'The type controls who can reach the Service from outside. It does not decide which Pods are behind it.' },
      ],
    },
    {
      title: 'Running, but no traffic', review: 4,
      prompt: '`web-3` is **Running** and its labels are correct, but it never gets a request. The terminal shows `READY 0/1`. Why?',
      scene: withTerm(
        { svc: base({ pods: [pod(0), pod(1), pod(2, 'notready')], hit: 0 }) },
        [730, 315], 'kubectl get pods',
        {
          pods: ['kubectl get pods', `NAME    READY   STATUS\nweb-1   1/1     Running\nweb-2   1/1     Running\nweb-3   ${bad('0/1')}     Running`],
          slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', `NAME        ENDPOINTS\nweb-x7k2p   10.1.0.4,10.1.1.7`],
        }, 'left'),
      options: [
        { t: 'Its selector label is wrong', why: 'Its labels are correct, as the question says, and the other labels match too.' },
        { t: 'It failed its readiness check, so it was removed from the endpoints', ok: true, why: 'Right. `READY 0/1` means the readiness probe fails. The endpoint list has only two addresses, so web-3 gets no traffic until it passes again.' },
        { t: 'The Service load balances only across two Pods', why: 'A Service spreads traffic across every ready Pod it matches. There is no limit of two.' },
        { t: 'It was deleted', why: 'It is still listed as Running.' },
      ],
    },
    {
      title: 'Reaching it from the internet', review: 6,
      prompt: 'On a cloud cluster the `web` Service is type **ClusterIP**. You want visitors on the internet to reach it through **one public address**. What do you change?',
      scene: withTerm(
        { svc: base({ client: { label: 'browser', outside: true }, calls: 'from the internet', hit: 0 }) },
        [395, 315], 'kubectl get service web',
        { svc: ['kubectl get service web', `NAME   TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)\nweb    ClusterIP   10.96.12.5    ${bad('<none>')}        80/TCP`] }, 'bottom'),
      options: [
        { t: 'Keep ClusterIP and open a port on the Pods', why: 'A ClusterIP address exists only inside the cluster. Nothing outside can reach it, whatever the Pods do.' },
        { t: 'Change the type to NodePort', why: 'It would open port 30080 on every node, but there would be no single public address, and you would have to manage node addresses yourself.' },
        { t: 'Change the type to LoadBalancer', ok: true, why: 'Right. On a cloud provider, a LoadBalancer Service asks the cloud for a public load balancer with one address, and sends its traffic to the Service.' },
        { t: 'Change the type to ExternalName', why: 'ExternalName only creates a DNS alias to another name. It does not expose your Pods.' },
      ],
    },
  ],
};
