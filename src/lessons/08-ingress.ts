/* Lesson 08 — Ingress (steps format, ingress stage).
   Sources: https://kubernetes.io/docs/concepts/services-networking/ingress/
            https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { Frame, IngRule, IngSvc, IngView, Scene, StepsLesson, SvcPod } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const pod = (name: string, sub: string, state: SvcPod['state'] = 'running'): SvcPod => ({ name, sub, state });
const shop = (tag?: string, state: SvcPod['state'] = 'running'): IngSvc => ({ name: 'shop', tag, pods: [pod('shop-1', '10.1.0.4'), pod('shop-2', '10.1.1.7', state)] });
const api = (tag?: string, pods?: SvcPod[]): IngSvc => ({ name: 'api', tag, pods: pods ?? [pod('api-1', '10.1.2.3'), pod('api-2', '10.1.0.9')] });

const INGRESS = { name: 'web', controller: true, ctrlName: 'nginx' } as const;
const pathRules = (hit?: 0 | 1, badOne?: 0 | 1): IngRule[] => [
  { path: '/shop', to: 'shop', hit: hit === 0, bad: badOne === 0 },
  { path: '/api', to: 'api', hit: hit === 1, bad: badOne === 1 },
];
const hostRules = (hit?: 0 | 1): IngRule[] => [
  { host: 'shop.example.com', to: 'shop', hit: hit === 0 },
  { host: 'api.example.com', to: 'api', hit: hit === 1 },
];
const client = { label: 'browser' };

const view = (v: Partial<IngView> & Pick<IngView, 'svcs'>): IngView => ({ client, ingress: INGRESS, ...v });
const frame = (caption: string, ing: IngView): Frame => ({ caption, ing });

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (s: Scene, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>, side: 'left' | 'right' | 'top' | 'bottom' = 'bottom'): Scene =>
  ({ ...s, bubbles: [{ at, who, side, tabs: tabs as Record<string, [string, string]> }] });

const ING_AT = [270, 290] as const;
const SHOP_AT = [520, 215] as const;
const API_AT = [520, 405] as const;

export const ingress: StepsLesson = {
  format: 'steps',
  stage: 'ingress',
  id: 'ingress',
  title: 'Ingress',
  sub: 'One front door for many Services: route web traffic by host name and path.',
  level: 'Beginner',
  minutes: 9,
  docs: { label: 'Ingress', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' },

  steps: [
    {
      label: 'Why', kind: 'CONCEPT', title: 'Many Services, one front door',
      body: [
        'In the last lesson a **Service** gave Pods a stable address, and a type `LoadBalancer` made it reachable from outside. That works for one app. But a real site has many parts: a shop, an API, an admin page. Give each its own `LoadBalancer` and you get **one public address and one cloud bill per Service**.',
        'Visitors also do not want five addresses. They want one name, `example.com`, where `/shop` leads to the shop and `/api` leads to the API. The picture shows the problem: the browser has to know a different public address for every Service, and each one costs money.',
        'An **Ingress** solves this. It is a single front door in front of all your Services that reads the web request and decides where it goes. The next steps show how.',
      ],
      tips: [{ kind: 'simple', text: 'A Service is a door to one app. An Ingress is the **reception desk** of the building: it looks at who you want to see and points you to the right door.' }],
      scene: {
        ing: { client, svcs: [shop('LoadBalancer · public IP A'), api('LoadBalancer · public IP B')] },
        frames: [
          frame('Without an Ingress, the browser calls each Service on its own address.', { client, calls: 'GET 203.0.113.10', svcs: [shop('LoadBalancer · public IP A'), api('LoadBalancer · public IP B')], hit: { svc: 0, pod: 0 } }),
          frame('The API needs another address, and another cloud load balancer.', { client, calls: 'GET 203.0.113.11', svcs: [shop('LoadBalancer · public IP A'), api('LoadBalancer · public IP B')], hit: { svc: 1, pod: 1 } }),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Ingress', kind: 'CONCEPT', title: 'An Ingress is a set of routing rules',
      body: [
        'An **Ingress** is a Kubernetes object that holds **routing rules** for HTTP and HTTPS traffic. Each rule says: *requests for this host and path go to that Service*. All outside traffic enters through the one Ingress, and from there it is passed on to the Service named in the matching rule.',
        'Watch the loop. The browser sends one request to the Ingress. The Ingress reads it, finds the matching rule (it lights up green), and forwards the request to the Service `shop`, which picks a Pod. The next request goes to the API instead, through the **same** front door.',
        'The Ingress only knows about web traffic: HTTP and HTTPS. For other kinds of traffic, such as a database connection, you still use a Service of type `LoadBalancer` or `NodePort`.',
      ],
      example: {
        who: 'the Ingress object', at: ING_AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get ingress web', `NAME   CLASS   HOSTS   ADDRESS        PORTS\nweb    nginx   *       203.0.113.10   80`],
          yaml: ['kubectl get ingress web -o yaml', `spec:\n  ingressClassName: nginx\n  ${mark('rules:')}\n  - http:\n      paths:\n      - path: /shop\n        backend:\n          service: {name: shop, port: {number: 80}}\n      - path: /api\n        backend:\n          service: {name: api, port: {number: 80}}`],
        },
      },
      tips: [{ kind: 'fun', text: 'The word *ingress* means "the way in". Its opposite, *egress*, is traffic leaving the cluster.' }],
      scene: {
        ing: view({ svcs: [shop(), api()], rules: pathRules() }),
        frames: [
          frame('One request arrives at the Ingress: GET /shop.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(), hit: { svc: 0 } })),
          frame('The rule /shop matches, so the Ingress hands it to Service shop.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0, pod: 1 } })),
          frame('The next request, GET /api, goes through the same front door.', view({ calls: 'GET /api', svcs: [shop(), api()], rules: pathRules(1), hit: { svc: 1, pod: 0 } })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Controller', kind: 'PROBLEM', title: 'The Ingress needs a controller to do anything',
      body: [
        'Here is the surprise: an Ingress object **does nothing by itself**. It is only a list of rules stored in the API. Something must read those rules and actually move the traffic, and that something is an **Ingress controller**, a program running in your cluster. Common choices are NGINX, Traefik and cloud-provider controllers.',
        'Kubernetes does not install one for you. If you create an Ingress and no controller is running, the object exists, the rules look fine, and every request fails, because nobody is listening. The first frames show exactly this, with the request stopping at the Ingress.',
        'Install a controller and it starts watching Ingress objects. It reads the rules and configures itself to route traffic. This is the same pattern you saw in the controllers lesson: you declare what you want, and a controller makes it so.',
      ],
      example: {
        who: 'is a controller running?', at: ING_AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get ingress web', `NAME   CLASS   HOSTS   ADDRESS   PORTS\nweb    nginx   *       ${bad('<none>')}    80`],
          classes: ['kubectl get ingressclass', bad('No resources found')],
          pods: ['kubectl get pods -n ingress-nginx', good('ingress-nginx-controller-7d9c…   1/1   Running')],
        },
      },
      tips: [{ kind: 'tip', text: 'An empty **ADDRESS** column on `kubectl get ingress` is the classic sign: no controller has picked up this Ingress yet.' }],
      scene: {
        ing: view({ ingress: { name: 'web', controller: false }, svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: 'no answer' }),
        frames: [
          frame('The Ingress exists, but no controller is running.', view({ ingress: { name: 'web', controller: false }, calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: 'no answer' })),
          frame('Nothing reads the rules, so the request is lost.', view({ ingress: { name: 'web', controller: false }, calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: 'no answer' })),
          frame('Install a controller: it reads the rules and starts routing.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0, pod: 0 } })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Paths', kind: 'CONCEPT', title: 'Route by path',
      body: [
        'The first way to split traffic is by **path**, the part of the address after the host name. With the rules `/shop → shop` and `/api → api`, a request for `example.com/shop/cart` goes to the shop Service, and `example.com/api/users` goes to the API. Both share one host name.',
        'A path rule has a **pathType**. With `Prefix`, `/shop` also matches `/shop/cart` and `/shop/items/3`. With `Exact`, only the single path `/shop` matches. Most rules use `Prefix`.',
        'What if no rule matches? The request for `/blog` has nowhere to go, so the controller answers with **404 Not Found**, or sends it to a *default backend* if you set one. In the last frame the request stops at the Ingress.',
      ],
      example: {
        who: 'path rules', at: ING_AT, side: 'bottom', tab: 'rules', tabs: {
          rules: ['kubectl describe ingress web', `Rules:\n  Host  Path   Backends\n  ----  ----   --------\n  *     ${mark('/shop')}  shop:80 (10.1.0.4,10.1.1.7)\n  *     ${mark('/api')}   api:80  (10.1.2.3,10.1.0.9)`],
          blog: ['curl -i http://203.0.113.10/blog', `HTTP/1.1 ${bad('404 Not Found')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Prefix matching works on whole path parts: `/shop` matches `/shop/cart` but **not** `/shopping`.' }],
      scene: {
        ing: view({ svcs: [shop(), api()], rules: pathRules() }),
        frames: [
          frame('GET /shop/cart: the prefix /shop matches, so it goes to shop.', view({ calls: 'GET /shop/cart', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0, pod: 1 } })),
          frame('GET /api/users: the prefix /api matches, so it goes to api.', view({ calls: 'GET /api/users', svcs: [shop(), api()], rules: pathRules(1), hit: { svc: 1, pod: 0 } })),
          frame('GET /blog: no rule matches. The Ingress answers 404.', view({ calls: 'GET /blog', svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: '404' })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Hosts', kind: 'CONCEPT', title: 'Route by host name',
      body: [
        'The second way is by **host name**. Every web request carries the name it was sent to, in the `Host` header. A rule can say: requests for `shop.example.com` go to the shop, and requests for `api.example.com` go to the API. Each app gets its own clean address.',
        'Host rules and path rules combine. A rule can match `example.com` with the path `/api`, for instance. The controller picks the first rule that fits both. This is how one cluster can serve many sites at once, all behind a single public address.',
        'For this to work in the real world, both names must point (in DNS) to the Ingress\'s address. The Ingress does the routing, but it does not create DNS records.',
      ],
      example: {
        who: 'host rules', at: ING_AT, side: 'bottom', tab: 'rules', tabs: {
          rules: ['kubectl get ingress web', `NAME   CLASS   HOSTS                                ADDRESS\nweb    nginx   ${mark('shop.example.com,api.example.com')}   203.0.113.10`],
          curl: ['curl -H "Host: api.example.com" http://203.0.113.10/', good('200 OK   {"service":"api"}')],
        },
      },
      tips: [{ kind: 'fun', text: 'You can test a host rule before DNS exists: `curl -H "Host: shop.example.com" http://<ingress-ip>/` sends the right header by hand.' }],
      scene: {
        ing: view({ svcs: [shop(), api()], rules: hostRules() }),
        frames: [
          frame('A request for shop.example.com reaches the Ingress.', view({ calls: 'shop.example.com', svcs: [shop(), api()], rules: hostRules(), hit: { svc: 0 } })),
          frame('The host rule matches, so it goes to Service shop.', view({ calls: 'shop.example.com', svcs: [shop(), api()], rules: hostRules(0), hit: { svc: 0, pod: 0 } })),
          frame('api.example.com uses the same front door, but goes to api.', view({ calls: 'api.example.com', svcs: [shop(), api()], rules: hostRules(1), hit: { svc: 1, pod: 1 } })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'TLS', kind: 'CONCEPT', title: 'HTTPS ends at the Ingress',
      body: [
        'Ingress can also handle **HTTPS**. You list a host under `tls` and name a **Secret** that holds the certificate and its private key. This is the Secret from the last lesson, used for a real purpose. The controller reads it and uses it to open encrypted connections with browsers.',
        'This is called **TLS termination**: the encrypted part of the journey ends at the Ingress. Inside the cluster the request continues as plain HTTP to the Service. You manage the certificate in one place, and none of your apps need to know anything about it.',
        'Because the certificate is stored in a Secret, everything you learned about protecting Secrets applies: limit who can read it, and keep it out of Git.',
      ],
      example: {
        who: 'TLS settings', at: ING_AT, side: 'bottom', tab: 'yaml', tabs: {
          yaml: ['kubectl get ingress web -o yaml', `spec:\n  ${mark('tls:')}\n  - hosts: [shop.example.com]\n    secretName: web-cert\n  rules:\n  - host: shop.example.com`],
          secret: ['kubectl get secret web-cert', `NAME       TYPE                DATA\nweb-cert   ${mark('kubernetes.io/tls')}   2`],
        },
      },
      tips: [{ kind: 'tip', text: 'A TLS Secret has exactly two keys: `tls.crt` (the certificate) and `tls.key` (the private key).' }],
      scene: {
        ing: view({ ingress: { ...INGRESS, tls: 'web-cert' }, svcs: [shop(), api()], rules: hostRules() }),
        frames: [
          frame('The browser opens an encrypted HTTPS connection.', view({ ingress: { ...INGRESS, tls: 'web-cert' }, calls: 'https://shop.example.com', svcs: [shop(), api()], rules: hostRules(), hit: { svc: 0 } })),
          frame('The Ingress decrypts it using the certificate from the Secret.', view({ ingress: { ...INGRESS, tls: 'web-cert' }, calls: 'https://shop.example.com', svcs: [shop(), api()], rules: hostRules(0), hit: { svc: 0 } })),
          frame('Inside the cluster, the request continues as plain HTTP.', view({ ingress: { ...INGRESS, tls: 'web-cert' }, calls: 'https → http', svcs: [shop(), api()], rules: hostRules(0), hit: { svc: 0, pod: 1 } })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'To Pods', kind: 'CONCEPT', title: 'The Ingress talks to Services, not to Pods',
      body: [
        'A rule never names a Pod. It names a **Service** and a port. That keeps everything you learned earlier working: the Service finds its Pods by label, tracks which are ready, and spreads requests across them. The Ingress sits on top of that and adds the host and path decisions.',
        'So three layers work together. The **Ingress** decides *which Service*. The **Service** decides *which Pod*. The **Pod** does the work. When a Pod is replaced, or you scale up, nothing about the Ingress changes.',
        'In practice many controllers send the request straight to a Pod IP that the Service tracks, to skip a hop. For your thinking, the model above is the one to keep: Ingress picks the Service, Service picks the Pod.',
      ],
      example: {
        who: 'the Service behind a rule', at: SHOP_AT, side: 'right', tab: 'ep', tabs: {
          ep: ['kubectl get endpointslices -l kubernetes.io/service-name=shop', `NAME         ENDPOINTS\nshop-x7k2p   ${good('10.1.0.4,10.1.1.7')}`],
          rule: ['kubectl describe ingress web', `  /shop   ${mark('shop:80')} (10.1.0.4:8080,10.1.1.7:8080)`],
        },
      },
      tips: [{ kind: 'simple', text: 'Ingress answers *which app?* Service answers *which copy of it?*' }],
      scene: {
        ing: view({ svcs: [shop(), api()], rules: pathRules() }),
        frames: [
          frame('The Ingress picks the Service from the rules.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0 } })),
          frame('The Service picks a ready Pod: shop-1.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0, pod: 0 } })),
          frame('The next request goes to another Pod: shop-2.', view({ calls: 'GET /shop', svcs: [shop(), api()], rules: pathRules(0), hit: { svc: 0, pod: 1 } })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: '503', kind: 'PROBLEM', title: 'The rule matches, but nothing answers',
      body: [
        'A very common failure is a **503 Service Unavailable** from the Ingress. Here the rule for `/api` matches, so the request is handed on, but the Service `api` has **no ready Pods** behind it. The controller has nowhere to send the request, and it tells the browser so.',
        'The Ingress itself is healthy, so do not start there. Follow the request the same way it travels: does the Service exist with the exact name and port in the rule? Does it have endpoints? Are its Pods ready? This is the Services lesson again, one layer deeper.',
        'Compare this with the 404 from earlier. A **404** means *no rule matched*. A **503** means *a rule matched, but the backend could not answer*. The status code tells you which layer to check.',
      ],
      example: {
        who: 'why 503?', at: API_AT, side: 'right', tab: 'curl', tabs: {
          curl: ['curl -i http://203.0.113.10/api', `HTTP/1.1 ${bad('503 Service Temporarily Unavailable')}`],
          ep: ['kubectl get endpointslices -l kubernetes.io/service-name=api', `NAME        ENDPOINTS\napi-m4n8q   ${bad('<unset>')}`],
          pods: ['kubectl get pods -l app=api', `NAME    READY   STATUS\napi-1   ${bad('0/1')}     Running\napi-2   ${bad('0/1')}     Running`],
        },
      },
      tips: [{ kind: 'tip', text: 'Debug in order: **404** → check the rules, host and path. **503** → check the Service, its endpoints, then the Pods\' readiness.' }],
      scene: {
        ing: view({ calls: 'GET /api', svcs: [shop(), api(undefined, [])], rules: pathRules(1), hit: { svc: 1 }, fail: 'svc', failText: '503' }),
        frames: [
          frame('The rule /api matches, so the request goes to Service api.', view({ calls: 'GET /api', svcs: [shop(), api(undefined, [pod('api-1', 'not ready', 'notready'), pod('api-2', 'not ready', 'notready')])], rules: pathRules(1), hit: { svc: 1 } })),
          frame('But no api Pod is ready, so the Service has nobody to send it to.', view({ calls: 'GET /api', svcs: [shop(), api(undefined, [pod('api-1', 'not ready', 'notready'), pod('api-2', 'not ready', 'notready')])], rules: pathRules(1), hit: { svc: 1 }, fail: 'svc', failText: '503' })),
          frame('Meanwhile /shop still works: the problem is behind one Service only.', view({ calls: 'GET /shop', svcs: [shop(), api(undefined, [pod('api-1', 'not ready', 'notready'), pod('api-2', 'not ready', 'notready')])], rules: pathRules(0), hit: { svc: 0, pod: 0 } })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'One front door, many apps',
      body: [
        'An **Ingress** holds rules that route web traffic by **host** and **path** to Services, so many apps can share one public address. It does nothing without an **Ingress controller**, which reads the rules and moves the traffic. It can also end **HTTPS** using a certificate stored in a Secret.',
        'Think in layers: **Ingress** picks the Service, **Service** picks the Pod. A **404** means no rule matched, and a **503** means a rule matched but the backend had no ready Pods. Check the layer the status code points to.',
      ],
      tips: [{ kind: 'simple', text: 'Rules in the Ingress, a controller to carry them out, Services to find the Pods.' }],
      scene: { ing: view({ ingress: { ...INGRESS, tls: 'web-cert' }, svcs: [shop(), api()], rules: hostRules() }) },
    },
  ],

  practice: [
    {
      title: 'Nothing happens', review: 2,
      prompt: 'You created an Ingress an hour ago. Every request to it times out, and the `ADDRESS` column is empty. Read the terminal: what is missing?',
      scene: withTerm(
        { ing: view({ ingress: { name: 'web', controller: false }, svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: 'no answer' }) },
        ING_AT, 'check the Ingress and its controller',
        {
          get: ['kubectl get ingress web', `NAME   CLASS   HOSTS   ADDRESS   PORTS\nweb    nginx   *       ${bad('<none>')}    80`],
          pods: ['kubectl get pods -A -l app.kubernetes.io/name=ingress-nginx', bad('No resources found')],
        }, 'bottom'),
      options: [
        { t: 'An Ingress controller is not running in the cluster', ok: true, why: 'Right. The Ingress object is only rules. With no controller, nothing reads them, the address stays empty and requests are lost.' },
        { t: 'The Services have no Pods', why: 'That would give a 503 from a working controller. Here nothing answers at all, and the address is empty, so the problem is before the Services.' },
        { t: 'The Ingress needs more replicas', why: 'An Ingress has no replicas. It is a set of rules, not a running program.' },
        { t: 'The Service type must be changed to LoadBalancer', why: 'The Services behind an Ingress can stay ClusterIP. The missing piece is the controller.' },
      ],
    },
    {
      title: 'Which status code?', review: 3,
      prompt: 'The Ingress has the rules `/shop` and `/api`. A visitor opens `/blog`. What do they get, and why?',
      scene: withTerm(
        { ing: view({ calls: 'GET /blog', svcs: [shop(), api()], rules: pathRules(), fail: 'ingress', failText: '?' }) },
        ING_AT, 'the Ingress rules',
        { rules: ['kubectl describe ingress web', `Rules:\n  Host  Path\n  *     /shop  shop:80\n  *     /api   api:80`] }, 'bottom'),
      options: [
        { t: '503, because the Service has no Pods', why: 'No Service was even chosen. A 503 needs a matching rule whose backend cannot answer.' },
        { t: '404, because no rule matches /blog', ok: true, why: 'Right. Neither /shop nor /api is a prefix of /blog, so the controller has no route and answers 404 (or uses the default backend if one is set).' },
        { t: '200, the Ingress sends it to the first Service', why: 'The Ingress never guesses. Without a matching rule the request is not routed.' },
        { t: '301, the Ingress redirects to /shop', why: 'A redirect only happens if you configure one. By default there is none.' },
      ],
    },
    {
      title: 'Rule matches, but 503', review: 7,
      prompt: 'Requests to `/shop` work, but `/api` returns **503**. The terminal shows the Service endpoints. What is the problem?',
      scene: withTerm(
        { ing: view({ calls: 'GET /api', svcs: [shop(), api(undefined, [])], rules: pathRules(1), hit: { svc: 1 }, fail: 'svc', failText: '503' }) },
        API_AT, 'the api Service',
        {
          ep: ['kubectl get endpointslices -l kubernetes.io/service-name=api', `NAME        ENDPOINTS\napi-m4n8q   ${bad('<unset>')}`],
          pods: ['kubectl get pods -l app=api', `NAME    READY   STATUS\napi-1   ${bad('0/1')}     Running`],
        }, 'right'),
      options: [
        { t: 'The Ingress has no rule for /api', why: 'There is a rule, and the request was handed on. A missing rule would give a 404, not a 503.' },
        { t: 'The Service api has no ready Pods behind it', ok: true, why: 'Right. The rule matched, but the endpoints are empty because the Pod is not ready. Fix the Pod (readiness, labels) and the 503 goes away.' },
        { t: 'The Ingress controller is not installed', why: 'Then /shop would fail too. It works, so the controller is fine.' },
        { t: 'The certificate has expired', why: 'A certificate problem shows up in the browser as a security warning, before any routing. It does not cause a 503.' },
      ],
    },
  ],
};
