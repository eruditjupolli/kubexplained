/* Lesson 07 — ConfigMaps & Secrets (steps format, config stage).
   Sources: https://kubernetes.io/docs/concepts/configuration/configmap/
            https://kubernetes.io/docs/concepts/configuration/secret/
   Terminal output is illustrative: written to look like real kubectl output, not captured. */
import type { CfgEntry, CfgRow, CfgSource, CfgView, Frame, Scene, StepsLesson } from '../lib/types';

const mark = (t: string) => `{mark|${t}}`;
const bad = (t: string) => `{bad|${t}}`;
const good = (t: string) => `{good|${t}}`;
const dim = (t: string) => `{dim|${t}}`;

const cm = (entries: CfgEntry[], name = 'app-config'): CfgSource => ({ id: 'cm', name, kind: 'ConfigMap', entries });
const secret = (entries: CfgEntry[]): CfgSource => ({ id: 'secret', name: 'db-secret', kind: 'Secret', entries });
const row = (k: string, v: string, from: CfgRow['from'] = 'cm', extra: Partial<CfgRow> = {}): CfgRow => ({ k, v, from, ...extra });
const view = (sources: CfgSource[], pod: Partial<CfgView['pod']> = {}, extra: Partial<CfgView> = {}): CfgView =>
  ({ sources, pod: { name: 'web-1', image: 'web:1.0', state: 'running', env: [], files: [], ...pod }, ...extra });
const frame = (caption: string, cfg: CfgView): Frame => ({ caption, cfg });

/** Practice scene with a terminal bubble (the evidence). */
const withTerm = (s: Scene, at: readonly [number, number], who: string, tabs: Record<string, readonly [string, string]>, side: 'left' | 'right' | 'top' | 'bottom' = 'bottom'): Scene =>
  ({ ...s, bubbles: [{ at, who, side, tabs: tabs as Record<string, [string, string]> }] });

/** The empty right-hand part of the Pod panel: the inspect chip and the terminal open here. */
const FREE_AT = [795, 215] as const;

const base = (): CfgEntry[] => [{ k: 'LOG_LEVEL', v: 'info' }, { k: 'THEME', v: 'dark' }, { k: 'MAX_CONN', v: '20' }];
const edited = (): CfgEntry[] => [{ k: 'LOG_LEVEL', v: 'debug', changed: true }, { k: 'THEME', v: 'dark' }, { k: 'MAX_CONN', v: '20' }];
const typo = (): CfgEntry[] => [{ k: 'LOG_LEVL', v: 'info', bad: true }, { k: 'THEME', v: 'dark' }];
const sec = (): CfgEntry[] => [{ k: 'DB_USER', v: 'app', masked: true }, { k: 'DB_PASSWORD', v: 'password', masked: true }];
const devCm = (): CfgSource => cm([{ k: 'LOG_LEVEL', v: 'debug' }, { k: 'DB_HOST', v: 'db.dev' }], 'app-config-dev');
const prodCm = (): CfgSource => cm([{ k: 'LOG_LEVEL', v: 'info' }, { k: 'DB_HOST', v: 'db.prod' }], 'app-config-prod');

export const config: StepsLesson = {
  format: 'steps',
  stage: 'config',
  id: 'configmaps-secrets',
  title: 'ConfigMaps & Secrets',
  sub: 'Keep settings and passwords out of your image, and learn how they reach a Pod.',
  level: 'Beginner',
  minutes: 9,
  docs: { label: 'ConfigMaps', url: 'https://kubernetes.io/docs/concepts/configuration/configmap/' },

  steps: [
    {
      label: 'Why', kind: 'CONCEPT', title: 'Keep settings out of the image',
      body: [
        'An app needs settings: which database to talk to, how much to log, which feature is on. The easy way is to write them into the container image. The problem is that the image is now tied to **one** environment. Development needs different values from production, and changing a single value means building and shipping a new image.',
        'Kubernetes solves this by keeping settings in **separate objects** and handing them to the Pod when it starts. The image stays the same everywhere. Watch the loop: the image `web:1.0` gets the settings of development, and then, in a new Pod, the settings of production. Nothing was rebuilt.',
        'There are two kinds of object for this. A **ConfigMap** holds ordinary settings. A **Secret** holds sensitive ones, like passwords and tokens. The rest of this lesson is about how each works.',
      ],
      tips: [{ kind: 'simple', text: 'The image is the recipe, the ConfigMap is the oven temperature. Same recipe, different temperature for a different kitchen.' }],
      scene: {
        cfg: view([devCm()]),
        frames: [
          frame('One image, web:1.0. It has no settings baked in.', view([devCm()], { state: 'creating' })),
          frame('In development, the ConfigMap says LOG_LEVEL=debug.', view([devCm()], { env: [row('LOG_LEVEL', 'debug'), row('DB_HOST', 'db.dev')] }, { flow: 'env' })),
          frame('In production, a new Pod starts from the same image.', view([prodCm()], { state: 'creating' })),
          frame('Production gets its own settings. No rebuild.', view([prodCm()], { env: [row('LOG_LEVEL', 'info'), row('DB_HOST', 'db.prod')] }, { flow: 'env' })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'ConfigMap', kind: 'CONCEPT', title: 'A ConfigMap is a set of key-value pairs',
      body: [
        'A **ConfigMap** is one of the simplest objects in Kubernetes: a name, and under `data`, a list of keys with values. It is plain text and not hidden in any way. You use it for anything that is not secret, such as a log level, a feature flag, a URL, or even a whole config file stored as one long value.',
        'On its own a ConfigMap does nothing. It is only a store. Nothing happens until a Pod **asks** for it, and there are two ways to ask: as **environment variables** or as **files**. The next two steps show both.',
        'A ConfigMap is limited to **1 MiB** in total, because it is stored in etcd like every other object. It is for settings, not for data or large files.',
      ],
      example: {
        who: 'the ConfigMap object', at: FREE_AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get configmap app-config -o yaml', `apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: app-config\n${mark('data:')}\n  LOG_LEVEL: info\n  THEME: dark\n  MAX_CONN: "20"`],
          create: ['kubectl create configmap app-config --from-literal=LOG_LEVEL=info', good('configmap/app-config created')],
        },
      },
      tips: [{ kind: 'fun', text: 'The name says it all: a **map** of configuration. Values are always strings, so the number 20 is written as `"20"`.' }],
      scene: { cfg: view([cm(base())]) },
    },
    {
      label: 'As env vars', kind: 'CONCEPT', title: 'Way 1: environment variables',
      body: [
        'The first way is to turn keys into **environment variables**. In the Pod spec you say, in effect, *take this key from the ConfigMap*, naming `LOG_LEVEL` and `app-config`. When the container starts, the kubelet looks up the value and puts it into the container\'s environment, and the app reads it like any other variable.',
        'Look at the loop. The Pod starts with nothing, the value travels from the ConfigMap into the Pod, and `LOG_LEVEL=info` appears under environment variables. This works with every language, because every program can read its environment.',
        'There is one catch, which comes up in step 5: the variables are copied **once**, when the container starts. They are not updated afterwards.',
      ],
      example: {
        who: 'env var from a ConfigMap', at: FREE_AT, side: 'bottom', tab: 'spec', tabs: {
          spec: ['kubectl get pod web-1 -o yaml', `spec:\n  containers:\n  - name: web\n    env:\n    - name: LOG_LEVEL\n      ${mark('valueFrom:')}\n        ${mark('configMapKeyRef:')}\n          name: app-config\n          key: LOG_LEVEL`],
          check: ['kubectl exec web-1 -- printenv LOG_LEVEL', good('info')],
        },
      },
      tips: [{ kind: 'tip', text: 'To load **every** key at once, use `envFrom` with a `configMapRef`. It is shorter, but it is less obvious which variables the app really has.' }],
      scene: {
        cfg: view([cm(base())], { env: [row('LOG_LEVEL', 'info'), row('MAX_CONN', '20')] }),
        frames: [
          frame('The Pod spec says: take LOG_LEVEL and MAX_CONN from app-config.', view([cm(base())], { state: 'creating' })),
          frame('When the container starts, the kubelet copies the values in.', view([cm(base())], { env: [row('LOG_LEVEL', 'info'), row('MAX_CONN', '20')] }, { flow: 'env' })),
          frame('The app reads LOG_LEVEL like any environment variable.', view([cm(base())], { env: [row('LOG_LEVEL', 'info'), row('MAX_CONN', '20')] })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'As files', kind: 'CONCEPT', title: 'Way 2: files in a volume',
      body: [
        'The second way is to **mount** the ConfigMap as a volume. Each key becomes a **file** in a directory inside the container, and the value is the content of that file. Here the directory is `/etc/app`, so the app finds `THEME` and `MAX_CONN` as two small files.',
        'This is the right choice when the app expects a config **file**, such as `nginx.conf` or `settings.json`. Store the whole file as one key, mount it, and the app sees it exactly where it expects it.',
        'Files have one big advantage over environment variables: Kubernetes keeps them **up to date** while the Pod runs. That is the difference you will see in the next step.',
      ],
      example: {
        who: 'a ConfigMap as files', at: FREE_AT, side: 'bottom', tab: 'ls', tabs: {
          ls: ['kubectl exec web-1 -- ls /etc/app', `LOG_LEVEL\nMAX_CONN\nTHEME`],
          cat: ['kubectl exec web-1 -- cat /etc/app/THEME', good('dark')],
          spec: ['kubectl get pod web-1 -o yaml', `spec:\n  containers:\n  - name: web\n    volumeMounts:\n    - name: config\n      ${mark('mountPath: /etc/app')}\n  volumes:\n  - name: config\n    ${mark('configMap:')}\n      name: app-config`],
        },
      },
      tips: [{ kind: 'tip', text: 'Mounted ConfigMap files are **read-only**. If the app must write to a file, copy it elsewhere first.' }],
      scene: {
        cfg: view([cm(base())], { files: [row('THEME', 'dark'), row('MAX_CONN', '20')], mountDir: '/etc/app' }),
        frames: [
          frame('The Pod spec mounts app-config as a volume at /etc/app.', view([cm(base())], { state: 'creating', mountDir: '/etc/app' })),
          frame('Each key becomes a file. The value is the content.', view([cm(base())], { files: [row('THEME', 'dark'), row('MAX_CONN', '20')], mountDir: '/etc/app' }, { flow: 'files' })),
          frame('The app opens /etc/app/THEME and reads: dark.', view([cm(base())], { files: [row('THEME', 'dark'), row('MAX_CONN', '20')], mountDir: '/etc/app' })),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Updates', kind: 'PROBLEM', title: 'Changing a ConfigMap: files follow, variables do not',
      body: [
        'Now you change the value in the ConfigMap, from `info` to `debug`. What happens in the running Pod? It depends on how the value got there. The mounted **file** is refreshed by the kubelet, usually within a minute or so. The **environment variable** is not touched at all, because it was copied once at start.',
        'This catches many people out: you edit the ConfigMap, nothing seems to change, and the app still logs at `info`. The old value in the environment is marked on the diagram. To pick up a change in an environment variable you must **restart the container**, for example with `kubectl rollout restart deployment/web`.',
        'Even a refreshed file only helps if the app **reads it again**. Many apps read their config once at start, so a restart is still needed for them.',
      ],
      example: {
        who: 'edit, then compare', at: FREE_AT, side: 'bottom', tab: 'edit', tabs: {
          edit: ['kubectl patch configmap app-config --type merge -p \'{"data":{"LOG_LEVEL":"debug"}}\'', good('configmap/app-config patched')],
          file: ['kubectl exec web-1 -- cat /etc/app/LOG_LEVEL', `${good('debug')}   ${dim('# after about a minute')}`],
          env: ['kubectl exec web-1 -- printenv LOG_LEVEL', `${bad('info')}   ${dim('# still the old value')}`],
          restart: ['kubectl rollout restart deployment/web', good('deployment.apps/web restarted')],
        },
      },
      tips: [{ kind: 'fun', text: 'A Pod that mounts a ConfigMap with `subPath` does **not** get updates at all. It is a known trap, so avoid `subPath` when you want live changes.' }],
      scene: {
        cfg: view([cm(base())], { env: [row('LOG_LEVEL', 'info')], files: [row('LOG_LEVEL', 'info')], mountDir: '/etc/app' }),
        frames: [
          frame('Both the variable and the file come from the ConfigMap.', view([cm(base())], { env: [row('LOG_LEVEL', 'info')], files: [row('LOG_LEVEL', 'info')], mountDir: '/etc/app' })),
          frame('You edit the ConfigMap: LOG_LEVEL is now debug.', view([cm(edited())], { env: [row('LOG_LEVEL', 'info')], files: [row('LOG_LEVEL', 'info')], mountDir: '/etc/app' })),
          frame('After about a minute the kubelet refreshes the file.', view([cm(edited())], { env: [row('LOG_LEVEL', 'info')], files: [row('LOG_LEVEL', 'debug')], mountDir: '/etc/app' }, { flow: 'files' })),
          frame('The environment variable is never updated while the container runs.', view([cm(edited())], { env: [row('LOG_LEVEL', 'info', 'cm', { stale: true })], files: [row('LOG_LEVEL', 'debug')], mountDir: '/etc/app' })),
          frame('Restart the Pod…', view([cm(edited())], { state: 'restarting', mountDir: '/etc/app' })),
          frame('…and the new container reads debug in both places.', view([cm(edited())], { env: [row('LOG_LEVEL', 'debug')], files: [row('LOG_LEVEL', 'debug')], mountDir: '/etc/app' }, { flow: 'env' })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Secrets', kind: 'CONCEPT', title: 'A Secret is a ConfigMap for sensitive data',
      body: [
        'A **Secret** looks and works almost like a ConfigMap, and it reaches the Pod in the same two ways: as environment variables or as files. It is meant for passwords, tokens and keys. Kubernetes treats it with a little more care: values are hidden in most `kubectl` output, and a Secret is sent only to the nodes that run a Pod using it.',
        'But look at how the value is **stored**. It is written in **base64**, a way of turning text into letters and numbers. Base64 is an encoding, not encryption. Anyone who can read the Secret can turn it back into the original text with one command, as the loop shows.',
        'So a Secret is not a vault by itself. It is a way to keep sensitive values in a separate object that you can protect with its own rules, which is the topic of the next step.',
      ],
      example: {
        who: 'base64 is not encryption', at: FREE_AT, side: 'bottom', tab: 'get', tabs: {
          get: ['kubectl get secret db-secret -o yaml', `apiVersion: v1\nkind: Secret\ntype: Opaque\ndata:\n  DB_USER: YXBw\n  DB_PASSWORD: ${mark('cGFzc3dvcmQ=')}`],
          decode: ['echo cGFzc3dvcmQ= | base64 -d', `${bad('password')}   ${dim('# anyone can do this')}`],
        },
      },
      tips: [{ kind: 'fun', text: '`kubectl describe secret` shows only the **size** of each value, not the value. It is a small courtesy, not real protection.' }],
      scene: {
        cfg: view([secret(sec())]),
        frames: [
          frame('A Secret holds a user name and a password.', view([secret(sec())])),
          frame('Stored in the cluster, the values are base64 text.', view([secret([{ k: 'DB_USER', v: 'YXBw' }, { k: 'DB_PASSWORD', v: 'cGFzc3dvcmQ=' }])])),
          frame('But base64 is only an encoding. One command reverses it.', view([secret([{ k: 'DB_USER', v: 'app', bad: true }, { k: 'DB_PASSWORD', v: 'password', bad: true }])])),
        ],
        frameMs: 3400,
      },
    },
    {
      label: 'Protecting', kind: 'CONCEPT', title: 'Keeping Secrets safe',
      body: [
        'Since the value is not encrypted by default, protection comes from **around** the Secret. First, **access rules**: with RBAC, only the people and ServiceAccounts that need a Secret should be allowed to read it. Many serious leaks happen because everyone can `get secrets`.',
        'Second, turn on **encryption at rest** for etcd, so the value is encrypted when it is stored on disk. Without it, anyone with a copy of the etcd data can read every Secret. Third, keep the Secret manifest **out of Git**. A base64 value pushed to a repository is a leaked password. For larger setups, teams connect an external secret manager instead.',
        'Inside the Pod, prefer to mount a Secret as a **file** rather than as an environment variable. Environment variables tend to leak into crash dumps, logs and child processes, while a file can have strict permissions. The diagram shows the password as a file, with its value hidden.',
      ],
      example: {
        who: 'a Secret mounted as a file', at: FREE_AT, side: 'bottom', tab: 'ls', tabs: {
          ls: ['kubectl exec web-1 -- ls -l /etc/secret', `-r-------- 1 root root 8 DB_PASSWORD`],
          rbac: ['kubectl auth can-i get secrets --as=system:serviceaccount:default:web', `${bad('no')}   ${dim('# the web app does not need to read Secrets')}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Ask yourself: *who can read this Secret?* The answer should be a short list.' }],
      scene: {
        cfg: view([secret(sec())], {
          files: [row('DB_USER', 'app', 'secret', { masked: true }), row('DB_PASSWORD', 'password', 'secret', { masked: true })], mountDir: '/etc/secret',
        }, { flow: 'files' }),
      },
    },
    {
      label: 'Missing config', kind: 'PROBLEM', title: 'The Pod that cannot start',
      body: [
        'The most common problem with config is a Pod that will not start. The Pod asks for the key `LOG_LEVEL`, but the ConfigMap has a typo: `LOG_LEVL`. The kubelet cannot build the container\'s environment, so the container never starts, and the Pod shows the status **CreateContainerConfigError**.',
        'The cause is in the Pod\'s events. `kubectl describe pod` says something like `couldn\'t find key LOG_LEVEL in ConfigMap default/app-config`. The same status appears when the **whole** ConfigMap or Secret does not exist, or lives in another namespace, since a Pod can only use config from its own namespace.',
        'The fix is to correct the key or create the object. The Pod then starts by itself on the next retry, with no need to recreate it. Watch the loop: the key is fixed and the variable appears.',
      ],
      example: {
        who: 'why will it not start?', at: FREE_AT, side: 'bottom', tab: 'status', tabs: {
          status: ['kubectl get pod web-1', `NAME    READY   STATUS\nweb-1   0/1     ${bad('CreateContainerConfigError')}`],
          events: ['kubectl describe pod web-1', `Warning  Failed  kubelet\n         Error: couldn't find key ${bad('LOG_LEVEL')}\n         in ConfigMap default/app-config`],
          keys: ['kubectl get configmap app-config -o jsonpath={.data}', `{"${bad('LOG_LEVL')}":"info"}`],
        },
      },
      tips: [{ kind: 'tip', text: 'Debug order: 1) `describe pod` events, 2) does the ConfigMap or Secret exist **in this namespace**? 3) does the key match **exactly**, including the case?' }],
      scene: {
        cfg: view([cm(typo())], { state: 'error', env: [row('LOG_LEVEL', '', 'cm', { missing: true })] }),
        frames: [
          frame('The Pod wants the key LOG_LEVEL from app-config.', view([cm(typo())], { state: 'creating', env: [row('LOG_LEVEL', '', 'cm', { missing: true })] })),
          frame('The ConfigMap has LOG_LEVL, a typo. The container cannot start.', view([cm(typo())], { state: 'error', env: [row('LOG_LEVEL', '', 'cm', { missing: true })] })),
          frame('You fix the key in the ConfigMap.', view([cm([{ k: 'LOG_LEVEL', v: 'info', changed: true }, { k: 'THEME', v: 'dark' }])], { state: 'creating' })),
          frame('On the next retry the Pod starts with the variable set.', view([cm([{ k: 'LOG_LEVEL', v: 'info' }, { k: 'THEME', v: 'dark' }])], { env: [row('LOG_LEVEL', 'info')] }, { flow: 'env' })),
        ],
        frameMs: 3600,
      },
    },
    {
      label: 'Recap', kind: 'RECAP', title: 'Settings in, secrets protected',
      body: [
        'A **ConfigMap** keeps ordinary settings outside the image, and a **Secret** does the same for sensitive values. A Pod receives either one as **environment variables**, which are copied once at start, or as **files**, which Kubernetes keeps up to date. A change to an environment variable needs a restart.',
        'A Secret is only **base64-encoded**, so protect it with RBAC, with encryption at rest, and by keeping it out of Git. When a Pod will not start with `CreateContainerConfigError`, look at the events, then at the name, the namespace and the exact key.',
      ],
      tips: [{ kind: 'simple', text: 'Settings that could be shown on a poster go in a **ConfigMap**. Settings you would not say out loud go in a **Secret**.' }],
      scene: {
        cfg: view([cm(base()), secret([{ k: 'DB_PASSWORD', v: 'password', masked: true }])], {
          env: [row('LOG_LEVEL', 'info')], files: [row('DB_PASSWORD', 'password', 'secret', { masked: true })], mountDir: '/etc/secret',
        }),
      },
    },
  ],

  practice: [
    {
      title: 'The change that did nothing', review: 4,
      prompt: 'You changed `LOG_LEVEL` to `debug` in the ConfigMap an hour ago. The Pod still logs at `info`. The app reads `LOG_LEVEL` from an **environment variable**. Why?',
      scene: withTerm(
        { cfg: view([cm(edited())], { env: [row('LOG_LEVEL', 'info', 'cm', { stale: true })] }) },
        FREE_AT, 'compare the ConfigMap and the Pod',
        {
          cm: ['kubectl get configmap app-config -o jsonpath={.data.LOG_LEVEL}', good('debug')],
          env: ['kubectl exec web-1 -- printenv LOG_LEVEL', bad('info')],
        }, 'bottom'),
      options: [
        { t: 'The ConfigMap was not saved', why: 'It was. The first terminal tab shows the new value, `debug`, in the ConfigMap.' },
        { t: 'Environment variables are copied once when the container starts, so it needs a restart', ok: true, why: 'Right. The variable was set when the container started and is never refreshed. A rollout restart makes the new container read `debug`.' },
        { t: 'Kubernetes refreshes variables only every 24 hours', why: 'There is no such timer. Variables are never refreshed while the container runs. Only mounted files are updated.' },
        { t: 'The Pod must be in another namespace', why: 'A Pod in another namespace could not have used the ConfigMap at all, yet it started and has a value.' },
      ],
    },
    {
      title: 'CreateContainerConfigError', review: 7,
      prompt: 'A new Pod stays at `0/1` with the status `CreateContainerConfigError`. Read the terminal: what is the problem?',
      scene: withTerm(
        { cfg: view([cm(typo())], { state: 'error', env: [row('LOG_LEVEL', '', 'cm', { missing: true })] }) },
        FREE_AT, 'kubectl describe pod web-1',
        {
          events: ['kubectl describe pod web-1', `Warning  Failed  kubelet\n         Error: couldn't find key ${bad('LOG_LEVEL')}\n         in ConfigMap default/app-config`],
          keys: ['kubectl get configmap app-config -o jsonpath={.data}', `{"${bad('LOG_LEVL')}":"info"}`],
        }, 'bottom'),
      options: [
        { t: 'The image cannot be pulled', why: 'A pull failure shows `ErrImagePull` or `ImagePullBackOff`. This is a config error.' },
        { t: 'The ConfigMap exists, but the key the Pod asks for is not in it', ok: true, why: 'Right. The Pod wants `LOG_LEVEL`, and the ConfigMap only has `LOG_LEVL`. Fix the key and the Pod starts on its next retry.' },
        { t: 'There is no room on any node', why: 'That would show `FailedScheduling`, and the Pod would be Pending with no node. This Pod has a node and fails while creating the container.' },
        { t: 'The readiness probe fails', why: 'Probes run after the container has started. This container never started.' },
      ],
    },
    {
      title: 'Is a Secret encrypted?', review: 5,
      prompt: 'A teammate says: "It is a Secret, so the password is safely encrypted." You run the command in the terminal. What do you tell them?',
      scene: withTerm(
        { cfg: view([secret([{ k: 'DB_PASSWORD', v: 'cGFzc3dvcmQ=' }])]) },
        FREE_AT, 'decode the stored value',
        { decode: ['kubectl get secret db-secret -o jsonpath={.data.DB_PASSWORD} | base64 -d', bad('password')] }, 'bottom'),
      options: [
        { t: 'Right: Secrets are always encrypted', why: 'They are not. The terminal just decoded the value with one command.' },
        { t: 'It is only base64-encoded, so protect it with RBAC, encryption at rest and by keeping it out of Git', ok: true, why: 'Right. Base64 is an encoding that anyone can reverse. Real protection comes from who can read the Secret, encrypting etcd, and not committing it.' },
        { t: 'It is safe, as long as you use it as an environment variable', why: 'How it reaches the Pod does not change how it is stored. Environment variables are actually more likely to leak.' },
        { t: 'It is encrypted, but only when the Pod is running', why: 'Nothing about a running Pod encrypts the stored Secret.' },
      ],
    },
  ],
};
